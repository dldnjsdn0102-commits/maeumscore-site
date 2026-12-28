// 대화 캡처 → 말풍선 찾기·가림·글자 읽기 (브라우저 안에서만 처리, extract.py 이식)
// img: {data:Uint8ClampedArray RGBA, width, height}
(function(root){
// 12/28 21시 관점⑧: 방침은 '전화번호·메일은 가림'인데 +82 10 …·82-10-… 국제 표기, 02-123-4567 같은 집 전화, 주민등록번호·계좌번호(하이픈으로 묶인 숫자 9자리 이상)가 글 그대로 남던 것 → 함께 가림. 날짜(2026-12-25, 8자리)·금액(원)·시각은 그대로.
const PHONE=/(?:(?:\+\s?82|\b82(?=[-\s.]))[-\s.]?\(?0?\)?\s?|0)1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, EMAIL=/[\w.+-]+@[\w-]+\.[\w.]+/g;
const LONGNUM=/(?<![\d,.])\d{2,6}(?:-\d{1,7}){1,4}(?![\d,.]|\s?원|\s?만)/g, longNum=(t,rep)=>t.replace(LONGNUM,x=>x.replace(/\D/g,'').length>=9?rep:x);
function rgb2hsv(r,g,b){ // OpenCV 8bit 규칙: H 0~180, S·V 0~255
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx,s=mx?255*(mx-mn)/mx:0;let h=0;
  if(mx!==mn){if(mx===r)h=60*(g-b)/(mx-mn);else if(mx===g)h=120+60*(b-r)/(mx-mn);else h=240+60*(r-g)/(mx-mn)}
  if(h<0)h+=360;return [h/2,s,v]}
// 다크모드 판정: 화면 평균 밝기가 낮으면 상대 말풍선 = 짙은 회색(밝은 모드는 흰색)
function isDark(img){const {data,width:W,height:H}=img;let s=0,n=0;for(let i=0;i<W*H;i+=7){s+=0.299*data[4*i]+0.587*data[4*i+1]+0.114*data[4*i+2];n++}return s/n<90}
// 흰 배경 테마 판정(관점② 12/21): 왼쪽 가장자리(폭 2%, 말풍선·프로필이 오지 않는 자리)가 거의 흰색이면 흰 배경 —
// 이때 상대 말풍선은 흰색이 아니라 옅은 회색이라, 흰색으로 찾으면 화면 전체가 한 덩어리가 되어 상대 말이 다 사라졌다.
function isWhiteBg(img){const {data,width:W,height:H}=img,xs=Math.max(1,Math.trunc(W*0.02));let n=0,k=0;
  for(let y=Math.trunc(H*0.15);y<H;y+=5)for(let x=0;x<xs;x+=2){const i=4*(y*W+x);n++;if(data[i]>=248&&data[i+1]>=248&&data[i+2]>=248)k++}
  return n>0&&k/n>0.8}
function masks(img){const {data,width:W,height:H}=img,y=new Uint8Array(W*H),w=new Uint8Array(W*H),dark=isDark(img),wb=!dark&&isWhiteBg(img);
  for(let i=0;i<W*H;i++){const r=data[4*i],g=data[4*i+1],b=data[4*i+2];
    if(dark){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<=10&&mn>=44&&mx<=78)w[i]=1}
    else if(wb){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<=10&&mn>=226&&mx<=246)w[i]=1}
    else if(r>=245&&g>=245&&b>=245)w[i]=1;const [h,s,v]=rgb2hsv(r,g,b);if(h>=20&&h<=35&&s>=150&&v>=200)y[i]=1}
  return {y,w,dark,wb}}
function morph(m,W,H,r,dil){const o=new Uint8Array(W*H),t=new Uint8Array(W*H); // 분리형 사각 커널
  for(let yy=0;yy<H;yy++)for(let x=0;x<W;x++){let a=dil?0:1;for(let k=-r;k<=r;k++){const xx=x+k;const v=xx<0||xx>=W?(dil?0:1):m[yy*W+xx];if(dil?v:!v){a=dil?1:0;break}}t[yy*W+x]=a}
  for(let yy=0;yy<H;yy++)for(let x=0;x<W;x++){let a=dil?0:1;for(let k=-r;k<=r;k++){const y2=yy+k;const v=y2<0||y2>=H?(dil?0:1):t[y2*W+x];if(dil?v:!v){a=dil?1:0;break}}o[yy*W+x]=a}
  return o}
