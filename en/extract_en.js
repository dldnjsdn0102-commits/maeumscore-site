// EN edition: iMessage(blue/green = me, gray = them) + WhatsApp(green = me, white = them), light & dark. Browser only.
// img: {data:Uint8ClampedArray RGBA, width, height}
(function(root){
const PHONE=/(\+?1[-\s.]?)?\(?\d{3}\)?[-\s.]?\d{3}[-\s.]?\d{4}/g, EMAIL=/[\w.+-]+@[\w-]+\.[\w.]+/g;
function rgb2hsv(r,g,b){ // OpenCV 8bit 규칙: H 0~180, S·V 0~255
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx,s=mx?255*(mx-mn)/mx:0;let h=0;
  if(mx!==mn){if(mx===r)h=60*(g-b)/(mx-mn);else if(mx===g)h=120+60*(b-r)/(mx-mn);else h=240+60*(r-g)/(mx-mn)}
  if(h<0)h+=360;return [h/2,s,v]}
// 다크모드 판정: 화면 평균 밝기가 낮으면 상대 말풍선 = 짙은 회색(밝은 모드는 흰색)
function isDark(img){const {data,width:W,height:H}=img;let s=0,n=0;for(let i=0;i<W*H;i+=7){s+=0.299*data[4*i]+0.587*data[4*i+1]+0.114*data[4*i+2];n++}return s/n<90}
// app: 'imessage' | 'whatsapp' | 'auto'(count pixels of each "me" color)
function cls(r,g,b,dark){const [h,s,v]=rgb2hsv(r,g,b),mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  const imBlue=h>=100&&h<=112&&s>=170&&v>=200, imGreen=h>=62&&h<=74&&s>=150&&v>=150, waLight=!dark&&h>=50&&h<=62&&s>=25&&s<=70&&v>=240, waDark=dark&&h>=82&&h<=88&&s>=200&&v>=80&&v<=110;
  const grayL=!dark&&mx-mn<=6&&mn>=225&&mx<=240, white=!dark&&r>=250&&g>=250&&b>=250, grayD=dark&&mx-mn<=6&&mn>=30&&mx<=46, waThemD=dark&&h>=95&&h<=105&&s>=60&&s<=110&&v>=40&&v<=60;
  return {imMe:imBlue||imGreen,waMe:waLight||waDark,imThem:grayL||grayD,waThem:white||waThemD}}
function masks(img,app='auto'){const {data,width:W,height:H}=img,dark=isDark(img),N=W*H,a={imMe:new Uint8Array(N),waMe:new Uint8Array(N),imThem:new Uint8Array(N),waThem:new Uint8Array(N)},cnt={imMe:0,waMe:0};
  for(let i=0;i<N;i++){const c=cls(data[4*i],data[4*i+1],data[4*i+2],dark);for(const k in a)if(c[k]){a[k][i]=1;if(k in cnt)cnt[k]++}}
  if(app==='auto')app=cnt.waMe>cnt.imMe?'whatsapp':'imessage';
  return app==='whatsapp'?{y:a.waMe,w:a.waThem,dark,app}:{y:a.imMe,w:a.imThem,dark,app}}
function morph(m,W,H,r,dil){const o=new Uint8Array(W*H),t=new Uint8Array(W*H); // 분리형 사각 커널
  for(let yy=0;yy<H;yy++)for(let x=0;x<W;x++){let a=dil?0:1;for(let k=-r;k<=r;k++){const xx=x+k;const v=xx<0||xx>=W?(dil?0:1):m[yy*W+xx];if(dil?v:!v){a=dil?1:0;break}}t[yy*W+x]=a}
  for(let yy=0;yy<H;yy++)for(let x=0;x<W;x++){let a=dil?0:1;for(let k=-r;k<=r;k++){const y2=yy+k;const v=y2<0||y2>=H?(dil?0:1):t[y2*W+x];if(dil?v:!v){a=dil?1:0;break}}o[yy*W+x]=a}
  return o}
const close=(m,W,H)=>morph(morph(m,W,H,2,true),W,H,2,false);
function comps(m,W,H,minA){const lab=new Int32Array(W*H),out=[],st=[];let n=0;
  for(let i=0;i<W*H;i++){if(!m[i]||lab[i])continue;n++;let x0=1e9,y0=1e9,x1=-1,y1=-1,a=0;st.push(i);lab[i]=n;
    while(st.length){const p=st.pop(),x=p%W,y=(p-x)/W;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const q=yy*W+xx;if(m[q]&&!lab[q]){lab[q]=n;st.push(q)}}}
    if(a>minA)out.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1})}
  return out}
