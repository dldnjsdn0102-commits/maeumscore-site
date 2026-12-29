// 관심 지수(0~100) — score.py와 같은 규칙(결정적). 브라우저·Node 공용.
(function(root){
const POS=['궁금','같이','언제','보고 싶','보고싶','만나','좋다','좋아','재밌','대박','어땠','사진','주말','꼭','헐'];
// 12/23 관점①: '사랑해'가 다가오는 말로 안 세져(영어판 'love'는 셈) '보고 싶다'(74)보다 낮은 59점이던 것 → '사랑해·사랑한' 추가('사랑니' 같은 말은 안 셈).
POS.push('사랑해','사랑한');
// 12/28 20시 관점①(존댓말 가상 대화): 반말 '좋다'·'어땠어?'는 적극 표현(+14)인데 같은 뜻 존댓말 '좋네요'·'좋습니다'·'어떠셨어요?'는 0이던 것 → 존댓말 짝만 더함('좋네' 반말은 예전처럼 안 셈).
POS.push('좋네요','좋습니다','어떠셨','기대돼','기대된','기대되','기대됩','기대할게','기대해'); // '기대돼요'·'기대된다!'(다가오는 말)도 0이던 것 함께
const NEG=['바빠','나중에','글쎄','몰라','수고'];
// 12/23 관점②: 캡처에서 '응'이 '으'·'으 ='로 읽히는 일이 잦아(가상 캡처 밝은·다크 둘 다) '으'도 단답, 글자 옆 잡티(= - _ |)는 떼고 봄
// 12/24 01시 관점①: 'ㅋ'·'ㅎ' 한 글자만 보낸 답은 웃음(두 글자 이상)도 아니고 'ㅇ'처럼 짧은 반응인데 아무 신호도 아닌 말로 세져 '응'(35점)보다 높게(56점) 나오던 것 → 단답
// 12/28 19시 관점①: 존댓말 대화의 단답 '네네'·'넵넵'·'예'·'그래요'가 단답으로 안 세져, 같은 단답 대화가 반말(응·ㅇㅇ)보다 10점 높게 나오던 것(38 vs 48) → 반말 단답과 짝이 되는 존댓말만 더함
const SHORT=new Set(['ㅇㅇ','응','그래','ㅇㅋ','ㅇ','웅','네','ㅇㅇㅇ','넵','넹','넴','엉','어','으','ㅋ','ㅎ','네네','넵넵','넹넹','예','예예','옙','그래요']);
// 12/22 관점①: '응.'·'ㅇㅇ!'·'ㅇㅋ~'처럼 끝에 부호만 붙어도 단답이 아닌 것으로 세져 점수가 20점 넘게 뛰던 것 → 부호·공백을 떼고 본다.
const isShort=t=>SHORT.has(String(t).replace(/[\s.!~,…·^=\-_|]+/g,''));
// 12/22 관점①: '만나기 싫어'·'안 좋아'·'별로 안 궁금해'·'보고 싶지 않아'가 다가오는 말(+14)로 세지던 것 → 바로 앞 '안·못·별로' 또는
// 바로 뒤 '~지 않/~지 마/~기 싫'이 붙은 낱말은 세지 않는다. 물음표가 있는 말('안 궁금해?'·'재밌지 않아?')은 되묻는 말이라 그대로 센다.
const NEG_BEFORE=/(?:^|[\s,.~!])(?:안|못|별로)\s?$/;
// 12/24 04시 관점①: '당분간은 만나기 어려울 것 같아'의 '만나'가 다가오는 말(+8)로 세져 정중한 거절 대화가 72점이던 것 → '~기 어렵/힘들/곤란'도 부정으로 봄
const NEG_AFTER=/^[가-힣]{0,3}\s?[가-힣]{0,2}\s?(?:지\s?않|진\s?않|지는\s?않|지\s?마|지\s?말|기\s?싫|긴\s?싫|기는\s?싫|게\s?싫|기\s?(?:어렵|어려|힘들|힘드|곤란)|긴\s?(?:어렵|어려|힘들|힘드))/;
function hitWord(t,w,strict){if(!strict&&(t.includes('?')||t.includes('？')))return t.includes(w);let i=t.indexOf(w);
 while(i>=0){if(!NEG_BEFORE.test(t.slice(Math.max(0,i-4),i))&&!NEG_AFTER.test(t.slice(i+w.length,i+w.length+9)))return true;i=t.indexOf(w,i+1)}return false}
const isPos=t=>!isStop(t)&&!isFriend(t)&&POS.some(w=>hitWord(t,w));
// 다가오는 말을 부정한 말('만나기 싫어'·'안 보고 싶어')은 거절에 가까워 '단답·미루기'로 센다. '안 바빠'는 바쁘다는 말이 아니라서 미루기로 세지 않는다.
const isDecline=t=>!(t.includes('?')||t.includes('？'))&&POS.some(w=>t.includes(w)&&!hitWord(t,w));
// 12/23 관점①: 상대가 나에게 묻는 '요즘 바빠?'·'그거 몰라?'는 미루는 말이 아니라 관심 질문인데 '단답·미루기'로 세져 점수가 깎이던 것 →
// '바빠·몰라' 바로 뒤에 물음표가 붙은 곳은 미루기로 세지 않는다('바빠서 나중에 얘기해'·'몰라 ㅋㅋ'는 그대로).
const ASKNEG=/(바빠|몰라)(요|여)?\s*[?？]/g;
// 12/23 관점①: '오늘도 수고했어 푹 쉬어'·'수고 많았어'는 마음 쓰는 말인데(우리 답장 예시도 쓰는 말) 미루기로 세지던 것 →
// '수고' 뒤에 '했·많·하셨'이 오면 세지 않는다. 대화를 끝내는 '수고'·'수고해'·'수고하세요'는 그대로 미루기.
const CARE=/수고\s?(했|많|하셨|하셨어|하셨네)/g;
// 12/23 관점①: 한 마디로 거절하는 '싫어'·'됐어'·'싫은데'가 아무 신호도 아닌 말(57점)로 세지던 것 → 그 말만 보냈을 때 단답·미루기로 센다('싫어 ㅋㅋ 장난'은 그대로).
const REJECT=new Set(['싫어','됐어','싫은데','싫다','됐다','안돼','안 돼']);
const isReject=t=>REJECT.has(String(t).replace(/[.!~,…·^]+/g,'').trim());
// 12/24 04시 관점①: '다음 주도 힘들 것 같아'·'안 될 것 같아' 같은 에두른 거절이 아무 신호도 아닌 말로 세지던 것 → 미루기로 셈.
// 물음표가 있는 말('이번 주는 힘들 것 같은데 다음 주 어때?')은 다른 날을 묻는 말이라 세지 않음. '오늘 일 힘들었어'처럼 '것 같'이 없는 말도 그대로.
// '시험 어려울 것 같아'처럼 약속과 상관없는 말은 빼려고, '어려울·힘들·안 될'은 만남·날짜 말이 같이 있을 때만('못 갈·못 볼·못 만날'은 그 자체로 셈).
const SOFTNO_T=/(?:못\s?갈|못\s?볼|못\s?만날|못\s?나갈)\s?(?:것|거)\s?같/,SOFTNO_C=/(?:어려울|힘들|안\s?될|바쁠)\s?(?:것|거)\s?같/,WHEN=/당분간|한동안|만나|보기|보는|가기|가는|시간|그날|오늘|내일|모레|주말|이번\s?주|다음\s?주|약속|연락|저녁|점심|요일|[0-9]\s?시/;
// 12/28 관점①: '음 당분간 바쁠 것 같아 미안해'처럼 두 번째 약속도 미루는 말이 아무 신호 아닌 긴 답으로 세져, 약속 두 번을 사양한 대화가 63점(질문 없이 단답만 하는 대화 60점보다 높음)이던 것 →
// '바쁠 것 같'도 에두른 거절 말에 넣고, 기간 말 '당분간·한동안'도 날짜 말로 봄('요즘 바쁠 것 같아?'처럼 묻는 말·날짜 말 없는 '바쁠 것 같아'는 그대로).
// 12/28 18시 관점⑫: 그 때를 딱 잘라 거절하는 '내일은 안 돼'·'다음 주도 안 돼 미안'·'토요일은 불가능해'·'주말엔 못 만나'·'내일은 좀 힘들어'가 거절로 안 세지던 것 → 때 말+은/는/도 바로 뒤 안 돼·못 만나·불가능이면 사양('내일 늦으면 안 돼'처럼 조사 없는 말은 그대로)
const SOFTNO_D=/(?:당분간|내일|모레|주말|이번\s?주|다음\s?주|[월화수목금토일]요일|그날|오늘|저녁|점심)(?:은|는|도|엔|에는|에도)\s?(?:좀\s?|아마\s?|진짜\s?|정말\s?)*(?:안\s?(?:돼|될|되)|못\s?(?:만나|봐|볼|가|갈|나가)|불가능|힘들어|어려워|괜찮지\s?않)/;
const SOFTNO={test:t=>SOFTNO_T.test(t)||(SOFTNO_C.test(t)&&WHEN.test(t))||SOFTNO_D.test(t)};
// 12/28 관점①: '이번 주는 바쁠 것 같은데 다음 주는 괜찮아!'·'이번 주는 힘들 것 같은데 다음 주는 돼!'처럼 다른 때를 내놓는 말이 '단답·미루기'로 세져 그냥 거절과 같은 54점이던 것 → 미루기로 세지 않음.
// 12/28 18시 관점⑫: '내일은 안 돼'·'다음 주도 못 만나'·'내일 출근이라 일찍 자야 돼'처럼 그 때를 거절하거나 다른 일을 말한 문장까지 '다른 때 제안'으로 읽혀 점수가 오르고 '좋아 내일 보자!'가 나오던 것 → 때 말과 긍정 말 사이·뒤에 안·못·불·-야·않/지 않이 있으면 제안 아님
const ALT=(()=>{const T=/다음\s?(?:주|달|번|주말)|담주|끝나(?:면|고)|그\s?뒤에?|[월화수목금토일]요일|내일|모레/g,P=/괜찮|돼|되|가능|보자|만나|볼래|시간\s?(?:나|돼|있|될)|어때|좋아|비어/;return{test(t){t=String(t);T.lastIndex=0;let m;while((m=T.exec(t))){const r=t.slice(m.index+m[0].length),p=r.match(P);if(!p||p.index>12)continue;const mid=r.slice(0,p.index),aft=r.slice(p.index+p[0].length);if(/(?:안|못|불|야|않)\s*$/.test(mid)||/(?:^|\s)(?:안|못)\s/.test(mid)||/^(?:지|진|진\s?않)\s?않|^면/.test(aft))continue;return true}return false}}})();
// 12/28 20시 관점①(존댓말 가상 대화 240개): '몰라'·'몰라요'만 미루는 말로 세고, 같은 뜻 단답 '모르겠어요'·'잘 모르겠어'는 0이라 존댓말 대화가 최대 +11점 높던 것 →
// 말 전체가 '(잘) 모르겠어(요)'뿐일 때만 미루는 말로 셈('어떻게 할지 모르겠어 ㅠ 골라줘'처럼 이어지는 말, '아직 모르겠어'(아직 안 정함)는 그대로).
const DKSHORT=/^\s*(?:음+[.~,]*\s*|글쎄요?[.~,]*\s*|저도\s*|나도\s*)?(?:잘\s*)?모르겠(?:어|어요|네요|다|습니다|는데요?)\s*[ㅎㅋㅠㅜ.~!…]*\s*$/;
// 12/29 19시 관점①: 상대가 '그냥 연락하지 마'·'이제 연락 그만했으면 좋겠어'·'관심 없어'처럼 연락을 그만해 달라고 해도 아무 신호도 아닌 말(웃음·되묻기는 그대로 셈)로 세져
// 80점대가 나오고 답장 예시가 '조만간 내가 맛있는 데 데려갈게'이던 것 → 연락 중단 요청은 단답·미루기에 크게 감점(−45)하고, 그 말의 웃음·질문·다가오는 말은 세지 않음.
// 답장 예시는 상대의 뜻을 받아들이는 말만(replies.js). '자고 있을 때는 연락하지 마'처럼 때를 정한 말, '장난·농담', 묻는 말('연락하지 말까?'), '카톡 그만하고 자자'는 빼요.
const STOP_RE=/(?:연락|카톡|톡|문자|디엠|메시지)\s?(?:좀\s?|더\s?|다시\s?)?(?:하지\s?마|하지\s?말아|하지\s?말라|하지\s?말았으면|안\s?했으면|안\s?하면\s?좋겠|그만\s?(?:해|하|했으면|좀|하자|합시다|해\s?줘|해\s?주세요|하세요)?)|그만\s?(?:연락|보내|좀\s?보내|카톡|문자)|더\s?(?:이상|는)\s?(?:연락|보내지|만나고\s?싶지\s?않)|신경\s?(?:꺼|끄)|귀찮게\s?(?:하지|좀\s?하지)\s?마|차단\s?(?:할게|할거|할 거|한다|했|해\s?버|하기\s?전)|(?:너한테|너에게|너랑은|너랑|당신한테|그쪽한테)\s?(?:관심|마음)\s?(?:이\s?)?없|^\s*(?:미안(?:해|한데)?\s*[,.]?\s*)?(?:관심|마음)\s?(?:이\s?)?없(?:어|어요|습니다|다)/;
const STOP_X=/장난|농담|ㅋㅋ\s*아니|자자|잘\s?자|자러|하고\s?(?:자|쉬)|(?:때|땐|때는|동안|중에|중엔|까지|전엔|전에는|오늘은|지금은|당분간은|회의\s?중)\s?(?:연락|카톡|톡|문자)|내가\s?(?:할게|먼저|연락할게)/;
const isStop=t=>{t=String(t);if(STOP_X.test(t))return false;return t.split(/(?<=[?？!.])\s+/).some(c=>!/[?？]\s*[ㅋㅎㅠㅜ]*$/.test(c)&&STOP_RE.test(c))};
// 12/29 19시 관점①④: '나 남자친구 있어 미안'·'난 너를 친구로만 생각해'·'좋은 친구로 지내자'가 아무 신호도 아닌 말로 세져 79·73점, 답장 예시가 '다음 주에 시간 맞으면 한번 보자!'·'맛있는 데 데려갈게'이던 것 →
// 선을 긋는 말은 사양하는 말로 세고(그 말의 다가오는 말은 안 셈) 답장 예시는 그 뜻을 받는 말만(replies.js). 묻는 말('남친 있어?')·'남친 없어'·'장난'은 그대로. 연락 중단처럼 크게 빼지는 않음(친구로는 대화를 이어 갈 수 있어서).
const FRIEND_RE=/(?:남자\s?친구|남친|여자\s?친구|여친|애인|만나는\s?(?:사람|분)|사귀는\s?(?:사람|분))\s?(?:이\s?|가\s?)?(?:있(?:어|어요|거든|거든요|는데|는데요|습니다|음|다)|생겼)|친구로(?:만|서만)?\s?(?:생각|지내|남|보|봐)|좋은\s?친구(?:로|사이)|친구\s?사이로\s?(?:지내|남)|(?:사귈|연애할|만날)\s?(?:생각|마음)(?:은|이)?\s?없|그런\s?(?:감정|마음)(?:은|이)?\s?(?:없|아니|안\s?들)|이성으로\s?(?:안|못)\s?(?:보|느껴)/;
const isFriend=t=>{t=String(t);if(/장난|농담/.test(t))return false;return t.split(/(?<=[?？!.])\s+/).some(c=>!/[?？]\s*[ㅋㅎㅠㅜ]*$/.test(c)&&FRIEND_RE.test(c))};
const isNeg=t=>{if(isStop(t)||isFriend(t))return true;if(!isShort(t)&&ALT.test(t))return false;const u=t.replace(ASKNEG,' ').replace(CARE,' ');return NEG.some(w=>hitWord(u,w,true))||DKSHORT.test(t)||isShort(t)||isReject(t)||isDecline(t)||(!/[?？]/.test(t)&&SOFTNO.test(t))};
// 12/23 22시 관점①: 카톡은 물음표 없이 묻는 일이 많아 '넌 뭐했어'·'너 오늘 뭐 했어'·'ㅇㅇ 너는'·'밥 먹었니'가 질문으로 안 세지던 것 →
// 끝이 '너는/넌/너도'(되묻기), 의문사(뭐·언제·어디·누구·왜·어떻게·몇)+물음 끝맺음, '-니/-냐'(었니·했냐 등 동사 뒤)로 끝나면 질문.
// 12/24 01시 관점①: 줄임말·사투리·존댓말로 물음표 없이 묻는 말('머해'·'뭐함'·'뭐하노'·'어디 사노'·'언제 시간 됨'·'뭐 먹음'·'어디세요'·'밥 묵었나')이 '나에게 질문'으로 안 세지던 것 →
// 의문사(머·모 포함) 뒤 끝맺음 '-함·-음·-됨·-노·-요·-임'과 '-었나'도 질문. '왜냐면 바빠서요'·'뭐가 뭔지 몰라요'는 질문 아님.
const ASKBACK=/(^|\s)(너|넌|너는|너도|니는|넌요|너는요|그쪽은|님은)\s*[ㅋㅎ~.!]*\s*$/,ASKWH=/(^|\s)(뭐|뭘|언제|어디|누구|왜|어떻게|몇|머(?=\s?(해|하|함|먹|야|임))|모(?=\s?(해|하|함|야)))(?![가-힣]*든)[가-힣]{0,3}(\s|$)/,ASKEND=/(어|아|야|해|돼|나|래|와|가|봐|냐|니|지|함|음|됨|노|요|임|심)\s*[ㅋㅎ~]*\s*$/,ASKNOT=/없어|거든|는지|하면|그냥|별거|별로|뭐든|아무|왜냐|때문|몰라|모르/,ASKNI=/(었|았|했|하|되|있|없|먹|가|와|봤|잤|자|알|좋)(니|냐|나요|니\s?ㅋ+|냐\s?ㅋ+)\s*$|(묵었|먹었|잤|갔|왔)나\s*[ㅋㅎ~]*\s*$/;
const isAsk=t=>t.includes('?')||t.includes('？')||t.includes('어땠')||t.includes('어떠셨')||hitWord(t,'궁금')||ASKBACK.test(t)||ASKWH.test(t)&&ASKEND.test(t)&&!ASKNOT.test(t)||ASKNI.test(t);
// 파이썬 round()와 같은 반올림(짝수 쪽) — 같은 대화면 파이썬판과 같은 점수
function pyround(x,n=0){const a=Math.abs(x),e=a.toFixed(60),i=e.indexOf('.'),tail=e.slice(i+1+n);
 let r=Number(a.toFixed(n));
 if(/^50*$/.test(tail)){const f=10**n,lo=Math.floor(a*f);r=(lo%2===0?lo:lo+1)/f}
 return x<0?-r:r}
const clamp=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
const len=s=>[...s].length;
// 12/23 관점①: 카톡 대화 파일(날짜가 있는 메시지)은 12시간제 캡처처럼 시각만으로 이어 붙이면 ① 밤 11시 뒤 자정을 넘긴 메시지부터
// 끝까지 시각이 전부 사라져(다음 날 아침 빠른 답장이 속도에서 빠짐) ② 하루 늦게 같은 시각쯤 온 답장이 '5분 만의 답장'으로 세졌다 →
// 모든 시각 있는 메시지에 날짜가 있으면 '날짜×1440+분' 실제 시각으로 계산한다. 6시간 넘게 걸린 답은 전처럼 속도 계산에서 뺀다.
// 날짜 없는 캡처는 예전 방식 그대로(점수 변화 없음).
const DN=d=>/^\d{8}$/.test(d||'')?Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8))/864e5:null;
const MAXLAG=360;
// 시각 x(분)를 앞 시각 prev 바로 뒤의 같은 시각(12시간 단위)으로 — 자정을 넘겨도 이어짐(예전엔 자정 뒤 시각이 사라짐)
// 앞뒤 두 시각 모두 오전·오후(AM/PM)가 읽혔으면 24시간 단위로 — 아침 9:00 말에 저녁 9:05 답장이 '5분 답장'으로 세지던 것(12/23)
const nextT=(x,prev,ap)=>{const P=ap?1440:720,b=((x%P)+P)%P;return b+P*Math.max(0,Math.ceil((prev-2-b)/P))};
function normTimes(msgs){
 if(msgs.some(m=>m.min!=null&&DN(m.day)!==null)&&msgs.every(m=>m.min==null||DN(m.day)!==null))
  return msgs.map(m=>m.min==null?null:DN(m.day)*1440+m.min);
 // 12/23 23시: pap = 앞 시각이 '하루 안 정확한 틀'인지. 오전·오후(또는 24시간제 13시 이상)가 없는 시각으로 시작한 뒤 정확한 시각이 나오면 그 차이(SH)로 틀을 맞춰 이어 셈 — 정확한 시각끼리 12시간 넘게 벌어져 보이던 것 방지
 let prev=null,pend=null,off=0,pap=false,SH=0;const out=[];for(const m of msgs){let t=m.min??null,raw=t,fresh=prev===null;
 // 12/24 관점②: 캡처 속 날짜 띠 뒤 첫 말(brk) — 날이 바뀌었으니 앞 말과의 간격을 속도에 넣지 않고 새 구간으로 시작(시각 틀도 새로)
 if(m.brk&&prev!==null){off+=100000;prev=null;pend=null;fresh=true;pap=false;SH=0}
 if(t!==null&&prev!==null){t=(pap&&m.ap)?nextT(t+SH,prev,true):nextT(t,prev,false); if(t-prev>360)t=null;
  // 12/23 관점①: 6시간 넘게 쉬거나 밤을 넘긴 뒤 시각이 끝까지 사라지던 것 — 끊긴 뒤 첫 시각을 기억했다가 다음 시각이 60분 안에 이어지면 새 구간으로 이어 셈(구간 사이 간격은 MAXLAG를 넘겨 속도에서 빠짐). 한 번 잘못 읽힌 시각은 이어지는 시각이 없으면 전처럼 버림.
  if(t===null&&pend!==null){const t2=nextT(raw,pend.v,pend.ap&&!!m.ap);
   if(t2-pend.v<=60){off+=100000;out[pend.i]=pend.v+off;prev=pend.v;t=t2;fresh=pend.ap;if(!pend.ap)pap=false;pend=null}}
  if(t===null){pend={i:out.length,v:((raw%1440)+1440)%1440,ap:!!m.ap};out.push(null);continue}}
 if(t!==null)pend=null;out.push(t===null?null:t+off); if(t!==null){if(fresh){pap=!!m.ap;SH=0}else if(m.ap&&!pap){pap=true;SH=(((t-raw)%1440)+1440)%1440}prev=t}} return out}