const close=(m,W,H)=>morph(morph(m,W,H,2,true),W,H,2,false);
function comps(m,W,H,minA){const lab=new Int32Array(W*H),out=[],st=[];let n=0;
  for(let i=0;i<W*H;i++){if(!m[i]||lab[i])continue;n++;let x0=1e9,y0=1e9,x1=-1,y1=-1,a=0;st.push(i);lab[i]=n;
    while(st.length){const p=st.pop(),x=p%W,y=(p-x)/W;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const q=yy*W+xx;if(m[q]&&!lab[q]){lab[q]=n;st.push(q)}}}
    if(a>minA){let span=0;for(let yy=y0;yy<=y1;yy++){let l=-1,r=-1;for(let x=x0;x<=x1;x++)if(lab[yy*W+x]===n){if(l<0)l=x;r=x}if(l>=0)span+=r-l+1}
      out.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,fill:span/((x1-x0+1)*(y1-y0+1))})}}
  return out}
// 날짜 띠(가운데 정렬 알약, '2026년 12월 19일 금요일')는 다크모드에서 상대 말풍선 색과 같다 → 가운데에 놓이고 왼쪽 여백이 큰 덩어리는 뺀다(m6, 12/20)
const isPill=(r,W)=>Math.abs(r.x+r.w/2-W/2)<W*0.04&&r.x>W*0.2&&r.h<W*0.07;
// 보내기 버튼(관점② 12/23 21시): 글을 쓰는 중에 찍은 캡처는 맨 아래 입력창 오른쪽의 노란 동그라미(보내기)가 '나'의 말풍선으로 잡혀 빈 말 한 차례가 생겼다 → 맨 아래(폭 20% 안)의 정사각형에 가까운 동그라미(채움 0.83 미만)는 뺀다. 말풍선은 둥근 네모라 채움이 더 높다.
const isSend=(r,W,H)=>r.who==='me'&&r.y+r.h>H-W*0.2&&r.fill<0.83&&Math.abs(r.w-r.h)<r.h*0.15&&r.h<W*0.1;
// 관점②(12/28 16시): 카톡 말풍선 리액션(하트·좋아요 + 숫자 알약)이 말풍선 바로 아래 작은 흰 알약으로 붙는다 → 따로 잡혀 '(이모티콘)'·'1'·'2' 같은 없는 말이 생겨
// 말 수·주고받기가 부풀던 것. 낮은(한 줄 말풍선보다 확실히 낮은) 흰 덩어리가 다른 말풍선 바로 아래에 같은 쪽 끝을 맞춰 붙어 있으면 리액션으로 보고 읽지 않는다(점수에도 안 넣음).
const isReact=(r,all,W)=>r.who==='them'&&r.h<W*0.062&&r.w<W*0.75&&all.some(b=>b!==r&&b.h>r.h*1.4&&r.y-(b.y+b.h)>=-2&&r.y-(b.y+b.h)<W*0.03&&(Math.abs(r.x-b.x)<W*0.03||Math.abs(r.x+r.w-(b.x+b.w))<W*0.03));
// 이모티콘·스티커(관점② 12/21): 말풍선 없이 그림만 오는 이모티콘이 흰색·노란색이면 말풍선으로 잡혀 말한 사람이 뒤바뀌었다
// (내가 보낸 흰 스티커 → '상대', 상대가 보낸 노란 이모티콘 → '나'). 말풍선은 ① 상대는 왼쪽(폭 14% 근처)에서 시작하고
// 내 것은 오른쪽 끝에 붙으며 ② 둥근 네모라 줄마다 꽉 찬다(채움 0.88 넘음). 자리가 반대편이면 그쪽 사람의 이모티콘,
// 모양이 둥근 네모가 아니면 이모티콘으로 보고 글자를 읽지 않는다(점수에서는 '(이모티콘)' = 낱말 없는 짧은 반응).
function classify(r,W){const left=r.x<W*0.3,right=r.x+r.w>W*0.85;
  if(r.who==='them'&&!left&&right)return {...r,who:'me',kind:'emoticon'};
  if(r.who==='me'&&!right&&left)return {...r,who:'them',kind:'emoticon'};
  if(r.fill<0.86&&r.h>W*0.15&&r.w>r.h*0.5&&r.w<r.h*2)return {...r,kind:'emoticon'};return r} // 작은 말풍선(꼬리 달린 'ㅇㅋ')은 채움이 낮아도 말풍선
