// 브라우저 파이프라인: 이미지 → 말풍선 → 가림 → 글자(OCR) → 관심 지수. 이미지는 서버로 보내지 않는다.
(function(root){
const E=root.MaeumExtractEN,S=root.MaeumScoreEN;
function otsu(g){const h=new Array(256).fill(0);for(const v of g)h[v]++;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];
  let sB=0,wB=0,best=0,th=127;const tot=g.length;for(let t=0;t<256;t++){wB+=h[t];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=t*h[t];
  const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=t}}return th}
// 12/23 15시 EN: 아이메시지 파란 말풍선(흰 바탕)의 귀퉁이 흰 바탕이 흰 글자와 같이 잉크가 되어 'ho lans yet ou? | \\ P y y Y yy'로 읽히던 것 → 한국어판과 같은 귀퉁이 칠하기
// 둥근 모서리(관점② 12/23): 말풍선 네모 상자의 네 귀퉁이에는 말풍선 밖 바탕이 들어온다. 다크모드(검은 바탕)에선 이것이 이진화 뒤 '글자'가 되어
// 내 노란 말풍선 앞뒤에 '『'·'노이'·'해 4' 같은 엉뚱한 글자가 붙었다 → 귀퉁이에서 이어진 바탕색 점을 말풍선 색으로 칠한 뒤 읽는다.
function corners(a,w,h){const rad=Math.max(2,Math.min(Math.round(h*0.5),Math.round(w*0.3))),at=(x,y)=>4*(y*w+x),ref=at(w>>1,Math.min(h-1,Math.max(1,Math.round(h*0.04))));
  const R=a[ref],G=a[ref+1],B=a[ref+2],far=i=>Math.max(Math.abs(a[i]-R),Math.abs(a[i+1]-G),Math.abs(a[i+2]-B));
  for(const [cx,cy] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]]){const c0=at(cx,cy);if(far(c0)<=40)continue;const st=[[cx,cy]],seen=new Set([cy*w+cx]);
    while(st.length){const [x,y]=st.pop(),i=at(x,y);if(far(i)<=40)continue;a[i]=R;a[i+1]=G;a[i+2]=B; /* 말풍선 색에 닿으면 멈춤(글자와 귀퉁이 사이엔 늘 말풍선 여백이 있다) */
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h||Math.abs(X-cx)>rad||Math.abs(Y-cy)>rad)continue;const k=Y*w+X;if(!seen.has(k)){seen.add(k);st.push([X,Y])}}}}}
// 이모지(관점② 12/23 15시): 말풍선 안 컬러 이모지(😂·👍·❤️)를 글자로 읽어 '조 늘 … 68'·'수'·'\\' 같은 엉뚱한 글자가 붙던 것 →
// 글자는 말풍선 색과 무채색(검정·흰색) 사이 색만 쓰므로, 그 사이로 설명이 안 되는 색 점 덩어리를 찾아 그 상자를 말풍선 색으로 칠한다.
function emoji(a,w,h){const at=(x,y)=>4*(y*w+x),ref=at(w>>1,Math.min(h-1,Math.max(1,Math.round(h*0.04)))),R=a[ref],G=a[ref+1],B=a[ref+2];
  const neutral=Math.max(R,G,B)-Math.min(R,G,B)<30,m=new Uint8Array(w*h);
  // 유채색 말풍선(노랑): p ≈ α·말풍선색 + β·(1,1,1) 최소제곱 잔차, 무채색 말풍선(흰·회색): 채도
  const uu=R*R+G*G+B*B,uv=R+G+B,det=uu*3-uv*uv;
  for(let i=0;i<w*h;i++){const r=a[4*i],g=a[4*i+1],b=a[4*i+2];let bad;
    if(neutral||det<1e3)bad=Math.max(r,g,b)-Math.min(r,g,b)>70;
    else{const pu=r*R+g*G+b*B,pv=r+g+b,al=(pu*3-uv*pv)/det,be=(uu*pv-uv*pu)/det,er=r-al*R-be,eg=g-al*G-be,eb=b-al*B-be;bad=Math.sqrt(er*er+eg*eg+eb*eb)>12}
    if(bad)m[i]=1}
  const seen=new Uint8Array(w*h),min=Math.max(12,Math.round(h*h*0.004)),pad=Math.max(2,Math.round(h*0.08));let n=0;
  for(let s=0;s<w*h;s++){if(!m[s]||seen[s])continue;const st=[s];seen[s]=1;let x0=w,y0=h,x1=0,y1=0,k=0;
    while(st.length){const i=st.pop(),x=i%w,y=(i-x)/w;k++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(j>=0&&m[j]&&!seen[j]){seen[j]=1;st.push(j)}}
    if(k<min||(y1-y0)<h*0.12||k<0.35*(x1-x0+1)*(y1-y0+1))continue;n++; // 글자 가장자리의 작은 색 번짐·가는 획(파란 링크 글자)은 건너뜀 — 이모지는 속이 찬 덩어리
    for(let y=Math.max(0,y0-pad);y<=Math.min(h-1,y1+pad);y++)for(let x=Math.max(0,x0-pad);x<=Math.min(w-1,x1+pad);x++){const i=at(x,y);a[i]=R;a[i+1]=G;a[i+2]=B}}
  return n}
