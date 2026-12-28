// 카카오톡 '대화 내용 내보내기' 파일(.txt/.csv) → 메시지 목록. 브라우저 안에서만 읽고 서버로 보내지 않는다.
// 지원: 안드로이드·아이폰 txt, PC(윈도) txt, 맥 csv. 줄바꿈된 긴 메시지는 앞 메시지에 붙인다.
(function(root){
// 12/28 21시 관점⑧: 방침은 '전화번호·메일은 가림'인데 +82 10 …·82-10-… 국제 표기, 02-123-4567 같은 집 전화, 주민등록번호·계좌번호(하이픈으로 묶인 숫자 9자리 이상)가 글 그대로 남던 것 → 함께 가림. 날짜(2026-12-25, 8자리)·금액(원)·시각은 그대로.
const PHONE=/(?:(?:\+\s?82|\b82(?=[-\s.]))[-\s.]?\(?0?\)?\s?|0)1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, EMAIL=/[\w.+-]+@[\w-]+\.[\w.]+/g;
const LONGNUM=/(?<![\d,.])\d{2,6}(?:-\d{1,7}){1,4}(?![\d,.]|\s?원|\s?만)/g, longNum=(t,rep)=>t.replace(LONGNUM,x=>x.replace(/\D/g,'').length>=9?rep:x);
const RE_MOBILE=/^(\d{4})[년.]\s*(\d{1,2})[월.]\s*(\d{1,2})[일.]?\s*(?:[가-힣]+요일\s*)?(오전|오후)?\s*(\d{1,2}):(\d{2})(?:\s*(AM|PM))?,\s*(.+?)\s:\s?(.*)$/;
const RE_PC=/^\[(.+?)\]\s*\[(오전|오후)\s*(\d{1,2}):(\d{2})\]\s?(.*)$/;
// 12/21 관점③: 영어 설정 내보내기 — 안드로이드 'June 28, 2020, 1:01 AM, 이름 : 메시지'(공개 파서 kakaotalk-msg-preprocessor 형식 '%B %d, %Y, %I:%M %p'),
// PC '[이름] [1:01 AM] 메시지' + '--------------- Sunday, June 28, 2020 ---------------'
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const RE_EN=/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),\s*(\d{4}),?\s*(?:at\s+)?(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\s*,\s*(.+?)\s:\s?(.*)$/; // 24시간제(AM/PM 없음)도 읽음(12/23)
const RE_ENDMY=/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4}),?\s*(?:at\s+)?(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\s*,\s*(.+?)\s:\s?(.*)$/; // 12/28 관점③: 영어 설정 + 일-월-연 지역(영국·호주 등) '1 Dec 2026 at 15:04, 이름 : 말' — 달 이름이 있어 헷갈리지 않음. 숫자만 있는 '12/1/26'은 달·일 순서를 알 수 없어 읽지 않음
const RE_PCDATEDMY=/^-{3,}\s*(?:[A-Za-z]+,\s*)?(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/; // PC 영어 일-월-연 날짜 줄(12/28)
const RE_PCEN=/^\[(.+?)\]\s*\[(\d{1,2}):(\d{2})\s*([AaPp][Mm])?\]\s?(.*)$/; // PC 24시간제 '[이름] [20:01]'(한·영)도 읽음(12/23)
const RE_PCDATEEN=/^-{3,}\s*(?:[A-Za-z]+,\s*)?([A-Za-z]{3,9})\.?\s+(\d{1,2}),\s*(\d{4})/;
const mon=w=>MON[String(w).slice(0,3).toLowerCase()]||0;
const RE_PCDATE=/^-{3,}\s*(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/;
const RE_CSV=/^(\d{4})-(\d{2})-(\d{2})\s(\d{2}):(\d{2})(?::\d{2})?,/;
const SKIP=/(님이 들어왔습니다|님이 나갔습니다|님을 초대했습니다|채팅방 관리자가|저장한 날짜|님과 카카오톡 대화|대화 내용 내보내기|joined this chatroom|left this chatroom|invited .+ to the chatroom|Date Saved\s*:|Talk_.*\.txt)/;
// 12/23 관점③(17시): 단체방·송금·선물 같은 '시각만 있고 말한 사람 : 없는' 시스템 줄('2026년 12월 1일 오후 8:03, 김지수님이 메시지를 가렸습니다.'·
// 'Dec 1, 2026, 8:08 PM, Kim joined')이 앞 메시지 글 뒤에 붙어 답장이 길어지고(답장 길이 점수) 읽은 대화에 날짜·시스템 문장이 섞이던 것 →
// 날짜·시각으로 시작하는데 메시지 모양이 아닌 줄은 버린다(앞 메시지에 안 붙임). PC판 시스템 문장도 몇 가지 더 거른다.
const STAMP=/^(\d{4}[년.]\s*\d{1,2}[월.]\s*\d{1,2}[일.]?\s*(?:[가-힣]+요일\s*)?(?:오전|오후)?\s*\d{1,2}:\d{2}|[A-Za-z]{3,9}\.?\s+\d{1,2},\s*\d{4},?\s*(?:at\s+)?\d{1,2}:\d{2}|\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+\d{4},?\s*(?:at\s+)?\d{1,2}:\d{2}|\d{4}-\d{2}-\d{2}\s\d{2}:\d{2})(?::\d{2})?(?:\s*[AaPp][Mm])?\s*,/;
// 12/24 06시 관점③: 위 시스템 줄은 늘 '시각,'으로 이어진다. 쉼표 없이 시각 뒤에 바로 글이 오는 줄('2026. 12. 25. 오후 7:00 강남역')은 손님이 여러 줄 메시지에 적은 일정이라
// 버리면 그 줄과 뒤 줄('브런치'·'어때?')까지 사라졌다 → 쉼표가 바로 따라올 때만 시스템 줄로 본다(앞 메시지에 이어 붙임).
const SKIP2=/님이 (메시지를 가렸습니다|송금했습니다|선물을 보냈습니다|.+님을 내보냈습니다|방장이 되었습니다)|님을 내보냈습니다|채팅방 (이름|사진|배경)을 (바꿨|변경)|^메시지가 가려졌습니다/;
const PLACE={'사진':'(사진)','동영상':'(동영상)','이모티콘':'(이모티콘)','삭제된 메시지입니다.':'(삭제된 메시지)','음성메시지':'(음성메시지)','Photo':'(사진)','Photos':'(사진)','Video':'(동영상)','Emoticon':'(이모티콘)','Voice Note':'(음성메시지)','This message has been deleted.':'(삭제된 메시지)','Deleted message':'(삭제된 메시지)'};
// 12/23 관점③: 폰을 24시간제로 쓰면 내보낸 파일에 오전/오후 없이 '20:01'로 적히는데 12로 나눠 8:01로 바뀌었다(저녁 대화가 아침으로, 답장 간격이 뒤집힘) → 오전/오후·AM/PM이 있을 때만 12시간제로 계산
function to24(ap,h,m,en){h=parseInt(h,10);const pm=ap==='오후'||String(en||'').toUpperCase()==='PM';if(ap||en){h%=12;if(pm)h+=12}return h*60+parseInt(m,10)}
function csvSplit(line){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];
  if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
  else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}out.push(cur);return {fields:out,open:q}}
// 12/23 관점③: 여러 장 보낸 사진('사진 3장')·통화 기록('페이스톡 12:34'=통화, '보이스톡 해요'·취소·부재중=통화 시도)·파일('파일: 이름.pdf')이 글로 세지던 것 → 자리 표시
const PLACE_RE=[[/^사진 \d+장$/,'(사진)'],[/^동영상 \d+개$/,'(동영상)'],[/^(보이스톡|페이스톡) ?\d{1,2}:\d{2}(:\d{2})?$/,'(통화)'],[/^(보이스톡|페이스톡)( 해요| 취소| 부재중| 통화 ?취소)?$/,'(통화 시도)'],[/^(Voice Call|Face Talk|Video Call) \d{1,2}:\d{2}(:\d{2})?$/i,'(통화)'],[/^(Voice Call|Face Talk|Video Call)( Canceled| Missed)?$/i,'(통화 시도)'],[/^파일: ?.+\.\w{2,5}$/,'(파일)'],[/^\d+ (Photos|Videos)$/i,'(사진)'],[/^\((Emoticon|Sticker)s?\)$/i,'(이모티콘)'],[/^(Emoticons?|Stickers?)$/i,'(이모티콘)'],
  [/^연락처: ?.+$/,'(연락처)'],[/^지도: ?.+$/,'(지도)'],[/^샵검색: ?.+$/,'(샵검색)'],[/^라이브톡 ?\d{1,2}:\d{2}(:\d{2})?$/,'(통화)'],[/^라이브톡( 해요| 취소| 부재중)?$/,'(통화 시도)']];
// 12/23 21시 관점③·⑧: 공유한 연락처('연락처: 김철수' — 남의 이름)·지도('지도: 주소')·샵검색이 글 그대로 읽혀 이름·주소가 '읽은 내용'에 나오고 긴 말로 세지던 것 → 자리 표시(점수에선 낱말 없는 반응). 라이브톡도 통화와 같게
// 12/23 22시 관점③·⑧: 주소(링크)가 글 그대로 남아 '읽은 내용'에 나오고 긴 말로 세지던 것 → '(링크)'(영어판 '(link)'와 같음), 송금 금액 줄은 '(송금)'.
const URLK=/\b(?:https?:\/\/|www\.)[^\s]+/gi;
// 12/24 11시 관점③·⑧: '정산 요청 25,000원'·'10,000원 송금 받기 완료'·영어 설정 'Sent ₩10,000'처럼 말풍선 전체가 송금·정산 알림인데 금액이 '읽은 대화'에 남고 긴 말로 세지던 것 → '(송금)'.
// 말풍선 전체가 그 모양일 때만('송금했어 확인해봐'·'정산 요청할게 25,000원이야'는 그대로). '샵검색 : 강남 맛집'처럼 쌍점 앞 띄어쓰기, 영어 '2 photos'·'(Emoticon)'도 자리 표시.
const PAY=/^(?:(?:카카오페이|토스) ?)?(?:송금|정산|송금봉투|이체)(?: ?(?:요청|받기|완료|도착|취소|했습니다|되었습니다))*:? ?₩? ?[\d,]+ ?원?(?: ?(?:요청|받기|완료|도착|취소|했습니다|되었습니다))*\.?$|^₩? ?[\d,]+ ?원? ?(?:송금|정산|이체)(?: ?(?:요청|받기|완료|도착|취소|했습니다|되었습니다))*\.?$|^(?:Sent|Received|Transferred|Money (?:sent|received)|Payment (?:sent|received|request(?:ed)?)|Request(?:ed)? money)[: ]+(?:₩|KRW ?)?[\d,]+(?: ?won)?\.?$/i;
function clean(t){t=(t||'').replace(URLK,'(링크)').replace(/^(카카오페이 )?송금 ?[\d,]+원.*$/,'(송금)').replace(EMAIL,'(메일)').replace(PHONE,'(번호)').replace(LONGNUM,x=>x.replace(/\D/g,'').length>=9?'(번호)':x).replace(/\s+/g,' ').trim();if(PLACE[t])return PLACE[t];if(PAY.test(t))return '(송금)';t=t.replace(/^(연락처|지도|샵검색|파일)\s+:/,'$1:');for(const [re,p] of PLACE_RE)if(re.test(t))return p;return t}
function parse(text){
  text=String(text||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const lines=text.split('\n'),msgs=[];let day='',last=null,csvBuf=null;
  for(let raw of lines){
    if(csvBuf!==null){csvBuf+='\n'+raw;const s=csvSplit(csvBuf);if(s.open)continue;raw=csvBuf;csvBuf=null}
    const line=raw.trim();if(!line){continue}
    let m;
    if((m=line.match(RE_CSV))){const s=csvSplit(raw);if(s.open){csvBuf=raw;continue}const f=s.fields;if(f.length>=3){
        last={name:f[1].trim(),text:f.slice(2).join(','),min:parseInt(m[4],10)*60+parseInt(m[5],10),day:m[1]+m[2]+m[3]};msgs.push(last)}continue}
    if((m=line.match(RE_MOBILE))){if(SKIP.test(m[9]||''))continue;
      last={name:m[8].trim(),text:m[9],min:to24(m[4],m[5],m[6],m[7]),day:m[1]+String(m[2]).padStart(2,'0')+String(m[3]).padStart(2,'0')};msgs.push(last);continue}
    if((m=line.match(RE_EN))&&mon(m[1])){if(SKIP.test(m[8]||''))continue;
      last={name:m[7].trim(),text:m[8],min:to24('',m[4],m[5],m[6]),day:m[3]+String(mon(m[1])).padStart(2,'0')+String(m[2]).padStart(2,'0')};msgs.push(last);continue}
    if((m=line.match(RE_ENDMY))&&mon(m[2])){if(SKIP.test(m[8]||''))continue;
      last={name:m[7].trim(),text:m[8],min:to24('',m[4],m[5],m[6]),day:m[3]+String(mon(m[2])).padStart(2,'0')+String(m[1]).padStart(2,'0')};msgs.push(last);continue}
    if((m=line.match(RE_PCDATEEN))&&mon(m[1])){day=m[3]+String(mon(m[1])).padStart(2,'0')+m[2].padStart(2,'0');last=null;continue}
    if((m=line.match(RE_PCDATEDMY))&&mon(m[2])){day=m[3]+String(mon(m[2])).padStart(2,'0')+m[1].padStart(2,'0');last=null;continue}
    if((m=line.match(RE_PCEN))){last={name:m[1].trim(),text:m[5],min:to24('',m[2],m[3],m[4]),day};msgs.push(last);continue}
    if(/^(?:[A-Za-z]+,\s*)?(?:[A-Za-z]{3,9}\.?\s+\d{1,2},|\d{1,2}\s+[A-Za-z]{3,9}\.?,?)\s*\d{4}$/.test(line))continue; // 12/24 관점③: 날짜만 있는 줄은 건너뛰되 앞 메시지를 끊지 않음 — 진짜 날짜 머리줄 다음엔 늘 새 메시지 줄이 오고, 여러 줄 메시지 속 'December 25, 2026' 줄 뒤의 글이 사라지던 것을 막음
    if((m=line.match(RE_PCDATE))){day=m[1]+m[2].padStart(2,'0')+m[3].padStart(2,'0');last=null;continue}
    if((m=line.match(RE_PC))){last={name:m[1].trim(),text:m[5],min:to24(m[2],m[3],m[4]),day};msgs.push(last);continue}
    if(/^\d{4}년\s*\d{1,2}월\s*\d{1,2}일\s*[가-힣]*요일$/.test(line)||/^\d{4}\.\s*\d{1,2}\.\s*\d{1,2}\.?\s*(?:\(?[가-힣]{1,3}(?:요일)?\)?)?$/.test(line))continue // 12/24 관점③: 날짜 머리줄은 줄 전체가 날짜일 때만 — 여러 줄 메시지 속 '2026. 12. 25. 크리스마스!' 줄에서 나머지 글이 끊기던 것
    if(SKIP.test(line)||SKIP2.test(line)||STAMP.test(line)){last=null;continue}
    if(last)last.text+=' '+line}
  for(const x of msgs)x.text=clean(x.text);
  const cnt={};for(const x of msgs)if(x.name)cnt[x.name]=(cnt[x.name]||0)+1;
  const speakers=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([name,n])=>({name,n}));
  return {msgs:msgs.filter(x=>x.name&&x.text),speakers}}
// 대화 속 이름 가림(관점③ 12/23): 내보내기 파일은 말한 사람 이름을 알려 준다. 그런데 메시지 글 안의 '지수야'·'@김지수'·'원우 씨'처럼
// 부른 이름은 그대로 남아 '읽은 대화'·관계 리포트 예시에 실제 이름이 나왔다 → 파일에 나온 모든 사람 이름(3글자 한글 이름은 성을 뺀 2글자도,
// 뒤에 야·아·씨·님·이·가 같은 말이 붙거나 낱말 끝일 때만)을 '○○'로 바꾼다. 길이가 비슷해 점수에는 거의 영향이 없다.
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function nameRes(names){const out=[];for(const n0 of names){const n=String(n0||'').trim();if([...n].length<2)continue;
    if(/^[A-Za-z][A-Za-z .'-]*$/.test(n)){out.push(new RegExp('(^|[^A-Za-z])'+esc(n)+'(?![A-Za-z])','gi'));const f=n.split(/\s+/)[0];if(f.length>=3&&f!==n)out.push(new RegExp('(^|[^A-Za-z])'+esc(f)+'(?![A-Za-z])','gi'));continue}
    out.push(new RegExp('()'+esc(n),'g'));
    if(/^[가-힣]{3}$/.test(n))out.push(new RegExp('()'+esc(n.slice(1))+PJ,'g'));
    // 12/24 관점⑧: 저장 이름에 꾸밈·메모가 붙으면('지수🌸'·'김지수💕'·'지수(회사)'·'♡지수♡'·'이원우 대리'·'Jisoo♡') 글 속 '지수야'·'원우 씨'·'jisoo'가 안 가려지던 것 →
    // 괄호 속 메모·이모지·기호를 떼고 남은 낱말(직함 빼고)마다 같은 규칙으로 가린다(한글 2~4글자는 뒤에 부르는 말·조사가 붙거나 낱말 끝일 때만).
    for(const w of core(n)){if(/^[A-Za-z]{3,}$/.test(w)){out.push(new RegExp('(^|[^A-Za-z])'+esc(w)+'(?![A-Za-z])','gi'));continue}
     if(!/^[가-힣]{2,4}$/.test(w))continue;out.push(new RegExp('()'+esc(w)+PJ,'g'));if(w.length===3)out.push(new RegExp('()'+esc(w.slice(1))+PJ,'g'))}}
  return out}
const PJ='(?=(?:야|아|씨|님|이가|이는|이도|이랑|이한테|이가|가|는|도|랑|한테|에게|이)?(?:[\\s.,!?~ㅋㅎ]|$))';
const TITLE=/^(대리|과장|차장|부장|팀장|사원|주임|선배|후배|선생님?|교수님?|언니|오빠|누나|형|님|씨|회사|친구|동기|소개팅|모임)$/;
function core(n){const w=n.replace(/\(.*?\)|\[.*?\]|<.*?>/g,' ').replace(/[^\p{L}\s]/gu,' ').split(/\s+/).filter(x=>x&&!TITLE.test(x));
  const full=n.replace(/\s+/g,'');return w.filter(x=>x!==n&&x!==full)}
function hideNames(t,res){t=String(t||'').replace(/@\S+/g,'@○○');for(const re of res)t=t.replace(re,'$1○○');return t}
// 고른 '나'·'상대'만 남기고 최근 대화 묶음(마지막 날 포함 최근 메시지 max개)을 점수용 형식으로
function pick(parsed,me,them,max){max=max||60;const all=parsed.msgs.filter(x=>x.name===me||x.name===them);
  const res=nameRes([me,them,...(parsed.speakers||[]).map(x=>x.name)]);
  const tail=all.slice(-max);return tail.map(x=>({who:x.name===me?'me':'them',text:hideNames(x.text,res),min:x.min,day:x.day}))}
// 관점⑫(12/24) 헤매는 사람: 윈도 메모장에서 열었다 '유니코드'로 다시 저장한 파일(UTF-16)은 한 줄도 못 읽어 '대화를 읽지 못했어요'였음 → 앞머리 표시(BOM)나 0바이트 모양으로 UTF-16을 알아보고 읽음.
function utf16(buf){const u=new Uint8Array(buf);if(u.length<4)return null;if(u[0]===0xFF&&u[1]===0xFE)return 'utf-16le';if(u[0]===0xFE&&u[1]===0xFF)return 'utf-16be';
  const n=Math.min(u.length&~1,2000);let ev=0,od=0;for(let i=0;i<n;i+=2){if(u[i]===0)ev++;if(u[i+1]===0)od++}return od>n/8&&ev<n/50?'utf-16le':ev>n/8&&od<n/50?'utf-16be':null}
function decode(buf){const w=utf16(buf);if(w){try{return new TextDecoder(w).decode(buf)}catch(_){}}const u=new TextDecoder('utf-8').decode(buf);const bad=(u.match(/\uFFFD/g)||[]).length;
  if(bad>20){try{return new TextDecoder('euc-kr').decode(buf)}catch(_){}}return u}
// 관점⑫(12/24) 헤매는 사람: 압축 파일(.zip)로 저장된 내보내기 파일 → 브라우저 안에서 안의 .txt만 꺼냄(서버 전송 없음). 영어판 unzipText와 같은 방식.
// 바이트 그대로 돌려줘 decode의 euc-kr 판별이 그대로 동작. .txt가 여러 개면 KakaoTalk 이름 → 가장 큰 것.
async function unzipBuf(buf){const u=new Uint8Array(buf),v=new DataView(buf);if(u.length<22||v.getUint32(0,true)!==0x04034b50)return null;
  let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)return null;
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true),best=null;
  for(let k=0;k<n&&p+46<=u.length;k++){if(v.getUint32(p,true)!==0x02014b50)break;const meth=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),usz=v.getUint32(p+24,true),fl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=String.fromCharCode.apply(null,u.subarray(p+46,p+46+fl));const kt=/kakaotalk/i.test(name)?1:0;
    if(/\.(txt|csv)$/i.test(name)&&!/__MACOSX/.test(name)&&(!best||kt>best.kt||(kt===best.kt&&usz>best.usz)))best={meth,csz,usz,off,kt};p+=46+fl+xl+cl}
  if(!best)return null;const lo=best.off;if(v.getUint32(lo,true)!==0x04034b50)return null;const fl2=v.getUint16(lo+26,true),xl2=v.getUint16(lo+28,true),data=u.subarray(lo+30+fl2+xl2,lo+30+fl2+xl2+best.csz);
  if(best.meth===0)return data.slice().buffer;if(best.meth!==8||typeof DecompressionStream==='undefined')return null;
  return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}
function isZip(buf){return buf&&buf.byteLength>=4&&new DataView(buf).getUint32(0,true)===0x04034b50}
const api={parse,pick,decode,hideNames,nameRes,unzipBuf,isZip};
if(typeof module!=='undefined')module.exports=api;else root.MaeumKakao=api;
})(typeof window!=='undefined'?window:globalThis);
