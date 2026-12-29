// Interest index (0-100) — English edition of score.js (same weights, English cues). Browser + Node.
(function(root){
const POS=['curious','together','when ','miss you','see you','meet','love','like that','fun','amazing','how was','pic','photo','weekend','definitely','omg','wow','tell me','can\'t wait','sounds good'];
const NEG=['busy','later','not sure','idk','dunno','maybe another','gotta go','good night','tired'];
// 12/24 01h viewpoint 1: 'yup'·'yea'·'aight' read as neutral while 'yep'·'k'·'ya' were short replies (score 58 vs 37) → same short 'ok' family
const SHORT=new Set(['k','ok','okay','sure','yeah','yep','ya','fine','cool','mhm','np','alright','yes','yup','yea','mk','okk','okie','ight','aight']);
// 12/23: 'are you busy?'·'you busy tonight?' asked TO me is interest, not a brush-off — don't count 'busy' there (same as Korean '바빠?').
// 12/28 관점①: 'busy this week, next week works!'·'can't make it Friday but free Saturday?' — a no that offers another time was counted as putting off (54, same as a flat no) → not a brush-off.
// 12/28 18h perspective 12: 'Next week won't work either'·'tomorrow I have to work early' were read as offering another time → a negation or 'have to' inside the match (or 'not' right before it) means no offer
const ALT=(()=>{const R=/\b(?:next (?:week|weekend|month|time)|after (?:that|this|it|work|exams?|finals)|another (?:day|time)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tmrw)\b.{0,24}?\b(?:works?|free|good|fine|okay|ok|could|can|how about|sound|down)\b|\b(?:free|good|down)\b.{0,12}?\b(?:next (?:week|weekend|month)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow)\b/gi,N=/\b(?:won[’']?t|can[’']?t|cannot|don[’']?t|doesn[’']?t|isn[’']?t|aren[’']?t|not|no|never|have to|has to|gotta|got to|need to|must)\b/i,B=/\b(?:not|never|isn[’']?t|aren[’']?t|no)\s+$/i,A=/^(?:[’']t|n[’']?t|not)\b/i;return{test(t){t=String(t);R.lastIndex=0;let m;while((m=R.exec(t))){if(N.test(m[0])||B.test(t.slice(Math.max(0,m.index-12),m.index))||A.test(t.slice(m.index+m[0].length)))continue;return true}return false}}})();
const askFree=t=>String(t).toLowerCase().replace(/\b(?:are\s+)?(?:you|u)\s+busy\b/g,' ').replace(/\b(?:busy|idk)\s*\?/g,' ').replace(/\b(?:i'?ll|i will|i'?m (?:gonna|going to)|can i|may i|could i|should i|let me)\s+(?:call|facetime|ft|video ?call)\s+(?:you|u|ya)\s+later\b/g,' ');
// 12/28 20h viewpoint 1: 'May I call you later?'·"I'll call you later!" (offering a call) counted as putting off (-20, same as 'maybe later') → not counted. 'Talk later'·"I'll text you later"·'maybe later' still count.
// 12/23: an emoji-only text (😂😂) had zero words, so 'every word is a short reply' was vacuously true and it counted as a brush-off (−20).
// Now it needs at least one word; a lone 👍/👌 still counts as a short 'ok'. One-line rejections ('not interested', 'leave me alone') count as putting off.
// 'like you' added to warm words (negation 'i don't like you' is still excluded by hitCue), 'hehe' counts as laughter like Korean ㅎㅎ.
const isShortEn=t=>{const w=String(t).replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean);return w.length?w.length<=2&&w.every(x=>SHORT.has(x)):/^[\s👍👌🙂]+$/u.test(String(t))&&String(t).trim()!==''};
const REJ=new Set(['not interested','leave me alone','no thanks','nope','please stop','stop texting me']);
POS.push('like you');
const clamp=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const median=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
function r1(x){return Math.round(x*10)/10}
// 보드 672(12/23): 한국어판과 같이 6시간 넘은 답장은 속도에서 뺌(/en/science/ 안내와 일치)
const MAXLAG=360;
// 시각 x(분)를 앞 시각 prev 바로 뒤의 같은 시각(12시간 단위)으로 — 자정을 넘겨도 이어짐(예전엔 자정 뒤 시각이 사라짐)
// 앞뒤 두 시각 모두 오전·오후(AM/PM)가 읽혔으면 24시간 단위로 — 아침 9:00 말에 저녁 9:05 답장이 '5분 답장'으로 세지던 것(12/23)
const nextT=(x,prev,ap)=>{const P=ap?1440:720,b=((x%P)+P)%P;return b+P*Math.max(0,Math.ceil((prev-2-b)/P))};
function normTimes(msgs){
 // 12/23: pap = previous time is in an exact 24h frame; SH aligns the frame when exact times follow ambiguous ones (same as Korean score.js)
 let prev=null,pend=null,off=0,pap=false,SH=0;const out=[];for(const m of msgs){let t=m.min??null,raw=t,fresh=prev===null;
 // 12/24 관점②: first message after a date pill in a screenshot (brk) — new day, so start a new segment (that gap is not a reply time)
 if(m.brk&&prev!==null){off+=100000;prev=null;pend=null;fresh=true;pap=false;SH=0}
 if(t!==null&&prev!==null){t=(pap&&m.ap)?nextT(t+SH,prev,true):nextT(t,prev,false); if(t-prev>360)t=null;
  // 12/23 관점①: 6시간 넘게 쉬거나 밤을 넘긴 뒤 시각이 끝까지 사라지던 것 — 끊긴 뒤 첫 시각을 기억했다가 다음 시각이 60분 안에 이어지면 새 구간으로 이어 셈(구간 사이 간격은 MAXLAG를 넘겨 속도에서 빠짐). 한 번 잘못 읽힌 시각은 이어지는 시각이 없으면 전처럼 버림.
  if(t===null&&pend!==null){const t2=nextT(raw,pend.v,pend.ap&&!!m.ap);
   if(t2-pend.v<=60){off+=100000;out[pend.i]=pend.v+off;prev=pend.v;t=t2;fresh=pend.ap;if(!pend.ap)pap=false;pend=null}}
  if(t===null){pend={i:out.length,v:((raw%1440)+1440)%1440,ap:!!m.ap};out.push(null);continue}}
 if(t!==null)pend=null;out.push(t===null?null:t+off); if(t!==null){if(fresh){pap=!!m.ap;SH=0}else if(m.ap&&!pap){pap=true;SH=(((t-raw)%1440)+1440)%1440}prev=t}} return out}
// OCR fix-ups: common misreads of cue words (whole word only)
const FIX={'0k':'ok','okey':'ok','lmfao':'lmao','hahah':'haha','w0w':'wow','bussy':'busy','1dk':'idk','idc':'idk'};
// 12/28 20h viewpoint 1 (texting shorthand vs the same words spelled out, 30 pairs): 'miss u'·'wyd this wknd?'·'ya def' got 0 warm words while 'I miss you'·'this weekend'·'definitely' got +14,
// and 'yh sure'·'gn'·'ttyl' weren't short/putting off like 'yeah sure'·'good night'·'talk later' → read the shorthand as the full word (same score either way)
Object.assign(FIX,{'u':'you','wknd':'weekend','wkend':'weekend','def':'definitely','deff':'definitely','defo':'definitely','yh':'yeah','yeh':'yeah','gn':'good night','gnight':'good night','ttyl':'talk later','sry':'sorry','srry':'sorry','nxt':'next','cant':"can't"});
function canon(t){return t.toLowerCase().replace(/[’`]/g,"'").split(' ').map(w=>{const m=w.match(/^([a-z0-9']+)([^a-z0-9']*)$/);return m&&FIX[m[1]]?FIX[m[1]]+m[2]:w}).join(' ')}
// word count is the English "length" (characters over-reward long words)
const wlen=s=>s.split(/\s+/).filter(Boolean).length;
const words=s=>s.replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean);
// 12/22 (perspective 1): "don't want to meet", "not fun", "never miss you" were counted as warm words (+14).
// A cue right after not/don't/never/didn't/won't (up to 3 words between) is not warm; without a '?', it counts as putting off.
// Questions ("don't you want to meet?") keep counting as warm.
const NEGW=/(?:^|\s)(?:not|don't|dont|do not|never|didn't|didnt|won't|wont|wouldn't)\s+(?:[a-z']+\s+){0,3}$/;
function hitCue(t,w){const s=' '+t+' ';if(t.includes('?'))return s.includes(w);let i=s.indexOf(w);
 while(i>=0){if(!NEGW.test(s.slice(Math.max(0,i-40),i+(w.startsWith(' ')?1:0))))return true;i=s.indexOf(w,i+1)}return false}
const isDecline=t=>!t.includes('?')&&POS.some(w=>(' '+t+' ').includes(w)&&!hitCue(t,w));
// 12/24 04h viewpoint 1 (same as Korean '힘들 것 같아'): soft no's ('I don't think I can', 'won't work', 'can't make it', 'rain check') read as neutral,
// so a polite turn-down scored 64 → count as putting off when there's no '?' ('can't do Friday, how about Sat?' is a counter-offer and stays neutral).
const SOFTNO=/\b(?:can'?t make it|cannot make it|can'?t do (?:it|that|this|today|tonight|tomorrow)|won'?t work|wont work|not gonna work|don'?t think i can|dont think i can|rain ?check|not (?:really )?free|doesn'?t work|does not work|is ?n'?t (?:good|great|ideal) for me|is no good|(?:tomorrow|tonight|today|next week|this weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day),? i (?:can'?t|cannot)(?! wait))\b/;
// 12/28 18h perspective 12: 'tomorrow I can't, sorry'·'next week isn't good for me'·'Saturday doesn’t work' (curly quote, capitals) weren't counted as a no → added, text lowercased and ’ read as '
// 12/29 19h viewpoint 1: 'sorry I have a family thing this weekend, maybe some other time' + 'next week is pretty packed too, I can't promise anything' scored 79 (KO same chat 64):
// 'weekend' counted as a warm word and neither line counted as a soft no → add these soft-no phrases; a soft-no line's warm words don't count.
const SOFTNO2=/\b(?:can'?t promise(?: anything)?|(?:is |are |'s |pretty |really |kinda |super |so )packed|maybe (?:some )?other time|some other time maybe|(?:i |i've )?(?:have|got) (?:a |another )?(?:family |work )?(?:thing|plans?|commitment)(?: (?:this|that|on|then|already))?\b.{0,30}\bsorry|sorry\b.{0,30}\b(?:i |i've )?(?:have|got) (?:a |another )?(?:family |work )?(?:thing|plans?|commitment))\b/;
const softNo=t=>{const u=String(t).toLowerCase().replace(/[’‘]/g,"'");return !u.includes('?')&&(SOFTNO.test(u)||SOFTNO2.test(u))};
// 12/22 (perspective 1, board 592): people who split one message into 2-3 bubbles lost 3-11 points (length, question, laugh and warm rates per bubble).
// Bubbles the same person sends in a row (within 2 minutes, or with no visible time as in screenshots) now count as one turn.
// 12/29 19h viewpoint 1: 'lol just stop texting me', 'please stop texting me', 'not interested, leave me alone' only counted when the whole bubble was exactly that phrase,
// so the chat scored 70-80s and the reply ideas invited more contact → a clear ask to stop contact takes a big hit (−45) on 'Short / putting off', and its laughter/question/warm words don't count.
// Excluded: questions, 'jk / kidding', and time-limited asks ('don't text me while I'm at work', 'don't call me before 9').
const STOP_RE=/\b(?:stop (?:texting|messaging|calling|contacting|talking to|dming) me|(?:don'?t|do not|never|pls don'?t|please don'?t) (?:text|message|call|contact|dm) me(?: again| anymore| ever)?(?=\s*(?:[.!,]|$|\bok\b|\bplease\b|\bpls\b|\blol\b|\bthanks\b|again|anymore))|leave me alone|i'?m not interested(?: in you| in dating you)?(?=\s*(?:[.!,]|$|sorry|lol|tbh))|not interested(?: in you)?(?=\s*(?:[.!,]|$|sorry|tbh))|lose my number|delete my number|(?:i'?m |i am )?(?:gonna |going to )?block(?:ing)? you|blocked you|(?:stop|quit) (?:bothering|bugging|harassing) me)\b/;
const STOP_X=/\bwhy would\b|\bwould i\b|\bi (?:won'?t|wouldn'?t|didn'?t|never|would never)\b|\bnot gonna\b|\bjk\b|kidding|\bjoking\b|while i'?m|when i'?m|\bbefore \d|\bafter \d|\buntil\b|\btill\b|at work|in class|right now|\btonight\b|\btoday\b/;
const isStop=t=>{const u=String(t).toLowerCase().replace(/[’‘]/g,"'");if(STOP_X.test(u))return false;return u.split(/(?<=[?!.])\s+/).some(c=>!/\?\s*\S{0,3}$/.test(c)&&STOP_RE.test(c))};
// 12/29 19h viewpoint 1/4: 'I have a boyfriend haha sorry' / 'I only see you as a friend' / "let's just be friends" counted as nothing (79-83) and ideas were 'My treat next time' →
// a clear 'just friends / taken' line counts as a soft no (its warm words don't count) and reply ideas accept it. Questions and 'jk' excluded. No extra penalty (they may still chat as friends).
const FRIEND_RE=/\b(?:i (?:have|got) a (?:boyfriend|girlfriend|bf|gf|partner|husband|wife)|i'?m (?:seeing someone|taken|in a relationship|engaged|married)|(?:just |only )(?:see|think of) you as (?:a )?friends?|see you (?:just |only )?as (?:a )?friends?|(?:let'?s|we should|can we|i'?d rather) (?:just )?(?:stay|be) friends|not looking (?:for (?:a relationship|anything|anyone)|to date)|don'?t (?:see|like) you (?:like that|that way)|not into you|friend ?zone)\b/;
const isFriend=t=>{const u=String(t).toLowerCase().replace(/[’‘]/g,"'");if(/\bjk\b|kidding|joking/.test(u))return false;return u.split(/(?<=[?!.])\s+/).some(c=>!/\?\s*\S{0,3}$/.test(c)&&FRIEND_RE.test(c))};
const GAP=2;
function turns(msgs,ts){const out=[];for(let i=0;i<msgs.length;i++){const m=msgs[i],t=ts[i],L=out[out.length-1],known=m.min!=null;
 const join=L&&L.who===m.who&&(m.day&&L.day?m.day===L.day&&(!known||L.m1==null||m.min-L.m1<=GAP):!(known&&t===null)&&(t===null||L.t1===null||t-L.t1<=GAP));
 if(join){L.text+=' '+m.text;L.n++;if(known)L.m1=m.min;if(t!==null){if(L.t0===null)L.t0=t;L.t1=t}}
 else out.push({who:m.who,text:String(m.text),t0:t,t1:t,n:1,day:m.day,m1:known?m.min:null})}return out}
// 12/23 22h viewpoint 1: questions typed without '?' ('what did you eat', 'where r u', 'and you') weren't counted → a sentence that starts like a question and is about you counts
// 12/24 01h viewpoint 1: questions that drop 'are' ('u up', 'you free tmrw', 'u ok') weren't counted without a '?'
const ASKDROP=/^\s*(you|u|ya)\s+(up|free|ok|okay|good|alright|home|there|around|awake|busy|coming)\b/i;
const ASKQ=/^(what|where|when|who|why|how|did|do|does|are|r|is|was|were|have|can|will|would|wanna|want to)\b(?!.*\b(a day|cool|crazy|nice)\b).*\b(you|u|your|ur|ya)\b/i;
// 12/24 09h (perspective 1): placeholders such as '(photo)' were scored as words — 'photo' is in POS, so every photo the other person sent added
// a positive-word hit (+14 on an 8-message chat). Like the Korean score (12/21), a whole-message placeholder is a wordless reaction.
const PH=/^\((photo|media|emoji|deleted|call|location|link|email|number|video|sticker|gif|voice message|file)\)$/i,ph=t=>PH.test(String(t).trim())?'··':String(t);
function interest(msgs){msgs=msgs.map(m=>({...m,text:canon(ph(m.text))}));const ts=normTimes(msgs),T=turns(msgs,ts),them=T.filter(m=>m.who==='them'),me=T.filter(m=>m.who==='me');
 if(!them.length)return {score:5,parts:{'No replies':-45}};
 const p={};const ratio=them.length/Math.max(1,me.length);p['Reply ratio']=clamp(-15,12,(ratio-0.8)*20);
 const lt=mean(them.map(m=>wlen(m.text))),lm=me.length?mean(me.map(m=>wlen(m.text))):lt;
 p['Reply length']=clamp(-12,10,(lt/Math.max(1,lm)-0.7)*14);
 const stops=them.filter(m=>isStop(m.text)).length;
 const q=them.filter(m=>!isStop(m.text)).filter(m=>m.text.includes('?')||/\b(how was|what about|tell me|wbu|hbu|wyd|and you|how about you)\b/.test(m.text)||ASKQ.test(m.text.trim())||ASKDROP.test(m.text)).length/them.length;p['Questions to you']=Math.min(12,q*30);
 // 12/23 22h viewpoint 1: 'lolol'·'ahaha'·'rofl'·😆·💀 (dying laughing) and ㅋㅋ/ㅎㅎ (KakaoTalk files in English settings are scored here too) counted as laughter
 // 01h: stretched 'lmaooo' wasn't counted as laughter while 'lmao' was
 const lol=them.reduce((s,m)=>s+(isStop(m.text)?[]:m.text.match(/\ba?(ha){2,}h?\b|\bhe(he)+\b|\blo[lo]*l\b|\blma+o+\b|\brofl\b|😂|🤣|😆|😹|💀|ㅋ{2,}|ㅎ{2,}/g)||[]).length,0)/them.length;p['Laughter']=Math.min(8,lol*10);
 const pos=them.filter(m=>!isStop(m.text)&&!isFriend(m.text)&&!softNo(m.text)&&POS.some(w=>hitCue(m.text,w))).length/them.length;
 const neg=them.filter(m=>isStop(m.text)||isFriend(m.text)||(!isShortEn(m.text)&&ALT.test(String(m.text))?false:NEG.some(w=>askFree(m.text).includes(w))||isShortEn(m.text)||REJ.has(words(m.text).join(' '))||isDecline(m.text)||softNo(m.text))).length/them.length;
 p['Warm words']=Math.min(14,pos*24);p['Short / putting off']=-Math.min(20,neg*30)-(stops?45:0);
 const lags=[];for(let i=1;i<T.length;i++)if(T[i].who==='them'&&T[i-1].who==='me'&&T[i].t0!==null&&T[i-1].t1!==null&&T[i].t0-T[i-1].t1<=MAXLAG)lags.push(Math.max(0,T[i].t0-T[i-1].t1));
 if(lags.length){const md=median(lags);p['Reply speed']=md<=5?10:md<=20?4:md<=60?-4:-12}
 p['Texts first']=msgs[0].who==='them'?6:0;
 const raw=Object.values(p).reduce((a,b)=>a+b,0),s=50+48*Math.tanh(raw/45);
 const parts={};for(const k in p)parts[k]=r1(p[k]);
 return {score:Math.trunc(Math.round(clamp(1,99,s))),parts}}
// 12/23 관점④: signal notes use the words actually found (cue words from the list and counts only — never chat text). Not used for the score.
// 12/24 viewpoint 4: reply-speed note uses the measured median gap (same rule as the score, gaps over 6 h left out) — a number only.
function lagMed(msgs){const ts=normTimes(msgs),T=turns(msgs,ts),a=[];for(let i=1;i<T.length;i++)if(T[i].who==='them'&&T[i-1].who==='me'&&T[i].t0!==null&&T[i-1].t1!==null&&T[i].t0-T[i-1].t1<=MAXLAG)a.push(Math.max(0,T[i].t0-T[i-1].t1));
 return a.length?median(a):null}
function found(msgs){const them=msgs.filter(m=>m.who==='them').map(m=>canon(ph(String(m.text))));const pos=[];
 for(const t of them)for(const w of POS)if(!isStop(t)&&!isFriend(t)&&!softNo(t)&&hitCue(t,w)){const x=w.trim();if(!pos.includes(x))pos.push(x)}
 let short=0,put=0,no=0,stop=0,friend=0;for(const t of them){if(isStop(t)){stop++;continue}if(isFriend(t)){friend++;continue}if(!isShortEn(t)&&ALT.test(t))continue;if(isShortEn(t))short++;else if(REJ.has(words(t).join(' '))||isDecline(t)||softNo(t))no++;else if(NEG.some(w=>askFree(t).includes(w)))put++}
 let lag=null;try{lag=lagMed(msgs)}catch(_){}
 const laugh=[];for(const [re,w] of [[/\ba?(ha){2,}h?\b/i,'haha'],[/\blo[lo]*l\b/i,'lol'],[/\blma+o+\b|\brofl\b/i,'lmao'],[/😂|🤣|😆|😹|💀/,'😂'],[/ㅋ{2,}|ㅎ{2,}/,'ㅋㅋ']])if(them.some(t=>re.test(t)))laugh.push(w);
 return {pos,short,put,no,stop,friend,lag,laugh}}
// 12/24 관점⑪: 나·상대를 바꿔 같은 규칙으로 센 '내 쪽 지수'(결과 한 줄). 상대 지수 계산엔 영향 없음
const mine=msgs=>(msgs.some(m=>m.who==='me')&&msgs.some(m=>m.who==='them'))?interest(msgs.map(m=>({...m,who:m.who==='me'?'them':'me'}))).score:null;
const api={interest,mine,turns,normTimes,canon,found,isStop,isFriend};
if(typeof module!=='undefined')module.exports=api;else root.MaeumScoreEN=api;
})(this);