// 글자 오독 보정(o1): 낱말 하나가 통째로 핵심 낱말과 '자주 헷갈리는 자모'만 다를 때 그 낱말로 본다(예: 글써→글쎄, 얼→헐).
// 낱말 안 부분 일치는 보정하지 않는다(얼마·얼굴은 그대로). 정답 글에는 아무 변화가 없어야 한다(test_o1).
const FUZZ=['글쎄','헐','몰라','대박','궁금','바빠','수고','좋아','좋다','만나','같이','언제'];
const CI={'ㅎ':'ㅇ','ㅆ':'ㅅ','ㄸ':'ㄷ','ㅃ':'ㅂ','ㅉ':'ㅈ','ㄲ':'ㄱ','ㅊ':'ㅈ'},CM={'ㅔ':'ㅓ','ㅐ':'ㅓ','ㅕ':'ㅓ','ㅖ':'ㅓ','ㅒ':'ㅓ','ㅠ':'ㅜ','ㅛ':'ㅗ'};
const I='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',M='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
function sig(w){let o='';for(const ch of w){const c=ch.charCodeAt(0)-0xAC00;if(c<0||c>11171){o+=ch;continue}
 const i=I[Math.floor(c/588)],m=M[Math.floor(c%588/28)],f=c%28;o+=(CI[i]||i)+(CM[m]||m)+(f===20?19:f)+'|'}return o}
