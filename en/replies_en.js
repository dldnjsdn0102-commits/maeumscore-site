// Next-reply ideas x3 — English edition. Rules only (no AI cost). Same principles as replies.js:
// no pressure, no testing/monitoring/rushing the other person, <=60 chars, same chat -> same result.
(function(root){
// 12/23 관점④: 한국어판과 같게 — not/don't/never·hate 붙은 말은 주제로 안 씀(추위 제외), work는 묻는 말·쉬었다는 말이면 안 씀, weather와 cold 나눔
const NEGT=/\b(not|don'?t|doesn'?t|didn'?t|never|no longer|hate|isn'?t|aren'?t|not really)\b|n't\b/;
function topicOk(t,m){if(t==='cold')return true;if(NEGT.test(m))return false;if(t==='work'&&(/\?\s*$/.test(m)||/day off|off today|vacation|holiday/.test(m)))return false;return true}
const TOPIC=[['coffee','cafe'],['cafe','cafe'],['movie','movie'],['film','movie'],['restaurant','food'],['ramen','food'],['dinner','food'],['lunch','food'],['pic','photo'],['photo','photo'],['weekend','weekend'],['weather','weather'],['cold','cold'],['freezing','cold'],['work','work'],['busy','work'],['project','work'],['hike','outdoors'],['hiking','outdoors']];
const P={
 answer:{_:['Pretty good actually! How about you?','Busy day but I\'m finally relaxing now. You?','Not bad at all :) What about yours?']},
 topic:{cafe:['That cafe looks cozy, any drink you\'d recommend?'],movie:['Seen anything good lately? I need a recommendation!'],food:['Now I\'m hungry lol, what\'s your go-to order?'],
  photo:['Great shot! Where was that?'],weekend:['Any plans for the weekend?'],cold:['It\'s so cold lately, stay warm!'],weather:['Weather really changes my mood haha, how was your day?'],work:['Sounds like a lot on your plate, don\'t overdo it!'],outdoors:['Love that, do you have a favorite trail?']},
 ask:['What have you been into lately?','What do you usually do on your days off?','What\'s the best thing that happened this week?'],
 light:['Reply whenever, no rush :)','Let\'s catch up when things calm down!','Hope you get some rest tonight'],
 plan:['We should go together sometime next week!','Want to pick a day that works for you?','My treat next time, I know a good spot'],
 warm:['Talking with you always makes time fly lol','That was fun, thanks for the chat :)']};
// 'are you busy?' asked to me is not 'they are busy'
const askFree=t=>String(t).replace(/\b(?:are\s+)?(?:you|u)\s+busy\b/gi,' ');
const BAN=/why (didn't|aren't|haven't) you|left me on read|who (were|are) you with|where are you\??$|ignor|disappoint|answer me|hurry/i;
function h(s){let x=2166136261;for(const c of s)x=Math.imul(x^c.codePointAt(0),16777619);return x>>>0}
function suggest(msgs,res){const them=msgs.filter(m=>m.who==='them');const s=res.score,p=res.parts||{};
 const key=msgs.map(m=>m.who[0]+m.text).join('|'),hv=h(key),pick=(a,k=0)=>a[(hv+k)%a.length];const out=[],add=t=>{if(t&&!out.includes(t)&&!BAN.test(t)&&t.length<=60)out.push(t)};
 const last=msgs[msgs.length-1];
 if(last&&last.who==='them'&&/\?|how was|wbu|hbu|what about you/i.test(last.text))add(pick(P.answer._));
 const tp=[];for(const m of [...them].reverse()){const lt=m.text.toLowerCase();for(const [w,t] of TOPIC)if(new RegExp('\\b'+w).test(lt)&&!tp.includes(t)&&topicOk(t,lt))tp.push(t)}
 if(tp.length)add(pick(P.topic[tp[0]]));
 if(s>=70)add(pick(P.plan,1));
 if(s>=40&&(p['Questions to you']||0)<4)add(pick(P.ask,2));
 // 12/23 관점④: 'Let's catch up when things calm down' assumes they're busy — only offer it when their messages say so (busy/tired/later/work).
 const busy=them.some(m=>/\b(busy|tired|exhausted|sleepy|later|work|working|late|bed|sleep)\b/i.test(askFree(m.text))),LIGHT=busy?P.light:[P.light[0],P.light[2]];
 if((p['Short / putting off']||0)<=-8||s<40)add(pick(LIGHT,3));
 if(s>=55)add(pick(P.warm,4));
 for(let k=0;out.length<3;k++)add(pick(s>=55||!busy&&k%2?P.ask:LIGHT,k+5));
 return out.slice(0,3)}
const api={suggest,BAN,P};if(typeof module!=='undefined')module.exports=api;else root.MaeumRepliesEN=api;
})(this);