// 답장 말풍선(관점② 12/23): 카톡 '답장'은 말풍선 맨 위에 'OO에게 답장'(이름) + 원래 말을 옅게 적고 가는 가로줄 아래에 새 말을 쓴다.
// 통째로 읽으면 ① 상대·내 이름이 읽은 대화·리포트·가려진 캡처에 그대로 나오고 ② 남의 말(원문)이 이 사람 말로 세져 길이·질문이 부풀었다.
// → 말풍선 안에서 '거의 한 줄 전체가 바탕색과 살짝 다른 가는 가로줄'을 찾아, 줄 위(이름·원문)는 읽지 않고 가리며 줄 아래만 읽는다.
function replyLine(img,b){const {data,width:W}=img,px=(x,y)=>{const i=4*(y*W+x);return [data[i],data[i+1],data[i+2]]};
  const cx=b.x+(b.w>>1),ref=px(cx,Math.min(b.y+Math.max(2,Math.round(b.h*0.02)),b.y+b.h-1)),d=(c,e)=>Math.max(Math.abs(c[0]-e[0]),Math.abs(c[1]-e[1]),Math.abs(c[2]-e[2]));
  const x0=b.x+Math.round(b.w*0.12),x1=b.x+Math.round(b.w*0.88),tk=Math.max(4,Math.round(W*0.006));let run=0,top=-1;
  for(let y=b.y+Math.round(b.h*0.2);y<b.y+Math.round(b.h*0.8);y++){let k=0,n=0,s=0;const c0=px(cx,y);
    for(let x=x0;x<x1;x+=2){n++;const c=px(x,y),e=d(c,ref);if(e>=6&&e<=90&&d(c,c0)<=14)k++}
    if(k/n>=0.92){if(!run)top=y;run++}else{if(run&&run<=tk)return {top,bottom:y};run=0}}
  return null}
// 사진 말풍선(관점② 12/23 21시): 사진만 보낸 차례는 흰·노란 말풍선이 아니라 통째로 빠져 답장 비율·속도가 틀어졌다.
// 바탕이 한 가지 색(기본 바탕·다크)일 때만, 바탕색과 다른 큰 네모(가로 25%·세로 20% 이상, 꽉 찬 네모)가
// 상대 자리(프로필 칸 오른쪽)나 내 자리(오른쪽 끝)에 있으면 '(사진)' 한 차례로 센다. 글자는 읽지 않고, 가린 캡처에서는 덮는다.
// 배경 그림을 쓴 캡처는 바탕을 알 수 없어 예전처럼 건너뛴다.
function photos(img,bub,top0){const {data,width:W,height:H}=img,px=i=>[data[4*i],data[4*i+1],data[4*i+2]],sx=Math.max(1,Math.round(W*0.03)),sm=[];
  for(let yy=0;yy<H;yy+=Math.max(1,H>>7))sm.push(px(yy*W+sx));const med=[0,1,2].map(k=>sm.map(c=>c[k]).sort((p,q)=>p-q)[sm.length>>1]);
  const d=c=>Math.max(Math.abs(c[0]-med[0]),Math.abs(c[1]-med[1]),Math.abs(c[2]-med[2]));if(sm.filter(c=>d(c)<=12).length<sm.length*0.85)return [];
  const sc=Math.max(1,Math.round(W/260)),w=Math.ceil(W/sc),h=Math.ceil(H/sc),m=new Uint8Array(w*h),top=Math.round(Math.min(Math.max(W*0.11,(top0??0)-2),W*0.3));
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const X=xx*sc,Y=yy*sc;if(X<W*0.13||Y<top)continue;if(d(px(Y*W+X))>30)m[yy*w+xx]=1}
  for(const r of bub)for(let yy=Math.floor(r.y/sc);yy<=Math.ceil((r.y+r.h)/sc)&&yy<h;yy++)for(let xx=Math.floor(r.x/sc);xx<=Math.ceil((r.x+r.w)/sc)&&xx<w;xx++)m[yy*w+xx]=0;
  const out=[];for(const r0 of comps(close(morph(morph(m,w,h,2,false),w,h,2,true),w,h),w,h,(w*0.2)**2) /* 먼저 가는 글자(이름표·시각)를 지우고(열기) 사진 속 바탕색 비슷한 구멍을 메움(닫기) */){const r={x:r0.x*sc,y:r0.y*sc,w:r0.w*sc,h:r0.h*sc};
    if(r.w<W*0.25||r.h<W*0.2||r0.fill<0.8)continue;const who=r.x+r.w>W*0.88&&r.x>W*0.3?'me':r.x<W*0.35&&r.x+r.w<W*0.9?'them':null;if(who)out.push({...r,who,kind:r0.fill>=0.95?'photo':'emoticon',fill:r0.fill})} // 꽉 찬 네모 = 사진, 모양이 덜 찬 큰 그림 = 색 있는 이모티콘(전엔 통째로 빠짐)
  return out}