const FSIG=new Map(FUZZ.map(w=>[sig(w),w]));
function canon(t){return t.split(' ').map(tok=>{const m=tok.match(/^([가-힣]+)([^가-힣]*)$/);if(!m||FUZZ.includes(m[1]))return tok;
 const hit=FSIG.get(sig(m[1]));return hit?hit+m[2]:tok}).join(' ')}
// 12/21 관점①: 대화 파일의 '(사진)·(이모티콘)' 같은 자리 표시는 글이 아니다 — '사진'이 적극 표현으로, 6글자가 긴 답장으로 잘못 세지던 것을
// 낱말 없는 2글자 반응('··')으로 본다(질문·웃음·적극·단답 어느 쪽에도 안 셈).
const PH=/^\((사진|동영상|이모티콘|삭제된 메시지|음성메시지|파일|통화|통화 시도|지도|연락처|샵검색|링크|송금)\)$/;
// 12/22 관점①(보드 592): 한 말을 말풍선 2~3개로 나눠 보내는 사람은 메시지당 길이·질문·웃음·적극 비율이 쪼개져 점수가 3~11점 내려가던 것 →
// 같은 사람이 이어 보낸 말풍선(2분 안, 또는 캡처처럼 시각이 안 보이는 말풍선)은 한 차례로 묶어 센다. 6시간 넘게 지나 다시 보낸 말은 따로 센다.
const GAP=2;
function turns(msgs,ts){const out=[];for(let i=0;i<msgs.length;i++){const m=msgs[i],t=ts[i],L=out[out.length-1],known=m.min!=null;
 const join=L&&L.who===m.who&&(m.day&&L.day?m.day===L.day&&(!known||L.m1==null||m.min-L.m1<=GAP):!(known&&t===null)&&(t===null||L.t1===null||t-L.t1<=GAP));
 if(join){L.text+=' '+m.text;L.n++;if(known)L.m1=m.min;if(t!==null){if(L.t0===null)L.t0=t;L.t1=t}}
 else out.push({who:m.who,text:String(m.text),t0:t,t1:t,n:1,day:m.day,m1:known?m.min:null})}return out}
