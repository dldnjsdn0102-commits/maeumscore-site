// WhatsApp 'Export chat' file (.txt) → message list. Read in the browser only, never sent to a server. (NB28 12/23, English edition of kakao.js)
// Formats: iPhone '[12/1/26, 8:03:12 PM] Name: text', Android '12/1/26, 8:03 PM - Name: text', 24-hour clocks, d/m/y or m/d/y, dots or dashes,
// 2- or 4-digit years, ISO '2026-12-01'. Multi-line messages are joined to the message above. System lines (encryption notice, 'joined',
// 'changed the subject') have no 'Name: ' and are dropped. Media/deleted/call lines become neutral placeholders with no score words.
(function(root){
const PHONE=/\+?\(?\d[\d\s().-]{7,}\d/g /* 12/28 21h: '(415) 555-0132' left a stray '(' → '((number)'; the opening bracket is part of the number now */, EMAIL=/[\w.+-]+@[\w-]+\.[\w.]+/g, URL=/\bhttps?:\/\/\S+/gi;
const INV=/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
// date part: a/b/c with / . or - ; or ISO yyyy-mm-dd
const D='(\\d{1,4})[./-](\\d{1,2})[./-](\\d{1,4})';
const T='(\\d{1,2})[:.](\\d{2})(?:[:.]\\d{2})?(?:[\\s\\u202f\\u00a0]*([AaPp])\\.?\\s?[Mm]\\.?)?';
const RE_IOS=new RegExp('^\\['+D+',?\\s+'+T+'\\]\\s*(.*)$');
const RE_AND=new RegExp('^'+D+',?\\s+'+T+'\\s+[-\\u2013]\\s+(.*)$');
const NAMEMSG=/^([^:]{1,60}?):\s?([\s\S]*)$/;
const PLACE=[[/^<?(media omitted|image omitted|video omitted|gif omitted|sticker omitted|audio omitted|document omitted|contact card omitted|photo omitted)>?$/i,'(media)'],
  [/^.*\.(jpe?g|png|webp|heic|mp4|mov|opus|ogg|m4a|pdf|vcf|webp) \(file attached\)$/i,'(media)'],[/^<attached: [^>]+>$/i,'(media)'],
  [/^(this message was deleted|you deleted this message)\.?$/i,'(deleted)'],[/^(missed )?(voice|video) call(, ?\d+ ?(sec|min|hr)\w*)?$/i,'(call)'],
  [/^(location: \(link\)|live location shared\.?|live location ended\.?)$/i,'(location)'], // 12/23 22h: Android 'location: https://maps…' was kept as text 'location: (link)'
  [/^(null|<this message was edited>|waiting for this message\b.*)$/i,'']];
const SYS=/(end-to-end encrypted|created group|added you|changed the subject|changed this group|changed the group|left$|joined using|security code changed|changed their phone number|is a contact|disappearing messages|pinned a message|You're now an admin)/i;
const pad=n=>String(n).padStart(2,'0');
function clean(t){t=String(t||'').replace(/\s*<This message was edited>\s*$/i,'').replace(URL,'(link)').replace(EMAIL,'(email)').replace(PHONE,x=>x.replace(/\D/g,'').length>=9?'(number)':x).replace(/\s+/g,' ').trim();
  for(const [re,p] of PLACE)if(re.test(t))return p;return t}
function head(line){let m=line.match(RE_IOS)||line.match(RE_AND);if(!m)return null;return {a:+m[1],b:+m[2],c:+m[3],al:m[1].length,cl:m[3].length,h:+m[4],mi:+m[5],ap:m[6]||'',rest:m[7],dot:/^\[?\d{1,2}\.\d{1,2}\./.test(line)}}
function parse(text){
  text=String(text||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const raw=[];let last=null;
  for(const r of text.split('\n')){const line=r.replace(INV,'').trim();if(!line)continue;const h=head(line);
    if(h){const nm=h.rest.match(NAMEMSG);if(!nm||SYS.test(nm[1])){last=null;continue}
      const name=nm[1].trim();if(!name||/^(messages and calls|you created|you were added)/i.test(name)){last=null;continue}
      last={h,name,text:nm[2]};raw.push(last);continue}
    if(last)last.text+='\n'+line}
  // day order: ISO if first part has 4 digits; else d/m if any first part >12, m/d if any second part >12, else m/d (US default; d/m for dotted dates)
  let dm=raw.some(x=>x.h.dot),proved=false;for(const x of raw){if(x.h.al===4)continue;if(x.h.a>12){dm=true;proved=true;break}if(x.h.b>12){dm=false;proved=true;break}} // dotted dates (01.12.26) are day-first unless the file proves otherwise
  // 12/23 sim: a d/m file whose days are all ≤12 was read as m/d (Oct 11 → Nov 10), breaking overnight gaps and weeks. Messages are in time order,
  // so when no part >12 settles it, take the reading whose dates go backwards less often.
  if(!proved){const back=f=>{let n=0,pv=0;for(const x of raw){if(x.h.al===4)continue;const y=x.h.cl===4?x.h.c:2000+x.h.c,v=y*400+(f?x.h.b*32+x.h.a:x.h.a*32+x.h.b);if(v<pv)n++;pv=v}return n};
    const span=f=>{const v=raw.filter(x=>x.h.al!==4).map(x=>{const y=x.h.cl===4?x.h.c:2000+x.h.c,mo=f?x.h.b:x.h.a,d=f?x.h.a:x.h.b;return Date.UTC(y,mo-1,d)});return v.length?Math.max(...v)-Math.min(...v):0};
    const bm=back(false),bd=back(true);if(bm!==bd)dm=bd<bm;else{const sm=span(false),sd=span(true);if(sm!==sd)dm=sd<sm}} // still tied: the reading with the shorter date range (08/10→10/10 is 2 days, not 2 months)
  const msgs=[];for(const x of raw){const h=x.h;let y,mo,d;
    if(h.al===4){y=h.a;mo=h.b;d=h.c}else{y=h.cl===4?h.c:2000+h.c;if(dm){d=h.a;mo=h.b}else{mo=h.a;d=h.b}}
    let hr=h.h%24;if(h.ap){hr=h.h%12;if(/p/i.test(h.ap))hr+=12}
    const text=clean(x.text);if(!text)continue;
    msgs.push({name:x.name,text,min:hr*60+h.mi,day:String(y)+pad(mo)+pad(d)})}
  const cnt={};for(const x of msgs)cnt[x.name]=(cnt[x.name]||0)+1;
  const speakers=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([name,n])=>({name,n}));
  return {msgs,speakers}}
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// names typed inside messages ('hey Sam', '@Sam Lee') are hidden too — every name in the file, and first names of 3+ letters
function nameRes(names){const out=[];for(const n0 of names){const n=String(n0||'').replace(/^~\s*/,'').trim();if([...n].length<2||/^\+?[\d\s()-]+$/.test(n))continue;
  out.push(new RegExp('(^|[^\\p{L}])'+esc(n)+'(?![\\p{L}])','giu'));const f=n.split(/\s+/)[0];if([...f].length>=3&&f!==n)out.push(new RegExp('(^|[^\\p{L}])'+esc(f)+'(?![\\p{L}])','giu'));
  // 12/24 viewpoint 8: saved names with emoji/notes ('❤️Mike❤️', 'Sarah 🌸 Lee', 'Jessica (work)') left 'mike'/'lee' in the read chat → strip notes/emoji, hide the first word and capitalized words (3+ letters)
  const w=n.replace(/\(.*?\)|\[.*?\]/g,' ').replace(/[^\p{L}\s'-]/gu,' ').split(/\s+/).filter(Boolean);w.forEach((x,i)=>{if([...x].length>=3&&x!==n&&x!==f&&(i===0||/^\p{Lu}/u.test(x)))out.push(new RegExp('(^|[^\\p{L}])'+esc(x)+'(?![\\p{L}])','giu'))})}return out}
// 12/28 board 1202: a saved name that is also an everyday word ('Will', 'Hope', 'May', 'Grace', 'Mark', 'Me') was hidden everywhere, so 'I will be there' → 'I … be there' and the score/replies lost the word.
// For those names only, hide a word that reads as the name: Capitalized mid-sentence, said to them ('thanks will', 'Hope,' 'Will!'), alone, or before 'is/was/said/'s'. Lowercase 'i will'/'hope you're ok' and sentence-start 'Will you…?' stay. Other names: unchanged.
const AMB=new Set(('will may hope grace mark me bill rose june april august faith joy summer autumn winter dawn eve iris lily ruby amber pearl jade angel sky rich frank chase sunny honey baby art ray pat sue rob dean drew gene guy hunter king miles page penny river rock sage star storm violet wade woody holly ivy heather daisy poppy cherry ginger candy crystal destiny harmony honor journey justice liberty melody mercy patience precious serenity trinity unity max jack nick don bob buddy babe love dear cookie bear boo mom dad mum bro sis wife hubby hun cutie sweetie sugar peach bean bunny kitty prince princess queen major sterling cash price young brown white black green gray grey hill wood field stone bell').split(' '));
const ADDR=/(?:^|[^\p{L}])(?:hi|hey|heyy+|hello|hiya|yo|thanks|thank you|thx|ty|bye|night|morning|evening|love you|miss you|sorry|dear|congrats|happy birthday)[\s,!]*$/iu;
function ambOk(m,pre,word,post,whole,off){const lw=word.toLowerCase();if(!AMB.has(lw))return true;
  if(lw==='me')return false; // a contact saved as 'Me' — the word 'me' is far likelier than the name
  if(!whole.replace(/[^\p{L}]+/gu,' ').trim().toLowerCase().split(' ').some(x=>x!==lw))return true; // the message is just the name
  if(ADDR.test(whole.slice(0,off+pre.length)))return true;
  const before=whole.slice(0,off+pre.length).replace(/[\s"'“‘(]+$/,''),start=!before||/[.!?\n…,]$/.test(before);
  if((word!==lw||start)&&/^\s*(?:[,!?:]|$|'s\b|’s\b|\s+(?:is|was|said|says|told|texted|called)\b)/i.test(post))return true;
  if(word===lw)return false;
  const caps=word===word.toUpperCase()&&word.length>1;if(caps&&/[A-Z]{2,}[^a-z]*[A-Z]{2,}/.test(whole.replace(new RegExp(esc(word),'g'),'')))return false; // ALL-CAPS message
  if(!before||/[.!?\n…]$/.test(before))return false; // sentence start: 'Will you…', 'Hope you…'
  return true}
function hideNames(t,res){t=String(t||'');for(const re of res){t=t.replace(re,(m,pre,...a)=>{const off=a[a.length-2],whole=a[a.length-1],word=m.slice(pre.length);return ambOk(m,pre,word,whole.slice(off+m.length),whole,off)?pre+'…':m})}return t.replace(/@\S+/g,'@…')}
function pick(parsed,me,them,max){max=max||60;const all=parsed.msgs.filter(x=>x.name===me||x.name===them);
  const res=nameRes([me,them,...(parsed.speakers||[]).map(x=>x.name)]);
  return all.slice(-max).map(x=>({who:x.name===me?'me':'them',text:hideNames(x.text,res),min:x.min,day:x.day}))}
function decode(buf){return new TextDecoder('utf-8').decode(buf)}
// iPhone WhatsApp exports a .zip with _chat.txt inside. Read the .txt entry in the browser (stored or deflate via DecompressionStream). No upload.
async function unzipText(buf){const u=new Uint8Array(buf),v=new DataView(buf);if(u.length<22||v.getUint32(0,true)!==0x04034b50)return null;
  let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)return null;
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true),best=null;
  for(let k=0;k<n&&p+46<=u.length;k++){if(v.getUint32(p,true)!==0x02014b50)break;const meth=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),fl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=new TextDecoder().decode(u.subarray(p+46,p+46+fl));if(/\.txt$/i.test(name)&&!/__MACOSX/.test(name)&&(!best||/_chat\.txt$/i.test(name)))best={meth,csz,off};p+=46+fl+xl+cl}
  if(!best)return null;const lo=best.off,fl2=v.getUint16(lo+26,true),xl2=v.getUint16(lo+28,true),data=u.subarray(lo+30+fl2+xl2,lo+30+fl2+xl2+best.csz);
  if(best.meth===0)return decode(data.slice().buffer);if(best.meth!==8||typeof DecompressionStream==='undefined')return null;
  const out=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();return decode(out)}
const api={parse,pick,decode,unzipText,hideNames,nameRes};
if(typeof module!=='undefined')module.exports=api;else root.MaeumChatEN=api;
})(typeof window!=='undefined'?window:globalThis);