// 날짜 띠로 날이 바뀐 곳(관점② 12/24 05시): 한 캡처 안에 '2026년 12월 23일 수요일' 띠가 말 사이에 있으면 앞뒤가 다른 날인데,
// 시각만 보고 '오후 8:22 → 다음 날 오후 9:10'을 48분 만의 답장으로 셌다(속도가 실제보다 빠름). 기본 배경의 띠는 반투명 어두운 알약이라
// 말풍선으로도 안 잡힌다 → 바탕이 한 가지 색일 때 가운데 놓인 납작한 알약(바탕과 다른 색 덩어리)을 찾는다. 글자 확인(날짜인지)은 pipeline에서.
function datePills(img,bub){const {data,width:W,height:H}=img,px=i=>[data[4*i],data[4*i+1],data[4*i+2]],sm=[];if(!bub.length)return [];
  for(const sx of [Math.round(W*0.01),Math.round(W*0.99)])for(let yy=0;yy<H;yy+=Math.max(1,H>>7))sm.push(px(yy*W+sx)); /* 양 끝 1% 줄(프로필 사진·말풍선 바깥)에서 바탕색 */const med=[0,1,2].map(k=>sm.map(c=>c[k]).sort((p,q)=>p-q)[sm.length>>1]);
  const d=c=>Math.max(Math.abs(c[0]-med[0]),Math.abs(c[1]-med[1]),Math.abs(c[2]-med[2]));if(sm.filter(c=>d(c)<=12).length<sm.length*0.85)return [];
  const sc=Math.max(1,Math.round(W/260)),w=Math.ceil(W/sc),h=Math.ceil(H/sc),m=new Uint8Array(w*h),y0=Math.min(...bub.map(r=>r.y));
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const X=xx*sc,Y=yy*sc;if(Y<=y0||X<W*0.15||X>W*0.85)continue;if(d(px(Y*W+X))>8)m[yy*w+xx]=1}
  const out=[];for(const r0 of comps(close(m,w,h),w,h,(w*0.08)**2)){const r={x:r0.x*sc,y:r0.y*sc,w:r0.w*sc,h:r0.h*sc};
    if(Math.abs(r.x+r.w/2-W/2)>W*0.05||r.h<W*0.03||r.h>W*0.085||r.w<W*0.2||r.w>W*0.7)continue;
    if(bub.some(b=>b.kind!=='pill'&&b.y<r.y+r.h&&r.y<b.y+b.h&&b.x<r.x+r.w&&r.x<b.x+b.w))continue;out.push(r)}
  return out}
// 프로필 사진 칸(왼쪽 15%) 안의 노란색은 말이 아니다(노란 프로필 사진이 '나'의 말로 잡히던 것)
function bubbles(img){const W=img.width,H=img.height,{y,w}=masks(img),minA=(W/750)**2*1500;
  const all=[...comps(close(y,W,H),W,H,minA).filter(r=>r.x+r.w>W*0.15).map(r=>({...r,who:'me'})),...comps(close(w,W,H),W,H,minA).filter(r=>r.x>W*0.08).map(r=>({...r,who:'them'}))];
  const b=all.filter(r=>!(r.who==='them'&&isPill(r,W))&&!isSend(r,W,H)&&!isReact(r,all,W)).map(r=>classify(r,W)).map(r=>{if(r.kind==='emoticon')return r;const l=replyLine(img,r);return l?{...r,reply:l}:r});b.top=all.length?Math.min(...all.map(r=>r.y)):null;
  // 관점②(12/24 05시): 사진 속 흰·노란 부분(종이·하늘·노란 물건)이 말풍선으로 따로 잡혀 빈 말·엉뚱한 글자('`배 배')가 한 차례 더 생기던 것 →
  // 사진(또는 큰 그림) 네모 안에 80% 넘게 들어간 말풍선은 버린다. 사진 바깥의 진짜 말풍선은 겹치지 않아 그대로.
  if(all.length){const ph=photos(img,b,b.top),ov=(r,q)=>Math.max(0,Math.min(r.x+r.w,q.x+q.w)-Math.max(r.x,q.x))*Math.max(0,Math.min(r.y+r.h,q.y+q.h)-Math.max(r.y,q.y));
    for(let i=b.length-1;i>=0;i--)if(ph.some(q=>ov(b[i],q)>=0.8*b[i].w*b[i].h))b.splice(i,1);for(const q of ph)b.push(q)}
  return b.sort((a,c)=>a.y-c.y||a.x-c.x)}