function edge(a,w,h){const seen=new Uint8Array(w*h),min=Math.max(8,Math.round(h*h*0.006)),all=[];let big=false; // 가장자리에 닿은 잉크(테두리 번짐)를 지우고, 남은 게 자잘한 점뿐이면(이모지만 보낸 말풍선) 모두 지운다 — 'i'의 점·'?'는 글자가 있을 땐 남긴다
  for(let s=0;s<w*h;s++){if(seen[s]||a[4*s]!==0)continue;const st=[s],cc=[];seen[s]=1;let touch=false;
    while(st.length){const i=st.pop(),x=i%w;cc.push(i);if(x===0||x===w-1||i<w||i>=w*(h-1))touch=true;
      for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,i>=w?i-w:-1,i<w*(h-1)?i+w:-1])if(j>=0&&!seen[j]&&a[4*j]===0){seen[j]=1;st.push(j)}}
    if(touch)for(const i of cc)a[4*i]=a[4*i+1]=a[4*i+2]=255;else{all.push(cc);if(cc.length>=min)big=true}}
  if(!big)for(const cc of all)for(const i of cc)a[4*i]=a[4*i+1]=a[4*i+2]=255}
// 말풍선 조각을 회색·확대·이진화·여백 — extract.py의 _ocr1과 같은 전처리
function prep(src,r,scale){const w=Math.max(1,Math.round(r.w*scale)),h=Math.max(1,Math.round(r.h*scale)),c=document.createElement('canvas');
  c.width=w+40;c.height=h+40;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
  x.drawImage(src,r.x,r.y,r.w,r.h,20,20,w,h);const d=x.getImageData(20,20,w,h),g=new Uint8Array(w*h);corners(d.data,w,h);c.emoji=emoji(d.data,w,h);
  for(let i=0;i<w*h;i++)g[i]=Math.round(0.299*d.data[4*i]+0.587*d.data[4*i+1]+0.114*d.data[4*i+2]);
  const t=otsu(g);let wh=0;for(let i=0;i<w*h;i++)if(g[i]>t)wh++;const inv=wh<w*h/2; // 어두운 바탕(다크모드)이면 흑백 뒤집기
  for(let i=0;i<w*h;i++){const v=(g[i]>t)!==inv?255:0;d.data[4*i]=d.data[4*i+1]=d.data[4*i+2]=v}
  if(c.emoji){edge(d.data,w,h);let k=0;for(let i=0;i<w*h;i++)if(d.data[4*i]===0)k++;c.ink=k}x.putImageData(d,20,20);return c}
async function read(worker,src,r,multi){const base=multi?2.0:64/Math.max(1,r.h);let best=['',-1];
  for(const k of [1.0,1.5]){await worker.setParameters({tessedit_pageseg_mode:multi?'6':'7'});
    const cv=prep(src,r,base*k);read.emoji=cv.emoji;if(cv.ink===0)continue; /* 이모지를 지우고 빈 조각이면 읽지 않음(빈 그림을 한 줄로 읽으면 '2'·'Co' 같은 글자를 지어냄) */const o=await worker.recognize(cv);const ws=(o.data.words||[]).filter(w=>w.text.trim());
    const conf=ws.length?ws.reduce((s,w)=>s+w.confidence,0)/ws.length:-1;if(conf>best[1])best=[o.data.text.replace(/\n/g,' '),conf]}
  return best[0]}
// 글자 줄 수: 이진화한 조각의 가로줄 잉크 묶음 중 가장 큰 것의 1/4 넘는 묶음 수(한 글자 '응'처럼 줄 안에 빈 줄이 생기면 2 이상 → 예전처럼 여러 줄 모드)
function lines(src,r){const cv=prep(src,r,128/Math.max(1,r.h)),W=cv.width,H=cv.height,d=cv.getContext('2d').getImageData(0,0,W,H).data,run=[];let s=-1;
  for(let y=0;y<=H;y++){let on=false;if(y<H)for(let x=0;x<W;x++)if(d[4*(y*W+x)]<128){on=true;break}if(on&&s<0)s=y;if(!on&&s>=0){run.push(y-s);s=-1}}
  const mx=Math.max(0,...run);return run.filter(h=>h>mx/4).length}