const LAUGH=/[ㅋㅎ]{2,}|(?:하){2,}|(?:히){2,}|(?:헤){2,}|(?:크){2,}|😂|🤣|😆|😹/g;
function interest(msgs){msgs=msgs.map(m=>({...m,text:PH.test(String(m.text).trim())?'··':canon(m.text)}));const ts=normTimes(msgs),T=turns(msgs,ts),them=T.filter(m=>m.who==='them'),me=T.filter(m=>m.who==='me');
 if(!them.length)return {score:5,parts:{'답장 없음':-45}};
 const p={};const ratio=them.length/Math.max(1,me.length);p['답장 비율']=clamp(-15,12,(ratio-0.8)*20);
 const lt=mean(them.map(m=>len(m.text))),lm=me.length?mean(me.map(m=>len(m.text))):lt;
 // 12/24 관점①: 내 메시지가 모두 빈 글(빈 줄만 보낸 대화 파일 등)이면 0÷0으로 점수가 NaN(화면 'NaN')이던 것 → 영어판과 같게 1글자 아래는 1로 나눔(보통 대화는 그대로)
 p['답장 길이']=clamp(-12,10,(lt/Math.max(1,lm)-0.7)*14);
 const stops=them.filter(m=>isStop(m.text)).length;
 const q=them.filter(m=>!isStop(m.text)&&isAsk(m.text)).length/them.length;p['나에게 질문']=Math.min(12,q*30);
 // 12/23 22시 관점①: '하하'·'히히'·'헤헤'·'크크'와 😂·🤣·😆(대화 파일)가 웃음으로 안 세져 같은 대화가 8점 낮던 것 → 웃음으로 셈('ㅋ'·'하' 하나는 안 셈)
 const lol=them.reduce((s,m)=>s+(isStop(m.text)?0:(m.text.match(LAUGH)||[]).length),0)/them.length;p['웃음']=Math.min(8,lol*10);
 const pos=them.filter(m=>isPos(m.text)).length/them.length;
 const neg=them.filter(m=>isNeg(m.text)).length/them.length;
 p['적극 표현']=Math.min(14,pos*24);p['단답·미루기']=-Math.min(20,neg*30)-(stops?45:0);
 const lags=[];for(let i=1;i<T.length;i++)if(T[i].who==='them'&&T[i-1].who==='me'&&T[i].t0!==null&&T[i-1].t1!==null&&T[i].t0-T[i-1].t1<=MAXLAG)lags.push(Math.max(0,T[i].t0-T[i-1].t1));
 if(lags.length){const md=median(lags);p['답장 속도']=md<=5?10:md<=20?4:md<=60?-4:-12}
 p['먼저 말 걸기']=msgs[0].who==='them'?6:0;
 const raw=Object.values(p).reduce((a,b)=>a+b,0),s=50+48*Math.tanh(raw/45);
 const parts={};for(const k in p)parts[k]=pyround(p[k],1);
 return {score:Math.trunc(pyround(clamp(1,99,s))),parts}}
