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
function analyze(parsed,me,them,sc){const weeks=weekly(parsed,me,them,sc);return Object.assign({weeks},direction(weeks))}
const api={analyze,weekly,direction,weekKey,TH,MIN_MSGS};
if(typeof module!=='undefined')module.exports=api;else root.MaeumTrend=api;
})(typeof window!=='undefined'?window:globalThis);
