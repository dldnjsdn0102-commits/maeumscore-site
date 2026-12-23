// 509③ 관심 변화(카톡 대화 파일 전용) — 주(월~일)별 관심 지수·답장 속도·그날 먼저 연락한 비율·대화량.
// 브라우저 안에서만 계산하고 서버로 보내지 않는다. 같은 파일·같은 선택이면 언제나 같은 결과(결정적).
(function(root){
const S=()=>root.MaeumScore||(typeof require!=='undefined'?require('./score.js'):null);
// YYYYMMDD → 그 주 월요일 YYYYMMDD (UTC 날짜 계산이라 시간대와 무관)
function weekKey(day){if(!/^\d{8}$/.test(day||''))return null;const d=new Date(Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6,8)));
  const k=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-k);return d.toISOString().slice(0,10).replace(/-/g,'')}
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
const MIN_MSGS=6,MIN_THEM=2,MAX_WEEKS=12,TH=10; // TH: 흔들림만 있는 가상 대화 300개 중 흐름으로 잘못 본 비율 11.7%, 실제 변화 잡은 비율 85%(12/20 sim)
function weekly(parsed,me,them,sc){sc=sc||S(); // sc: 점수 함수 묶음(영어판은 MaeumScoreEN, 12/23)
  const all=parsed.msgs.filter(x=>(x.name===me||x.name===them)&&weekKey(x.day));
  const by=new Map();for(const x of all){const k=weekKey(x.day);if(!by.has(k))by.set(k,[]);by.get(k).push(x)}
  const out=[];
  for(const [wk,xs] of [...by.entries()].sort((a,b)=>a[0]<b[0]?-1:1)){
    const msgs=xs.map(x=>({who:x.name===me?'me':'them',text:x.text,min:x.min,day:x.day}));
    const nThem=msgs.filter(m=>m.who==='them').length;
    if(xs.length<MIN_MSGS||nThem<MIN_THEM)continue; // 너무 적은 주는 점수가 흔들려 빼고 '대화 적음'으로 센다
    // 점수는 날마다 끊어 시간 계산이 날을 넘지 않게 한 뒤 한 주 전체로
    const score=sc.interest(msgs).score;
    // 답장 속도: '나 → 상대'로 바로 이어진 곳의 간격(6시간 넘으면 뺌). 12/23: 자정을 넘긴 답장(밤 11:58 → 0:03)도 날짜까지 넣어 셈(점수와 같게)
    const DN=d=>/^\d{8}$/.test(d||'')?Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8))/864e5:null;
    const lags=[];for(let i=1;i<xs.length;i++){const a=xs[i-1],b=xs[i];
      if(a.name===me&&b.name===them&&a.min!=null&&b.min!=null&&DN(a.day)!==null&&DN(b.day)!==null){const g=(DN(b.day)-DN(a.day))*1440+b.min-a.min;if(g>=0&&g<=360)lags.push(g)}}
    // 그날 첫 메시지를 상대가 보낸 날의 비율
    const days=new Map();for(const x of xs)if(!days.has(x.day))days.set(x.day,x.name);
    const first=[...days.values()].filter(n=>n===them).length/days.size;
    // 12/24 관점⑪: 같은 주를 나·상대 바꿔 센 '내 쪽 지수'(그래프 점선)
    let mine=null;try{mine=sc.mine?sc.mine(msgs):null}catch(_){}
    out.push({week:wk,score,me:mine,lag:lags.length?Math.round(median(lags)):null,first:Math.round(first*100),count:xs.length,days:days.size})}
  return out.slice(-MAX_WEEKS)}
// 최근 2주 평균 vs 그 앞 최대 4주 평균(3주면 마지막 1주 vs 앞 2주). 차이가 TH점 이상일 때만 '흐름'으로 본다(주별 점수의 자연스러운 흔들림보다 커야 함 — sim.js로 정함).
function direction(ws){if(ws.length<3)return {dir:'few',diff:0};
  const m=a=>a.reduce((s,x)=>s+x.score,0)/a.length;
  const recent=ws.length>=4?ws.slice(-2):ws.slice(-1),before=ws.length>=4?ws.slice(-6,-2):ws.slice(-3,-1);
  const diff=Math.round(m(recent)-m(before));return {dir:diff>=TH?'up':diff<=-TH?'down':'flat',diff}}
// 12/24 08시 관점⑪(경쟁 앱 2곳 모두 '시간대별' 분석이 있고 우리는 없었음): 두 사람 대화가 가장 많이 오간 시간대(두 사람 메시지 합).
// 상대 한 사람의 활동 시각을 따로 보여 주지 않는다(감시 유도 금지) — 두 사람 합계와, 그 시간대에 '나 → 상대'로 이어진 답장 간격 가운데값만.
// 띠: 새벽 2~6 · 오전 6~12 · 낮 12~18 · 저녁 18~22 · 밤 22~2. 메시지 20개·이틀 미만이거나 가장 많은 띠가 35% 미만이면 '고르게 퍼짐'.
const BANDS=[['dawn',120,360],['am',360,720],['day',720,1080],['eve',1080,1320],['night',1320,1560]];
const bandOf=min=>{const m=min<120?min+1440:min;for(const [k,a,b] of BANDS)if(m>=a&&m<b)return k;return null};
function hours(parsed,me,them){
  const xs=parsed.msgs.filter(x=>(x.name===me||x.name===them)&&x.min!=null&&x.min>=0&&x.min<1440);
  const days=new Set(xs.map(x=>x.day));
  if(xs.length<20||days.size<2)return {band:null,reason:'few',total:xs.length};
  const cnt={};for(const x of xs){const k=bandOf(x.min);cnt[k]=(cnt[k]||0)+1}
  const order=BANDS.map(b=>b[0]);const top=order.slice().sort((a,b)=>(cnt[b]||0)-(cnt[a]||0)||order.indexOf(a)-order.indexOf(b))[0];
  const share=Math.round((cnt[top]||0)/xs.length*100);
  if(share<35)return {band:null,reason:'spread',total:xs.length,share};
  const DN=d=>/^\d{8}$/.test(d||'')?Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8))/864e5:null;
  const lags=[];for(let i=1;i<xs.length;i++){const a=xs[i-1],b=xs[i];
    if(a.name===me&&b.name===them&&bandOf(b.min)===top&&DN(a.day)!==null&&DN(b.day)!==null){const g=(DN(b.day)-DN(a.day))*1440+b.min-a.min;if(g>=0&&g<=360)lags.push(g)}}
  return {band:top,share,total:xs.length,lag:lags.length>=3?Math.round(median(lags)):null}}
function analyze(parsed,me,them,sc){const weeks=weekly(parsed,me,them,sc);let hr=null;try{hr=hours(parsed,me,them)}catch(_){}return Object.assign({weeks,hours:hr},direction(weeks))}
const api={analyze,weekly,direction,weekKey,hours,bandOf,TH,MIN_MSGS};
if(typeof module!=='undefined')module.exports=api;else root.MaeumTrend=api;
})(typeof window!=='undefined'?window:globalThis);
