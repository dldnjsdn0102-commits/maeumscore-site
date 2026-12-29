// 510④ 관계 리포트 — 결제 후 열림. 브라우저 안에서만 만들고, PDF는 브라우저 '인쇄 → PDF로 저장'(서버 전송 없음).
// 12/23 관점⑤⑦: PC(마우스)에서는 첫 화면처럼 '이 컴퓨터' — 리포트는 안내 글 바꾸기 뒤에 만들어져 '이 폰'으로 남던 것
const msDev=()=>{try{return (typeof matchMedia==='function'&&matchMedia('(hover:hover) and (pointer:fine)').matches&&!('ontouchstart' in window))?'컴퓨터':'폰'}catch(_){return '폰'}};
// 원칙: 이름 대신 '나/상대', 예시 문장의 전화번호·메일·링크는 가림, 상대 마음 단정·감시·재촉 문구 금지, 같은 대화면 같은 리포트(결정적).
(function(root){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const len=s=>[...String(s)].length;
// 예시 문장 가림: 전화번호·메일·링크·긴 숫자
function mask(t){return String(t||'')
  .replace(/https?:\/\/\S+|www\.\S+/gi,'(링크)')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g,'(메일)')
  .replace(/(?:\+?82[- ]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}/g,'(번호)')
  .replace(/\d{6,}/g,'(숫자)')}
const POS=['궁금','같이','언제','보고 싶','보고싶','만나','좋다','좋아','재밌','대박','어땠','사진','주말','꼭','헐'];
const NEG=['바빠','나중에','글쎄','몰라','수고'];
const SHORT=new Set(['ㅇㅇ','응','그래','ㅇㅋ','ㅇ','웅','네']);
// 12/22: 예시 고르기도 점수와 같은 규칙(score.js) — '만나기 싫어'가 다가오는 말 예시로 뽑히지 않게.
const SC=(typeof MaeumScore!=='undefined'&&MaeumScore.isPos)?MaeumScore:(typeof require!=='undefined'?require('./score.js'):null);
const isQ=t=>SC?SC.isAsk(t):(t.includes('?')||t.includes('？')||t.includes('어땠')||t.includes('궁금'));
// 신호 정의: 보는 것 · 연구 근거(원문 확인한 /science/ 4편만) · 예시 고르기
const SIG=[
 {k:'나에게 질문',see:'상대가 내 이야기에 되묻는지(물음표, “어땠어”, “궁금”, 물음표 없이 묻는 “넌 뭐 했어”·“머해”)',ref:'질문을 많이 하는 사람이 상대에게 더 호감을 얻었다는 대화·스피드 데이트 연구 (Huang 외, 2017, JPSP) — 질문하는 쪽이 호감을 얻는다는 결과라, 질문하는 상대의 마음을 직접 보여 주진 않아요',ex:m=>isQ(m.text)},
 {k:'답장 속도',see:'내 말 다음 상대 답장까지 걸린 시간의 가운데값',ref:'대화에서 빨리 받아 말할수록 서로 더 연결돼 있다고 느낀다는 연구 (Templeton 외, 2022, PNAS) — 말로 하는 대화 연구라 카톡에 그대로 옮길 수는 없어요',ex:null},
 {k:'웃음',name:'같이 웃기',see:'상대 말 속 ㅋㅋ·ㅎㅎ·하하·😂 같은 웃음',ref:'함께 웃는 시간이 긴 커플일수록 더 가깝고 서로 지지받는다고 느꼈다는 연구 (Kurtz·Algoe, 2015, Personal Relationships) — 마주 앉은 대화 연구라 카톡 웃음에 그대로 옮길 수는 없어요',ex:m=>/[ㅋㅎ]{2,}|(?:하){2,}|(?:히){2,}|(?:헤){2,}|(?:크){2,}|😂|🤣|😆|😹/.test(m.text)},
 {k:'적극 표현',name:'다가오는 말',see:'“같이·만나·궁금” 같은 다가오는 말',ref:'마음을 여는 사람을 더 좋아하고, 좋아하는 사람에게 더 털어놓는 경향을 모은 메타분석 (Collins·Miller, 1994, Psychological Bulletin) — 다가오는 말은 이 흐름의 한 모습일 수 있어요',ex:m=>SC?SC.isPos(m.text):POS.some(w=>m.text.includes(w))},
 {k:'답장 비율',see:'내가 보낸 차례에 비해 상대가 보낸 차례(이어 보낸 말풍선은 한 차례)',ref:'',ex:null},
 {k:'답장 길이',see:'내 한 차례 평균 길이에 비해 상대 한 차례 길이',ref:'',ex:null},
 {k:'단답·미루기',see:'“ㅇㅇ·나중에·글쎄” 같은 단답·미루는 말, “만나기 싫어”처럼 다가오는 말을 부정한 말',ref:'',ex:m=>SC?SC.isNeg(m.text):(NEG.some(w=>m.text.includes(w))||SHORT.has(m.text.replace(/ /g,'')))},
 {k:'먼저 말 걸기',see:'이 대화의 첫 메시지를 누가 보냈는지',ref:'',ex:null}];
const EXPL={'답장 비율':['상대도 내 말에 거의 매번 답해요','상대 말수가 적은 편이에요'],'답장 길이':['내 말과 비슷하거나 더 길게 답해요','내 말에 비해 답장이 짧은 편이에요'],'나에게 질문':['나에 대해 되묻고 있어요','되묻는 말이 거의 없어요'],'웃음':['ㅋㅋ·ㅎㅎ로 분위기를 살려요','웃음 표현이 적어요'],'적극 표현':['만나자·같이·궁금 같은 말이 보여요','적극적인 말이 적어요'],'단답·미루기':['단답·미루는 말이 거의 없어요','“나중에·글쎄” 같은 단답이 보여요'],'답장 속도':['답장이 빨리 와요','답장 사이 간격이 길어요'],'먼저 말 걸기':['상대가 먼저 말을 걸었어요','내가 먼저 말을 걸었어요']};
// 0점일 때: 먼저 말 걸기는 '내가 먼저', 단답은 '거의 없음', 나머지는 '영향 없음'(앞뒤가 맞지 않는 설명 방지)
const say=(k,v)=>!EXPL[k]?'':v>0?EXPL[k][0]:v<0?EXPL[k][1]:k==='먼저 말 걸기'?EXPL[k][1]:k==='단답·미루기'?EXPL[k][0]:'이번 대화에서는 점수에 영향이 없어요';
const BAND=s=>s>=75?'대화를 이어 가려는 신호가 많아요':s>=55?'관심은 보이지만 아직 조심스러워요':s>=35?'반응이 짧고 미지근한 편이에요':'지금은 대화에 힘이 덜 실려 있어요';
// 상황별 답장 예시 10개 — 부담 주지 않기, 떠보기·감시·재촉 금지, 40자 이내
const SIT=[
 ['상대가 질문으로 끝냈을 때','먼저 답하고, 같은 질문을 가볍게 돌려주기','나는 오늘 꽤 괜찮았어 ㅎㅎ 너는?'],
 ['답장이 짧게 왔을 때','길게 되묻지 말고 가볍게 받아 주기','그렇구나 ㅎㅎ 편할 때 또 얘기하자!'],
 ['답장이 늦게 왔을 때','늦은 이유를 묻지 않고 대화 내용에만 답하기','오 그랬구나! 나도 그거 궁금했어'],
 ['상대가 바쁘다고 할 때','응원 한마디로 부담 덜어 주기','요즘 많이 바쁘구나, 무리하지 마!'],
 ['대화가 끊길 것 같을 때','상대가 좋아했던 주제로 가볍게 열린 질문','요즘 빠져 있는 거 있어? 궁금하다'],
 ['상대가 사진을 보냈을 때','사진 속 구체적인 것 하나를 짚어 주기','분위기 좋다 ㅎㅎ 거기 어디야? 나도 가 보고 싶다'],
 ['상대가 고민을 말했을 때','해결책보다 먼저 들어 주기','그거 진짜 신경 쓰였겠다. 어떻게 된 거야?'],
 ['약속을 제안하고 싶을 때','날짜·장소를 하나만 구체적으로, 거절해도 괜찮게','이번 주말에 그 전시 같이 갈래? 안 되면 다음에!'],
 ['대화를 기분 좋게 마무리할 때','다음을 기대하게 짧게 끝내기','오늘 얘기 재밌었어 ㅎㅎ 푹 쉬어!'],
 ['며칠 만에 연락할 때','안부 + 이전 대화 주제 하나','잘 지냈어? 지난번 말한 그 영화 봤어?']];
function times(msgs){const M=SC||root.MaeumScore;return M&&M.normTimes?M.normTimes(msgs):msgs.map(m=>m.min??null)}
// 12/22 보드 592: 점수와 같은 기준 — 같은 사람이 이어 보낸 말풍선은 한 차례(score.js turns)
function turnsOf(msgs){const M=SC||root.MaeumScore;return M&&M.turns?M.turns(msgs,times(msgs)):msgs.map(m=>{const t=m.min??null;return {who:m.who,text:String(m.text),t0:t,t1:t,n:1}})}
function lagMedian(msgs){const T=turnsOf(msgs),a=[];for(let i=1;i<T.length;i++)if(T[i].who==='them'&&T[i-1].who==='me'&&T[i].t0!=null&&T[i-1].t1!=null&&T[i].t0-T[i-1].t1<=360)a.push(Math.max(0,T[i].t0-T[i-1].t1));
  if(!a.length)return null;a.sort((x,y)=>x-y);const n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2}
const fmtLag=m=>m==null?'시간 정보가 없어 계산하지 않았어요':m<1?'1분 안':m<60?Math.round(m)+'분':Math.round(m/60*10)/10+'시간';
// 신호별 근거 숫자·예시 문장(상대 말 최대 2개, 짧은 것부터 — 같은 대화면 같은 예시)
const PH=/^\((사진|동영상|이모티콘|삭제된 메시지|음성메시지|파일|통화|통화 시도|지도|연락처|샵검색|링크|송금)\)$/; // 12/23: 통화 기록 자리 표시도 근거로 인용하지 않음(kakao.js와 같게)
function evidence(sg,msgs){const T=turnsOf(msgs),them=T.filter(m=>m.who==='them'&&!PH.test(String(m.text).trim())),me=T.filter(m=>m.who==='me');
  const avg=a=>a.length?Math.round(a.reduce((s,m)=>s+len(m.text),0)/a.length):0;let fact='',ex=[];
  if(sg.k==='답장 비율')fact=`상대 ${them.length}차례 · 나 ${me.length}차례 (이어 보낸 말풍선은 한 차례)`;
  else if(sg.k==='답장 길이'){fact=`평균 글자 수 상대 ${avg(them)}자 · 나 ${avg(me)}자`;const l=[...them].sort((a,b)=>len(b.text)-len(a.text))[0];if(l)ex=[l.text]}
  else if(sg.k==='답장 속도'){const lm=lagMedian(msgs);fact=`상대 답장 간격 가운데값: ${fmtLag(lm)}`+(lm==null?'':' (6시간 안에 온 답장 기준 — 밤사이·다음 날 답장은 늦었다고 깎지 않고 빼요)')}
  else if(sg.k==='먼저 말 걸기')fact=msgs.length?`이 대화의 첫 메시지: ${msgs[0].who==='them'?'상대':'나'}`:'';
  else{const hit=them.filter(sg.ex);fact=`상대 ${them.length}차례 중 ${hit.length}차례`;ex=[...new Set(hit.map(m=>m.text))].sort((a,b)=>len(a)-len(b)||(a<b?-1:1)).slice(0,2)}
  return {fact,ex:ex.map(t=>{t=mask(t);return len(t)>60?[...t].slice(0,60).join('')+'…':t})}}
// 12/29 19시 관점①: 상대가 연락을 그만해 달라고 한 대화에도 '2주 뒤 다시 보기'·'가벼운 열린 질문'처럼 대화를 이어 가라는 제안이 나오던 것 → 그 뜻을 존중하는 제안만.
function plan(s,p,stop){if(stop)return [['상대의 뜻 존중하기','상대가 연락을 그만해 달라고 했어요. 더 연락하지 않는 것이 상대를 존중하는 방법이에요. 답한다면 “알겠어” 정도로 짧게 마무리해 주세요.'],['내 마음 먼저 챙기기','마음이 쓰이는 게 당연해요. 대화를 다시 열어 보기보다, 믿을 만한 사람과 이야기하거나 잠시 다른 일에 마음을 두는 시간을 가져 보세요.']];
const A=[];const g=k=>p[k]||0;
  if(s>=70)A.push(['구체적인 약속 하나 제안하기','대화를 이어 가려는 신호가 많아요. “언제 한번”보다 날짜·장소가 있는 제안 하나가 좋아요. 거절해도 괜찮다는 여지를 같이 남겨 주세요.']);
  if(g('나에게 질문')<4)A.push(['가벼운 열린 질문 하나','상대가 되묻는 말이 적어요. “예/아니오”로 끝나지 않는 가벼운 질문 하나로 상대가 말할 자리를 만들어 보세요. 한 번에 여러 개는 부담이 될 수 있어요.']);
  if(g('단답·미루기')<=-6)A.push(['재촉하지 않고 간격 두기','단답·미루는 말이 보여요. 답을 재촉하거나 이유를 묻기보다, 상대가 편할 때 이어 갈 수 있게 짧게 마무리해 주세요.']);
  if(g('답장 속도')<0)A.push(['답장 시간에 의미 두지 않기','답장 간격이 긴 편이지만, 바쁜 시간대·습관 차이일 수 있어요. 내 답장 속도를 일부러 맞추기보다 대화 내용에 집중해 보세요.']);
  if(g('웃음')<2)A.push(['가벼운 이야기 섞기','웃음 표현이 적어요. 오늘 있었던 작은 일처럼 부담 없는 이야기를 섞으면 대화 분위기가 가벼워질 수 있어요.']);
  if(g('답장 길이')<0||g('답장 비율')<0)A.push(['내 메시지 길이 줄여 보기','상대 말수가 나보다 적어요. 한 번에 긴 메시지보다 짧게 한두 줄로 주고받는 쪽이 이어 가기 쉬울 수 있어요.']);
  A.push(['2주 뒤 다시 보기','같은 대화를 2주 뒤 다시 내보내 올리면 지수가 어떻게 바뀌었는지 비교할 수 있어요. 점수보다 실제로 나눈 대화가 더 중요해요.']);
  return A.slice(0,4)}
// 12/24 관점④: 요약 문장 '‘답장 길이’이에요'·'‘단답·미루기’이에요'(받침 없는 말) 조사 → 받침 따라 이에요/예요. '조금 내린 건'이 −20 같은 큰 감점에도 나오던 것 → '가장 많이 내린 건'
const jo=w=>{const c=String(w).slice(-1).charCodeAt(0)-0xAC00;return c>=0&&c<=11171&&c%28===0?'예요':'이에요'};
function build(d){const r=d.r,msgs=d.msgs||[],s=r.score,p=r.parts||{},them=msgs.filter(m=>m.who==='them');const STOPPED=!!(SC&&SC.isStop&&them.slice(-3).some(m=>SC.isStop(String(m.text)))&&!them.slice(-3).some((m,i,a)=>i>a.map(x=>SC.isStop(String(x.text))).lastIndexOf(true)&&/장난|농담/.test(String(m.text))));
  const parts=SIG.filter(sg=>sg.k in p);
  const bar=v=>{const w=Math.min(50,Math.abs(v)/15*50);return `<span class="rt"><b class="${v>=0?'p':'n'}" style="${v>=0?'left':'right'}:50%;width:${w}%"></b></span>`};
  // 12/23 관점④: 결과 화면과 같게 — 단답·미루기는 이 대화에서 찾은 종류·횟수로(개수만, 대화 글 안 옮김)
  let F=null;try{F=SC&&SC.found?SC.found(msgs):null}catch(_){}
  const wx=k=>{if(k==='단답·미루기'&&F){const a=[];if(F.stop)a.push('연락을 그만해 달라는 말 '+F.stop+'번');if(F.friend)a.push('“친구로 지내자”처럼 선을 긋는 말 '+F.friend+'번');if(F.short)a.push('“응·ㅇㅇ” 같은 단답 '+F.short+'번');if(F.put)a.push('“나중에·글쎄” 같은 미루는 말 '+F.put+'번');if(F.no)a.push('“싫어·됐어” 같은 거절하는 말 '+F.no+'번');if(F.off)a.push('“~기 어려울 것 같아” 같은 사양하는 말 '+F.off+'번');if(a.length)return a.join(', ')+'이 보여요'}return EXPL[k][1]};
  // 12/24 관점④: 신호 줄의 단답·미루기 설명도 아래 '주의해서 볼 신호'와 같게(예전엔 'ㅇㅇ' 단답만 있어도 '“나중에·글쎄” 같은 단답이 보여요')
  const sigHtml=parts.map(sg=>{const v=p[sg.k],e=evidence(sg,msgs),nm=sg.name||sg.k;
    return `<div class="rs"><div class="rsh"><b>${esc(nm)}</b>${sg.ref?'<i>연구 근거</i>':'<i class="g">대화 모양</i>'}<em>${v>0?'+':''}${Math.round(v)}</em></div>${bar(v)}
<p>${esc(sg.k==='단답·미루기'&&v<0?wx(sg.k):say(sg.k,v))} · <span class="rf">${esc(e.fact)}</span></p>
${e.ex.length?`<div class="rq">${e.ex.map(t=>`<p><span>상대</span>${esc(t)}</p>`).join('')}</div>`:''}
<p class="rn">보는 것: ${esc(sg.see)}</p>${sg.ref?`<p class="rn">왜 보나: ${esc(sg.ref)}</p>`:''}</div>`}).join('');
  const neg=parts.filter(sg=>p[sg.k]<0).sort((a,b)=>p[a.k]-p[b.k]);
  const warn=neg.length?neg.slice(0,3).map(sg=>`<li><b>${esc(sg.name||sg.k)} (${Math.round(p[sg.k])})</b> — ${esc(wx(sg.k))}. 바쁜 때·말투 습관일 수도 있어 이것만으로 마음을 판단하지 않아요.</li>`).join(''):'<li>점수를 크게 내린 신호가 없어요.</li>';
  const top=parts.filter(sg=>p[sg.k]>0).sort((a,b)=>p[b.k]-p[a.k]).slice(0,2).map(sg=>sg.name||sg.k);
  const own=(d.replies||[]).map(t=>`<li class="ro">${esc(t)}</li>`).join('');
  // 12/23 관점④: 마지막 말이 내 메시지면 결과 화면과 같은 안내(상대 답 뒤에 쓰기)
  let mine=0;{const T=turnsOf(msgs);for(let i=T.length-1;i>=0&&T[i].who==='me';i--)mine++}
  const mineNote=mine?(/잘 ?자|잘게|굿나잇|좋은 ?꿈/.test(String(msgs[msgs.length-1].text))?'내가 끝인사로 대화를 마쳐서, 아래는 다음 날 먼저 말을 걸 때 쓸 수 있는 예시예요.':'마지막 말이 내 메시지예요'+(mine>=2?'('+mine+'번 이어서)':'')+'. 아래 예시는 상대 답이 온 뒤에 쓰는 걸 권해요.'):'';
  // 12/24 관점⑪: 결과 화면과 같게 '내 쪽 지수'(나·상대를 바꿔 같은 규칙으로 센 값) 한 줄
  let mv=null;try{mv=SC&&SC.mine?SC.mine(msgs):null}catch(_){}
  const bal=mv==null?'':`<p class="rsum">같은 기준으로 센 내 쪽 지수는 ${mv}점이에요. ${Math.abs(mv-s)<=10?'두 사람이 비슷하게 대화를 이어 가고 있어요.':mv>s?'지금은 내 쪽이 대화를 더 이어 가고 있어요.':'지금은 상대 쪽이 대화를 더 이어 가고 있어요.'}</p>`;
  const hourHtml=d.hour?`<section class="rp"><h3>대화가 가장 많이 오간 시간대</h3><p class="rd">${esc(d.hour)}</p><p class="rn">두 사람 메시지를 합쳐 센 시간대예요. 상대 한 사람의 활동 시각은 따로 보여 주지 않아요.</p></section>`:'';
  const t=d.trend;const trendHtml=t&&t.svg?`<section class="rp"><h3>주별 관심 변화</h3><p class="rd">${esc(t.dir||'')}</p><div class="rsvg">${t.svg}</div><p class="rn">같은 파일은 언제나 같은 그래프예요. 메시지가 6개 미만인 주는 빼고 그렸어요. 흐름은 대화 모양의 변화일 뿐 상대의 마음을 단정하지 않아요.</p></section>`:'';
  return `<article class="rpt" aria-label="관계 리포트">
<section class="rp rc"><p class="rk">마음 점수 · 관계 리포트${d.sample?' · <b>예시</b>':''}</p><div class="rbig">${s}<small>/100</small></div><p class="rone">${esc(BAND(s))}</p>
<p class="rsum">${top.length?`가장 크게 점수를 올린 건 ${top.map(x=>'‘'+esc(x)+'’').join('·')}${jo(top[top.length-1])}. `:''}${neg.length?`가장 많이 내린 건 ‘${esc(neg[0].name||neg[0].k)}’${jo(neg[0].name||neg[0].k)}.`:''}</p>
${bal}<ul class="rmeta"><li>읽은 메시지 ${msgs.length}개(상대 ${them.length}개)</li><li>${esc(d.source||'')}</li><li>만든 날 ${esc(d.date||'')}</li></ul>
<p class="rn">이 리포트는 이 ${msDev()} 안에서만 만들었고 서버에 저장되지 않아요. 이름 대신 ‘나·상대’로 적었고, 예시 문장의 전화번호·메일·링크는 가렸어요.</p></section>
<section class="rp"><h3>8가지 신호와 내 대화 속 예시</h3><p class="rn">막대가 가운데보다 오른쪽이면 점수를 올린 신호, 왼쪽이면 내린 신호예요. ‘연구 근거’ 4가지는 원문을 확인한 심리학 연구가 있는 신호, ‘대화 모양’ 4가지는 연구 표시 없이 대화의 모양만 센 신호예요.</p>${sigHtml}</section>
${trendHtml}${hourHtml}
<section class="rp"><h3>주의해서 볼 신호</h3><ul class="rl">${warn}</ul></section>
<section class="rp"><h3>다음 2주, 이렇게 해 보세요</h3><ol class="rl">${plan(s,p,STOPPED).map(([h,b])=>`<li><b>${esc(h)}</b><br>${esc(b)}</li>`).join('')}</ol></section>
<section class="rp"><h3>상황별 답장 예시</h3>${own?`<p class="rn">이 대화에 맞춘 답장${mineNote?' — '+esc(mineNote):''}</p><ul class="rl">${own}</ul>`:''}${STOPPED?'<p class="rn">상대가 연락을 그만해 달라고 한 대화라, 대화를 이어 가는 상황별 예시는 넣지 않았어요.</p>':`<p class="rn">자주 만나는 상황 10가지</p><ol class="rl rsit">${SIT.map(([a,b,c])=>`<li><b>${esc(a)}</b> — ${esc(b)}<br><span class="rr">“${esc(c)}”</span></li>`).join('')}</ol>`}</section>
<section class="rp"><h3>계산 방법과 한계</h3><ul class="rl"><li>관심 지수는 위 8가지 신호를 정해진 규칙으로 더해 0~100으로 바꾼 값이에요. AI가 그때그때 판단하지 않아 같은 대화는 언제나 같은 점수예요.</li><li>점수는 확률이 아니에요. 대화의 모양을 센 지수라 상대의 마음을 단정하지 않아요. 재미·참고용으로 봐 주세요.</li><li>캡처는 화면에 보이는 대화만, 대화 파일은 최근 메시지 위주로 읽어요. 짧은 대화일수록 점수가 크게 흔들릴 수 있어요.</li><li>답장 속도 연구는 말로 하는 대화를 본 것이라 카톡 답장에 그대로 옮길 수는 없어요.</li></ul>
<p class="rn">참고 문헌</p><ol class="rl rref"><li>Huang, Yeomans, Brooks, Minson, Gino (2017). It doesn't hurt to ask: Question-asking increases liking. Journal of Personality and Social Psychology, 113(3), 430–452.</li><li>Templeton, Chang, Reynolds, Cone LeBeaumont, Wheatley (2022). Fast response times signal social connection in conversation. PNAS, 119(4), e2116915119.</li><li>Kurtz, Algoe (2015). Putting laughter in context: Shared laughter as behavioral indicator of relationship well-being. Personal Relationships, 22(4), 573–590.</li><li>Collins, Miller (1994). Self-disclosure and liking: A meta-analytic review. Psychological Bulletin, 116(3), 457–475.</li></ol>
<p class="rn">maeumscore.com · DELO(델로)</p></section></article>`}
const api={build,mask,SIT,plan};if(typeof module!=='undefined')module.exports=api;else root.MaeumReport=api;
})(this);