// 12/23 21시 관점②(한국어판과 같음): photo-only or big colored sticker turns were dropped → counted as '(media)' like the chat file. Uniform background only (default/dark); wallpapers skipped as before.
function photos(img,bub){const {data,width:W,height:H}=img,px=i=>[data[4*i],data[4*i+1],data[4*i+2]],sx=Math.max(1,Math.round(W*0.03)),sm=[];
  for(let yy=0;yy<H;yy+=Math.max(1,H>>7))sm.push(px(yy*W+sx));const med=[0,1,2].map(k=>sm.map(c=>c[k]).sort((p,q)=>p-q)[sm.length>>1]);
  const d=c=>Math.max(Math.abs(c[0]-med[0]),Math.abs(c[1]-med[1]),Math.abs(c[2]-med[2]));if(sm.filter(c=>d(c)<=12).length<sm.length*0.85)return [];
  const sc=Math.max(1,Math.round(W/260)),w=Math.ceil(W/sc),h=Math.ceil(H/sc),m=new Uint8Array(w*h),top=Math.round(W*0.30);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const X=xx*sc,Y=yy*sc;if(X<W*0.02||Y<top)continue;if(d(px(Y*W+X))>30)m[yy*w+xx]=1}
  for(const r of bub)for(let yy=Math.floor(r.y/sc);yy<=Math.ceil((r.y+r.h)/sc)&&yy<h;yy++)for(let xx=Math.floor(r.x/sc);xx<=Math.ceil((r.x+r.w)/sc)&&xx<w;xx++)m[yy*w+xx]=0;
  const mm=close(morph(morph(m,w,h,2,false),w,h,2,true),w,h),out=[];for(const r1 of comps(mm,w,h,(w*0.2)**2) /* 먼저 가는 글자(이름표·시각)를 지우고(열기) 사진 속 바탕색 비슷한 구멍을 메움(닫기) */){let k=0;for(let yy=r1.y;yy<r1.y+r1.h;yy++){let l=-1,rr=-1;for(let xx=r1.x;xx<r1.x+r1.w;xx++)if(mm[yy*w+xx]){if(l<0)l=xx;rr=xx}if(l>=0)k+=rr-l+1}const r0={...r1,fill:k/(r1.w*r1.h)}; /* 영어판 comps는 채움을 안 돌려줌 — 12/24: 한국어판처럼 줄마다 왼끝~오른끝(사진 속 회색·파란 부분이 말풍선으로 빠진 구멍도 채움으로) */const r={x:r0.x*sc,y:r0.y*sc,w:r0.w*sc,h:r0.h*sc};
    if(r.w<W*0.25||r.h<W*0.2||r0.fill<0.8)continue;const who=r.x+r.w>W*0.88&&r.x>W*0.3?'me':r.x<W*0.2&&r.x+r.w<W*0.9?'them':null;if(who)out.push({...r,who,kind:r0.fill>=0.95?'photo':'sticker',fill:r0.fill})} // 꽉 찬 네모 = 사진, 모양이 덜 찬 큰 그림 = 색 있는 이모티콘(전엔 통째로 빠짐)
  return out}
// 12/24 05시 관점②(한국어판과 같음): WhatsApp date pill between messages ('Yesterday', 'December 23, 2026') = the day changed, but
// '11:00 PM → next day 11:10 PM' was counted as a 10-minute reply. Find flat centered pills on a uniform background; pipeline checks the text is a date.
function datePills(img,bub){const {data,width:W,height:H}=img,px=i=>[data[4*i],data[4*i+1],data[4*i+2]],sm=[];if(!bub.length)return [];
  for(const sx of [Math.round(W*0.01),Math.round(W*0.99)])for(let yy=0;yy<H;yy+=Math.max(1,H>>7))sm.push(px(yy*W+sx));const med=[0,1,2].map(k=>sm.map(c=>c[k]).sort((p,q)=>p-q)[sm.length>>1]);
  const d=c=>Math.max(Math.abs(c[0]-med[0]),Math.abs(c[1]-med[1]),Math.abs(c[2]-med[2]));if(sm.filter(c=>d(c)<=12).length<sm.length*0.85)return [];
  const sc=Math.max(1,Math.round(W/260)),w=Math.ceil(W/sc),h=Math.ceil(H/sc),m=new Uint8Array(w*h),y0=Math.min(...bub.map(r=>r.y));
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const X=xx*sc,Y=yy*sc;if(Y<=y0||X<W*0.15||X>W*0.85)continue;if(d(px(Y*W+X))>8)m[yy*w+xx]=1}
  const out=[];for(const r0 of comps(close(m,w,h),w,h,(w*0.06)**2)){const r={x:r0.x*sc,y:r0.y*sc,w:r0.w*sc,h:r0.h*sc};
    if(Math.abs(r.x+r.w/2-W/2)>W*0.05||r.h<W*0.03||r.h>W*0.085||r.w<W*0.12||r.w>W*0.7)continue;
    if(bub.some(b=>b.y<r.y+r.h&&r.y<b.y+b.h&&b.x<r.x+r.w&&r.x<b.x+b.w))continue;out.push(r)}
  return out}