// 가림 상자(상대 이름 머리 띠·프로필 원·이름표) — 분석 전에 이미지에서 지운다
// 머리 띠: 아이폰 캡처는 상태 바+이름 띠가 폭의 20%를 넘는다 → 첫 말풍선(또는 날짜 띠) 바로 위까지 덮되 폭의 30%를 넘지 않게(m6)
function maskRects(img,bub){const W=img.width,first=bub.top??(bub.length?Math.min(...bub.map(b=>b.y)):0);
  const top=Math.round(Math.min(Math.max(W*0.11,first-2),W*0.3)),r=[[0,0,W,top]];let prev=null;
  for(const b of bub){if(b.who==='them'&&!(prev&&prev.who==='them'&&b.y-prev.bottom<W*0.04)){
      r.push([0,Math.max(0,b.y-Math.trunc(W*0.075)),b.x-4,b.y+b.h]);r.push([b.x,Math.max(0,b.y-Math.trunc(W*0.045)),b.x+Math.trunc(W*0.3),b.y-2])}
    prev={who:b.who,bottom:b.y+b.h}}
  return r}
function tidy(t){t=t.replace(/\s+/g,' ').trim().replace(/^\S{1,12}에게 ?답장(?:\s+|$)/,'') /* 답장 줄을 못 찾았을 때도 'OO에게 답장' 이름 머리는 지움 */.replace(/^[.,_·\-'`~"“”]+|[.,_·\-'`~"“”]+$/g,'').trim();const c=t.replace(/ /g,'');
  if(/^[ㅇo0O○◦]{2,}$/.test(c))return 'ㅇㅇ';if(/^[ㅋㅌ=]{2,}$/.test(c))return 'ㅋ'.repeat(c.length);return t}
// 12/23 23시 관점②: 24시간제 폰 캡처('22:01')는 13~23시를 12로 나눠 10:01로 읽어, 아침 09:00 말에 저녁 21:05 답장이 '5분 답장'으로 세지던 것 → 13~23시는 그대로, 13시 이상·'08:30'처럼 0으로 시작하는 시각은 오전·오후처럼 '하루 안 정확한 시각'으로 표시(hasAP)
function parseTime(s){const m=s.match(/(오전|오후)?\s*(\d{1,2})[:.;](\d{2})/);if(!m)return null;const h=parseInt(m[2]);if(!m[1]&&h>=13&&h<=23)return h*60+parseInt(m[3]);return (h%12+(m[1]==='오후'?12:0))*60+parseInt(m[3])}
// 12/28 21시 관점⑧·②: 글자 읽기가 메일 주소를 틀리게 읽으면('jisu.kim@gmail.com'→']|54.110ㅁ(@80311.600') 메일 규칙에 안 걸려 글도 말풍선도 안 가려지던 것 → @ 앞뒤로 글자가 붙고 뒤에 점이 있는 덩어리는 메일로 보고 가림(@이름 같은 부르기는 그대로)
const LOOSEMAIL=/[^\s@]{2,}@[^\s@]*[.,][^\s@]{2,}/g;
const hide=t=>longNum(t.replace(EMAIL,'[메일 가림]').replace(LOOSEMAIL,'[메일 가림]').replace(PHONE,'[번호 가림]'),'[번호 가림]');
// 12/23 관점①: 오전·오후가 실제로 읽혔는지(읽혔으면 12시간 차이를 구별할 수 있음)
const hasAP=s=>/(오전|오후)\s*\d{1,2}[:.;]\d{2}/.test(String(s||''))||/(^|[^\d])(1[3-9]|2[0-3]|0\d)[:.;]\d{2}/.test(String(s||''));
const api={isDark,isWhiteBg,datePills,classify,replyLine,bubbles,maskRects,tidy,parseTime,hasAP,hide,PHONE};
if(typeof module!=='undefined')module.exports=api;else root.MaeumExtract=api;
})(this);
