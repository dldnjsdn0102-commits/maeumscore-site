// 브라우저 파이프라인: 이미지 → 말풍선 → 가림 → 글자(OCR) → 관심 지수. 이미지는 서버로 보내지 않는다.
(function(root){
const E=root.MaeumExtract,S=root.MaeumScore;
function otsu(g){const h=new Array(256).fill(0);for(const v of g)h[v]++;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];
  let sB=0,wB=0,best=0,th=127;const tot=g.length;for(let t=0;t<256;t++){wB+=h[t];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=t*h[t];
  const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=t}}return th}
// 둥근 모서리(관점② 12/23): 말풍선 네모 상자의 네 귀퉁이에는 말풍선 밖 바탕이 들어온다. 다크모드(검은 바탕)에선 이것이 이진화 뒤 '글자'가 되어
// 내 노란 말풍선 앞뒤에 '『'·'노이'·'해 4' 같은 엉뚱한 글자가 붙었다 → 귀퉁이에서 이어진 바탕색 점을 말풍선 색으로 칠한 뒤 읽는다.
function corners(a,w,h){const rad=Math.max(2,Math.min(Math.round(h*0.5),Math.round(w*0.3))),at=(x,y)=>4*(y*w+x),ref=at(w>>1,Math.min(h-1,Math.max(1,Math.round(h*0.04))));
  const R=a[ref],G=a[ref+1],B=a[ref+2],far=i=>Math.max(Math.abs(a[i]-R),Math.abs(a[i+1]-G),Math.abs(a[i+2]-B));
  for(const [cx,cy] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]]){const c0=at(cx,cy);if(far(c0)<=40)continue;const st=[[cx,cy]],seen=new Set([cy*w+cx]);
    while(st.length){const [x,y]=st.pop(),i=at(x,y);if(far(i)<=40)continue;a[i]=R;a[i+1]=G;a[i+2]=B; /* 말풍선 색에 닿으면 멈춤(글자와 귀퉁이 사이엔 늘 말풍선 여백이 있다) */
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h||Math.abs(X-cx)>rad||Math.abs(Y-cy)>rad)continue;const k=Y*w+X;if(!seen.has(k)){seen.add(k);st.push([X,Y])}}}}}
// 말풍선 조각을 회색·확대·이진화·여백 — extract.py의 _ocr1과 같은 전처리
function prep(src,r,scale){const w=Math.max(1,Math.round(r.w*scale)),h=Math.max(1,Math.round(r.h*scale)),c=document.createElement('canvas');
  c.width=w+40;c.height=h+40;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
  x.drawImage(src,r.x,r.y,r.w,r.h,20,20,w,h);const d=x.getImageData(20,20,w,h),g=new Uint8Array(w*h);corners(d.data,w,h);
  for(let i=0;i<w*h;i++)g[i]=Math.round(0.299*d.data[4*i]+0.587*d.data[4*i+1]+0.114*d.data[4*i+2]);
  const t=otsu(g);let wh=0;for(let i=0;i<w*h;i++)if(g[i]>t)wh++;const inv=wh<w*h/2; // 어두운 바탕(다크모드)이면 흑백 뒤집기
  for(let i=0;i<w*h;i++){const v=(g[i]>t)!==inv?255:0;d.data[4*i]=d.data[4*i+1]=d.data[4*i+2]=v}x.putImageData(d,20,20);return c}
async function read(worker,src,r,multi){const base=multi?2.0:64/Math.max(1,r.h);let best=['',-1];
  for(const k of [1.0,1.5]){await worker.setParameters({tessedit_pageseg_mode:multi?'6':'7'});
    const o=await worker.recognize(prep(src,r,base*k));const ws=(o.data.words||[]).filter(w=>w.text.trim());
    const conf=ws.length?ws.reduce((s,w)=>s+w.confidence,0)/ws.length:-1;if(conf>best[1])best=[o.data.text.replace(/\n/g,' '),conf]}
  return best[0]}