// 12/23 관점④: 결과 화면 신호 설명을 이 대화에서 실제로 찾은 말로 쓰기 위한 도우미(점수 계산에는 안 씀).
// 다가오는 말은 목록 낱말만, 단답·미루기는 종류별 개수만 돌려줌 — 대화 글·이름을 그대로 내보내지 않음.
// 12/24 관점④: 무료로 보이는 '답장 속도' 설명이 어느 대화든 '답장이 빨리 와요'뿐이라, 이 대화에서 잰 답장 간격 가운데값(점수와 같은 기준, 6시간 넘은 답장 뺌)을 돌려줌(숫자만).
function lagMed(msgs){const ts=normTimes(msgs),T=turns(msgs,ts),a=[];for(let i=1;i<T.length;i++)if(T[i].who==='them'&&T[i-1].who==='me'&&T[i].t0!==null&&T[i-1].t1!==null&&T[i].t0-T[i-1].t1<=MAXLAG)a.push(Math.max(0,T[i].t0-T[i-1].t1));
 return a.length?median(a):null}
function found(msgs){const them=msgs.filter(m=>m.who==='them').map(m=>PH.test(String(m.text).trim())?'··':canon(String(m.text)));
 const pos=[];for(const t of them)for(const w of POS)if(!isStop(t)&&!isFriend(t)&&hitWord(t,w)&&!pos.includes(w.replace('보고싶','보고 싶')))pos.push(w.replace('보고싶','보고 싶'));
 // 12/24 04시 관점④: '당분간은 만나기 어려울 것 같아'가 '“싫어·됐어” 같은 거절하는 말'로 설명돼 실제 말보다 거칠게 읽히던 것 → 한 마디 거절(no)과 사양하는 말(off)을 나눔
 let short=0,put=0,no=0,off=0,stop=0,friend=0;for(const t of them){if(!isNeg(t))continue;if(isStop(t))stop++;else if(isFriend(t))friend++;else if(isShort(t))short++;else if(isReject(t))no++;else if(isDecline(t)||(!/[?？]/.test(t)&&SOFTNO.test(t)))off++;else put++}
 let lag=null;try{lag=lagMed(msgs)}catch(_){}
 // 12/24 관점④: '같이 웃기' 설명이 늘 'ㅋㅋ·ㅎㅎ로'라 '하하'·😂만 쓰는 대화와 안 맞던 것 → 실제로 나온 웃음 모양(종류만)
 const laugh=[];for(const [re,w] of [[/ㅋ{2,}/,'ㅋㅋ'],[/ㅎ{2,}/,'ㅎㅎ'],[/(?:하){2,}|(?:히){2,}|(?:헤){2,}|(?:크){2,}/,'하하'],[/😂|🤣|😆|😹/,'😂']])if(them.some(t=>re.test(t)))laugh.push(w);
 return {pos,short,put,no,off,stop,friend,lag,laugh}}
// 12/24 관점⑪: 나·상대를 바꿔 같은 규칙으로 센 '내 쪽 지수'(결과 한 줄). 상대 지수 계산엔 영향 없음
const mine=msgs=>(msgs.some(m=>m.who==='me')&&msgs.some(m=>m.who==='them'))?interest(msgs.map(m=>({...m,who:m.who==='me'?'them':'me'}))).score:null;
const api={interest,mine,turns,normTimes,pyround,canon,isPos,isShort,isAsk,isNeg,isStop,isFriend,found};
if(typeof module!=='undefined')module.exports=api;else root.MaeumScore=api;
})(this);