function bubbles(img,app){const W=img.width,H=img.height,{y,w}=masks(img,app),minA=(W/750)**2*1500;
  const b=[...comps(close(y,W,H),W,H,minA).map(r=>({...r,who:'me'})),...comps(close(w,W,H),W,H,minA).filter(r=>r.x>W*0.02&&r.x<W*0.2).map(r=>({...r,who:'them'}))];
  // 12/28 16시 관점②: iMessage tapbacks (♥ 👍 ‼️ badge sitting on the top corner of the other person's bubble) were read as an extra '(emoji)' message
  // from the other side → a small badge whose bottom overlaps the top edge of an opposite-side bubble, near its corner, is a reaction: not read, not scored.
  for(let i=b.length-1;i>=0;i--){const r=b[i];if(r.h<W*0.075&&r.w<W*0.16&&b.some(q=>q!==r&&q.who!==r.who&&q.h>r.h*1.2&&r.y<q.y&&r.y+r.h>q.y-W*0.01&&r.x<q.x+q.w+W*0.03&&r.x+r.w>q.x-W*0.03&&(Math.abs(r.x+r.w/2-q.x)<W*0.06||Math.abs(r.x+r.w/2-(q.x+q.w))<W*0.06)))b.splice(i,1)}
  // 12/24 05시 관점②(한국어판과 같음): white/blue/green parts inside a photo were picked up as extra bubbles (empty or garbage text) → drop bubbles 80%+ inside a photo/sticker box.
  if(b.length){const ph=photos(img,b),ov=(r,q)=>Math.max(0,Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x))*Math.max(0,Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y));
    for(let i=b.length-1;i>=0;i--)if(ph.some(q=>ov(b[i],q)>=0.8*b[i].w*b[i].h))b.splice(i,1);for(const q of ph)b.push(q)}
  return b.sort((a,c)=>a.y-c.y||a.x-c.x)}
// 가림 상자(상대 이름 머리 띠·프로필 원·이름표) — 분석 전에 이미지에서 지운다
function maskRects(img,bub){const W=img.width,r=[[0,0,W,Math.round(W*0.30)]];let prev=null;
  for(const b of bub){if(b.who==='them'&&!(prev&&prev.who==='them'&&b.y-prev.bottom<W*0.04)){
      r.push([0,Math.max(0,b.y-Math.trunc(W*0.05)),b.x-4,b.y+b.h]);r.push([b.x,Math.max(0,b.y-Math.trunc(W*0.045)),b.x+Math.trunc(W*0.3),b.y-2])}
    prev={who:b.who,bottom:b.y+b.h}}
  return r}
function tidy(t){t=t.replace(/\s+/g,' ').trim().replace(/(^| )\|(?=[ ']|$)/g,'$1I') /* 12/23: 대문자 I를 '|'로 읽던 것 */.replace(/^[.,_·\-'`~"“”]+|[.,_·\-'`~"“”]+$/g,'').trim();const c=t.replace(/ /g,'');
  if(/^(ha){2,}h?$/i.test(c))return 'haha';return t}
function parseTime(s){const m=s.match(/(\d{1,2})[:.;](\d{2})\s*(AM|PM|am|pm)?/);if(!m)return null;const pm=/pm/i.test(m[3]||'');if(!m[3]){const h=parseInt(m[1]);if(h>=13&&h<=23)return h*60+parseInt(m[2])}/* 12/23: 24-hour '22:01' kept as 22:01 */return (parseInt(m[1])%12+(pm?12:0))*60+parseInt(m[2])}
// 12/28 21h privacy: only US-style numbers were hidden in screenshots — +44 7700 900123, +82 10 2222 3333, +61 412 345 678 stayed. Same rule as the chat file now: any run of 9+ digits with spaces/dashes/brackets.
const INTL=/\+?\(?\d[\d\s().-]{7,}\d/g;
// 12/28 21시 관점⑧·②: 글자 읽기가 메일 주소를 틀리게 읽으면('jisu.kim@gmail.com'→']|54.110ㅁ(@80311.600') 메일 규칙에 안 걸려 글도 말풍선도 안 가려지던 것 → @ 앞뒤로 글자가 붙고 뒤에 점이 있는 덩어리는 메일로 보고 가림(@이름 같은 부르기는 그대로)
const LOOSEMAIL=/[^\s@]{2,}@[^\s@]*[.,][^\s@]{2,}/g;
const hide=t=>t.replace(EMAIL,'[email hidden]').replace(LOOSEMAIL,'[email hidden]').replace(PHONE,'[number hidden]').replace(INTL,x=>x.replace(/\D/g,'').length>=9?'[number hidden]':x);
// 12/23: whether AM/PM was actually read (then a 12-hour gap can be told apart)
const hasAP=s=>/\d{1,2}[:.;]\d{2}\s*(AM|PM|am|pm)/.test(String(s||''))||/(^|[^\d])(1[3-9]|2[0-3]|0\d)[:.;]\d{2}/.test(String(s||''));
const api={isDark,datePills,bubbles,maskRects,tidy,parseTime,hasAP,hide,PHONE};
if(typeof module!=='undefined')module.exports=api;else root.MaeumExtractEN=api;
})(this);
