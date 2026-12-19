// 브라우저 파이프라인: 이미지 → 말풍선 → 가림 → 글자(OCR) → 관심 지수. 이미지는 서버로 보내지 않는다.
(function(root){
const E=root.MaeumExtractEN,S=root.MaeumScoreEN;
function otsu(g){const h=new Array(256).fill(0);for(const v of g)h[v]++;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];
  let sB=0,wB=0,best=0,th=127;const tot=g.length;for(let t=0;t<256;t++){wB+=h[t];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=t*h[t];
  const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=t}}return th}
// 말풍선 조각을 회색·확대·이진화·여백 — extract.py의 _ocr1과 같은 전처리
function prep(src,r,scale){const w=Math.max(1,Math.round(r.w*scale)),h=Math.max(1,Math.round(r.h*scale)),c=document.createElement('canvas');
  c.width=w+40;c.height=h+40;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
  x.drawImage(src,r.x,r.y,r.w,r.h,20,20,w,h);const d=x.getImageData(20,20,w,h),g=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)g[i]=Math.round(0.299*d.data[4*i]+0.587*d.data[4*i+1]+0.114*d.data[4*i+2]);
  const t=otsu(g);let wh=0;for(let i=0;i<w*h;i++)if(g[i]>t)wh++;const inv=wh<w*h/2; // 어두운 바탕(다크모드)이면 흑백 뒤집기
  for(let i=0;i<w*h;i++){const v=(g[i]>t)!==inv?255:0;d.data[4*i]=d.data[4*i+1]=d.data[4*i+2]=v}x.putImageData(d,20,20);return c}
async function read(worker,src,r,multi){const base=multi?2.0:64/Math.max(1,r.h);let best=['',-1];
  for(const k of [1.0,1.5]){await worker.setParameters({tessedit_pageseg_mode:multi?'6':'7'});
    const o=await worker.recognize(prep(src,r,base*k));const ws=(o.data.words||[]).filter(w=>w.text.trim());
    const conf=ws.length?ws.reduce((s,w)=>s+w.confidence,0)/ws.length:-1;if(conf>best[1])best=[o.data.text.replace(/\n/g,' '),conf]}
  return best[0]}
async function analyze(worker,timeWorker,bitmap){const W=bitmap.width,H=bitmap.height,c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d');x.drawImage(bitmap,0,0);const img=x.getImageData(0,0,W,H),bub=E.bubbles(img),msgs=[];
  for(const b of bub){const multi=Math.max(1,Math.round(b.h/(W*0.05)))>1;
    const t=E.hide(E.tidy(await read(worker,c,b,multi)));
    const tr=b.who==='me'?{x:Math.max(0,b.x-Math.trunc(W*0.2)),y:b.y+(b.h>>1),w:Math.min(b.x,Math.trunc(W*0.2)),h:b.h-(b.h>>1)}
                          :{x:b.x+b.w,y:b.y+(b.h>>1),w:Math.min(W-b.x-b.w,Math.trunc(W*0.2)),h:b.h-(b.h>>1)};
    const tm=tr.w>4?E.parseTime(await read(timeWorker,c,tr,false)):null;msgs.push({who:b.who,text:t,min:tm,box:b})}
  // 가림: 이름·프로필 자리 + 번호가 보인 말풍선
  x.fillStyle='#282828';for(const r of E.maskRects(img,bub))x.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);
  for(const m of msgs)if(m.text.includes('[number hidden]')||m.text.includes('[email hidden]'))x.fillRect(m.box.x,m.box.y,m.box.w,m.box.h);
  return {msgs:msgs.map(({who,text,min})=>({who,text,min})),result:S.interest(msgs),masked:c}}
root.MaeumPipelineEN={analyze,prep,otsu};
})(this);