// 12/24 09h (perspective 2): a screenshot's 'This message was deleted' / 'Missed voice call' / 'Voice call 2:31' / bare link stayed as words,
// so a deleted message counted as a 5-word reply and the reply ideas followed it. Same placeholders as chatfile_en.js, only when the whole bubble is that shape.
function media(t){const c=String(t||'').replace(/^(?:[A-Za-z]?[^A-Za-z\s]{1,4}\s+|[^A-Za-z]{0,5})/,'').trim(); // icon read as '@ ', '© ', 't, '
  if(/^(this message was deleted|you deleted this message)\.?$/i.test(c))return '(deleted)';
  if(/^(missed )?(voice|video) call( ?[,·.] ?)?( ?\d{1,2}[:.]\d{2}([:.]\d{2})?| ?\d+ ?(sec|min|hr|s|m|h)\w*| ?no answer| ?tap to call back)?$/i.test(c))return '(call)';
  const u=String(t||'').replace(/([^\s]*:\/\/|www\.)\S*/gi,' (link) ').replace(/\s+/g,' ').trim();
  if(u!==String(t||'').trim()){const r=u.replace(/\(link\)/g,'').replace(/[^A-Za-z0-9]/g,'');return r?u:'(link)'}
  return t}
async function analyze(worker,timeWorker,bitmap){const W=bitmap.width,H=bitmap.height,c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');x.drawImage(bitmap,0,0);const img=x.getImageData(0,0,W,H),bub=E.bubbles(img),msgs=[];
  for(const b of bub){const multi=b.h>W*0.16||(b.h>W*0.075&&lines(c,b)>1) /* 12/23: 한 줄 말풍선(높이 약 0.095W)도 round(h/0.05W)=2라 여러 줄 모드(psm6·2배)로 읽혀 주말→수말·헐→얼 — 글자 줄 수를 세어 한 줄이면 한 줄 모드 */;
    let t=b.kind==='photo'?'(photo)':b.kind?'(media)':E.hide(E.tidy(await read(worker,c,b,multi)));t=media(t); // 12/24 09h: deleted / call / link bubbles -> same placeholders as the chat file
    if(!t.replace(/[^A-Za-z0-9]/g,'')&&read.emoji)t='(emoji)'; // emoji-only bubble
    const tr=b.who==='me'?{x:Math.max(0,b.x-Math.trunc(W*0.2)),y:b.y+(b.h>>1),w:Math.min(b.x,Math.trunc(W*0.2)),h:b.h-(b.h>>1)}
                          :{x:b.x+b.w,y:b.y+(b.h>>1),w:Math.min(W-b.x-b.w,Math.trunc(W*0.2)),h:b.h-(b.h>>1)};
    // 12/24 관점②: photos/stickers are tall, so the time strip beside them (lower half) was too tall to read the tiny time → read only the bottom 7%-of-width strip
    if(b.kind&&b.h>W*0.12){const hh=Math.round(W*0.07);tr.y=b.y+b.h-hh;tr.h=hh}
    const ts=tr.w>4?await read(timeWorker,c,tr,false):null,tm=ts!=null?E.parseTime(ts):null;msgs.push({who:b.who,text:t,min:tm,ap:tm!=null&&!!(E.hasAP&&E.hasAP(ts)),box:b})}
  // 12/24 관점②: a date pill between messages → mark the next message brk (day changed; that gap is left out of reply speed). 'Messages are end-to-end encrypted' etc. have no date words.
  try{for(const pl of (E.datePills?E.datePills(img,bub):[])){const i=msgs.findIndex(m=>m.box.y>pl.y);if(i<=0)continue;
    const t=await read(timeWorker,c,pl,false);if(/today|yesterday|(mon|tues|wednes|thurs|fri|satur|sun)day|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}|\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{1,2}\/\d{1,2}\/\d{2,4}/i.test(t))msgs[i].brk=true}}catch(_){}
  // 가림: 이름·프로필 자리 + 번호가 보인 말풍선
  x.fillStyle='#282828';for(const r of E.maskRects(img,bub))x.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);for(const b of bub)if(b.kind==='photo')x.fillRect(b.x,b.y,b.w,b.h); // photos can show faces/places
  for(const m of msgs)if(m.text.includes('[number hidden]')||m.text.includes('[email hidden]'))x.fillRect(m.box.x,m.box.y,m.box.w,m.box.h);
  return {msgs:msgs.map(({who,text,min,brk})=>brk?{who,text,min,brk}:{who,text,min}),result:S.interest(msgs),masked:c}}
root.MaeumPipelineEN={analyze,prep,otsu,corners,emoji,media};
})(this);
