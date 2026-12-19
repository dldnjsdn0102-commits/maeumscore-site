// Next-reply ideas x3 — English edition. Rules only (no AI cost). Same principles as replies.js:
// no pressure, no testing/monitoring/rushing the other person, <=60 chars, same chat -> same result.
(function(root){
const TOPIC=[['coffee','cafe'],['cafe','cafe'],['movie','movie'],['film','movie'],['restaurant','food'],['ramen','food'],['dinner','food'],['lunch','food'],['pic','photo'],['photo','photo'],['weekend','weekend'],['weather','weather'],['cold','weather'],['work','work'],['busy','work'],['project','work'],['hike','outdoors'],['hiking','outdoors']];
const P={
 answer:{_:['Pretty good actually! How about you?','Busy day but I\'m finally relaxing now. You?','Not bad at all :) What about yours?']},
 topic:{cafe:['That cafe looks cozy, any drink you\'d recommend?'],movie:['Seen anything good lately? I need a recommendation!'],food:['Now I\'m hungry lol, what\'s your go-to order?'],
  photo:['Great shot! Where was that?'],weekend:['Any plans for the weekend?'],weather:['It\'s so cold lately, stay warm!'],work:['Sounds like a lot on your plate, don\'t overdo it!'],outdoors:['Love that, do you have a favorite trail?']},
 ask:['What have you been into lately?','What do you usually do on your days off?','What\'s the best thing that happened this week?'],
 light:['Reply whenever, no rush :)','Let\'s catch up when things calm down!','Hope you get some rest tonight'],
 plan:['We should go together sometime next week!','Want to pick a day that works for you?','My treat next time, I know a good spot'],
 warm:['Talking with you always makes time fly lol','That was fun, thanks for the chat :)']};
const BAN=/why (didn't|aren't|haven't) you|left me on read|who (were|are) you with|where are you\??$|ignor|disappoint|answer me|hurry/i;
function h(s){let x=2166136261;for(const c of s)x=Math.imul(x^c.codePointAt(0),16777619);return x>>>0}
function suggest(msgs,res){const them=msgs.filter(m=>m.who==='them');const s=res.score,p=res.parts||{};
 const key=msgs.map(m=>m.who[0]+m.text).join('|'),hv=h(key),pick=(a,k=0)=>a[(hv+k)%a.length];const out=[],add=t=>{if(t&&!out.includes(t)&&!BAN.test(t)&&t.length<=60)out.push(t)};
 const last=msgs[msgs.length-1];
 if(last&&last.who==='them'&&/\?|how was|wbu|hbu|what about you/i.test(last.text))add(pick(P.answer._));
 const tp=[];for(const m of [...them].reverse()){const lt=m.text.toLowerCase();for(const [w,t] of TOPIC)if(new RegExp('\\b'+w).test(lt)&&!tp.includes(t))tp.push(t)}
 if(tp.length)add(pick(P.topic[tp[0]]));
 if(s>=70)add(pick(P.plan,1));
 if(s>=40&&(p['Questions to you']||0)<4)add(pick(P.ask,2));
 if((p['Short / putting off']||0)<=-8||s<40)add(pick(P.light,3));
 if(s>=55)add(pick(P.warm,4));
 for(let k=0;out.length<3;k++)add(pick(s>=55?P.ask:P.light,k+5));
 return out.slice(0,3)}
const api={suggest,BAN,P};if(typeof module!=='undefined')module.exports=api;else root.MaeumRepliesEN=api;
})(this);