// 짧은 'ㅋㅋ'는 실제 캡처에서 'ㅇㅋ'(단답)를 잘못 읽은 경우가 많다(m6, 12/20 시험 4/32장) → 글자 모양으로 다시 본다:
// 이진화한 조각을 세로 빈 줄로 글자 2개로 나누고, 왼쪽 글자에 막힌 구멍(ㅇ의 가운데)이 있고 오른쪽에 없으면 'ㅇㅋ'.
function glyphHoles(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d').getImageData(0,0,W,H).data,ink=i=>d[4*i]<128;
  const col=[];for(let x=0;x<W;x++){let k=0;for(let y=0;y<H;y++)if(ink(y*W+x))k++;col.push(k)}
  const seg=[];let s=-1;for(let x=0;x<=W;x++){const on=x<W&&col[x]>0;if(on&&s<0)s=x;if(!on&&s>=0){seg.push([s,x]);s=-1}}
  const big=seg.filter(g=>g[1]-g[0]>=3);if(big.length!==2)return null;
  return big.map(([x0,x1])=>{let y0=H,y1=-1;for(let y=0;y<H;y++)for(let x=x0;x<x1;x++)if(ink(y*W+x)){if(y<y0)y0=y;if(y>y1)y1=y}
    const bw=x1-x0+2,bh=y1-y0+3,seen=new Uint8Array(bw*bh),st=[0];seen[0]=1;
    const bg=(xx,yy)=>{const X=x0-1+xx,Y=y0-1+yy;return X<0||Y<0||X>=W||Y>=H||!ink(Y*W+X)};let n=0;
    while(st.length){const q=st.pop(),xx=q%bw,yy=(q-xx)/bw;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=xx+dx,b=yy+dy;if(a<0||b<0||a>=bw||b>=bh)continue;const k=b*bw+a;if(!seen[k]&&bg(a,b)){seen[k]=1;st.push(k)}}}
    let hole=0;for(let yy=0;yy<bh;yy++)for(let xx=0;xx<bw;xx++)if(!seen[yy*bw+xx]&&bg(xx,yy))hole++;return hole>=(bh*bh)/200})}
function fixShort(t,src,r){if(t.replace(/ /g,'')!=='ㅋㅋ')return t;const h=glyphHoles(prep(src,r,64/Math.max(1,r.h)));
  return h&&h[0]&&!h[1]?'ㅇㅋ':t}
async function analyze(worker,timeWorker,bitmap){const W=bitmap.width,H=bitmap.height,c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');x.drawImage(bitmap,0,0);const img=x.getImageData(0,0,W,H),bub=E.bubbles(img),msgs=[];
  for(const b0 of bub){const b=b0.reply?{...b0,y:b0.reply.bottom+Math.round(W*0.006),h:b0.y+b0.h-b0.reply.bottom-Math.round(W*0.006)}:b0,multi=Math.max(1,Math.round(b.h/(W*0.05)))>1; // 답장 말풍선은 줄 아래 새 말만
    // 이모티콘·스티커는 글자를 읽지 않는다(그림을 읽으면 엉뚱한 글자가 나온다) — 대화 파일과 같은 '(이모티콘)' 자리 표시
    const t=b.kind==='emoticon'?'(이모티콘)':E.hide(fixShort(E.tidy(await read(worker,c,b,multi)),c,b));
    const tr=b.who==='me'?{x:Math.max(0,b.x-Math.trunc(W*0.2)),y:b.y+(b.h>>1),w:Math.min(b.x,Math.trunc(W*0.2)),h:b.h-(b.h>>1)}
                          :{x:b.x+b.w,y:b.y+(b.h>>1),w:Math.min(W-b.x-b.w,Math.trunc(W*0.2)),h:b.h-(b.h>>1)};
    const tm=tr.w>4?E.parseTime(await read(timeWorker,c,tr,false)):null;msgs.push({who:b.who,text:t,min:tm,box:b})}
  // 가림: 이름·프로필 자리 + 번호가 보인 말풍선
  x.fillStyle='#282828';for(const r of E.maskRects(img,bub))x.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
  for(const b of bub)if(b.reply)x.fillRect(b.x,b.y,b.w,b.reply.top-b.y); // 답장 말풍선 위쪽('OO에게 답장'·원문) 가림
  for(const m of msgs)if(m.text.includes('[번호 가림]')||m.text.includes('[메일 가림]'))x.fillRect(m.box.x,m.box.y,m.box.w,m.box.h);
  return {msgs:msgs.map(({who,text,min})=>({who,text,min})),result:S.interest(msgs),masked:c}}
root.MaeumPipeline={analyze,prep,otsu,corners,glyphHoles,fixShort};
})(this);
