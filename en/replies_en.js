// Next-reply ideas x3 — English edition. Rules only (no AI cost). Same principles as replies.js:
// no pressure, no testing/monitoring/rushing the other person, <=60 chars, same chat -> same result.
(function(root){
// 12/23 관점④: 한국어판과 같게 — not/don't/never·hate 붙은 말은 주제로 안 씀(추위 제외), work는 묻는 말·쉬었다는 말이면 안 씀, weather와 cold 나눔
const NEGT=/\b(not|don'?t|doesn'?t|didn'?t|never|no longer|hate|isn'?t|aren'?t|not really)\b|n't\b/;
function topicOk(t,m){if(t==='work'&&ALTE.test(m))return false; /* 12/28: 'next week works'·'saturday works' is a time offer, not a job topic */if(t==='photo'&&/send me|send (a|one)|can (you|u) send|thanks for (sending|the)|show me|\?\s*$/.test(m))return false;if(t==='cold')return !/(caught|have|got|had|getting|get) a cold|coming down/.test(m);if(t==='weekend'&&(/\?\s*$/.test(m)||/\b(heading|off to|visiting|coming over|in town|going|gonna|want|wanna|have to|i have|i'?ve got|plans?|working|busy|free|was|were|had|did|went|last)\b/.test(m)))return false; /* 12/24 perspective 4: 'Any plans for the weekend?' only when they haven't already said a plan, asked about it, or talked about a past weekend */if(NEGT.test(m))return false;if(t==='work'&&/work(ing)? ?out/.test(m))return false;if(t==='work'&&(/\?\s*$/.test(m)||/day off|off today|vacation|holiday/.test(m)))return false;return true}
// 12/23 22시 관점④(보드 770): 'coffee'만 나와도 'That cafe looks cozy'(카페 사진을 본 듯한 말)가 나오던 것 → coffee·cafe 나눔, 사진 없이도 맞는 말로.
// 낱말 앞부분만 맞춰 'pick a day'·'picnic'이 사진, 'workout'이 일로 잡히던 것 → 낱말 끝까지 맞춤(복수·-ing·-ed만 허용).
const TOPIC=[['coffee','coffee'],['cafe','cafe'],['movie','movie'],['film','movie'],['restaurant','food'],['ramen','food'],['dinner','food'],['lunch','food'],['pic','photo'],['photo','photo'],['weekend','weekend'],['weather','weather'],['cold','cold'],['freezing','cold'],['work','work'],['busy','work'],['project','work'],['hike','outdoors'],['hiking','outdoors']];
const P={
 answer:{_:['Pretty good actually! How about you?','Busy day but I\'m finally relaxing now. You?','Not bad at all :) What about yours?']},
 topic:{coffee:['I\'m always up for coffee, what\'s your usual order?'],cafe:['Ooh which cafe? I\'m always looking for new spots'],movie:['Seen anything good lately? I need a recommendation!'],food:['Now I\'m hungry lol, what\'s your go-to order?'],
  photo:['Great shot! Where was that?'],weekend:['Any plans for the weekend?'],cold:['It\'s so cold lately, stay warm!'],weather:['Weather really changes my mood haha, how was your day?'],work:['Sounds like a lot on your plate, don\'t overdo it!'],outdoors:['Love that, do you have a favorite trail?']},
 ask:['What have you been into lately?','What do you usually do on your days off?','What\'s the best thing that happened this week?'],
 light:['Reply whenever, no rush :)','Let\'s catch up when things calm down!','Hope you get some rest tonight'],
 plan:['We should hang out sometime next week!','Want to pick a day that works for you?','My treat next time, I know a good spot'],
 next:['Good morning! Did you sleep well?','That was fun last night haha any plans today?','Have a good day! Did you eat yet?'],
 warm:['Talking with you always makes time fly lol','That was fun, thanks for the chat :)','Love talking about this with you haha']};
// 12/24 보드 897: warm[1]은 대화를 끝내는 말이라 끝인사(bye 등)에만 쓰고, 이어 가는 대화(55점+)에는 warm[0]·warm[2]만
// 12/23 관점④(17시): 한국어판과 같게 — 질문이면 모두 'Pretty good actually! How about you?'(지난 일 답)가 나와 'do you like sushi?'·'what time do you get off?'에도 맞지 않던 것 →
// 질문 모양별 답, 안 맞는 질문엔 답 예시 없음. 끝인사·힘든 일·고마움·사과·축하할 일엔 먼저 반응하고, 끝인사·힘든 일엔 약속·새 질문 예시를 뺀다.
const PROP=/^(?!.*\b(weather|how was|how did|doing|up to|plans?)\b)(?=.*\b(this weekend|the weekend|weekend|tomorrow|tonight|(mon|tues|wednes|thurs|fri|satur|sun)day|next week)\b)(?=.*\b(how about|what about|ok|okay|work|works|good for you|down)\b).*\?/i;
const QA=[[/^\s*(are )?you (ok|okay|alright|good)\s*\?/i,['Yeah I\'m okay :) thanks for asking','I\'m good! Just a long day. You?']],[/how (are|r) (you|u)( doing)?\b|how'?s it going|how have you been/i,['Doing good! How about you?','Pretty good haha how are you?']], // 01h: 'how r u doing?' got 'What about yours?'
 [/what time (do|will) you (get off|finish|be done)|when (do|will) you (get off|finish)/i,['Around 6! When do you get off?','Probably a bit late today :( you?']],
 // 12/24 06h viewpoint 4 (same as Korean): a day-specific proposal ('how about this weekend?', 'is friday ok?', 'what about tomorrow night?') got
 // 'Any plans for the weekend?' / 'We should hang out sometime next week!' (asking back about the day they just named) → accept and ask the time; also counts as an invite below. Plain 'are you free tonight?' keeps the free answer ('What did you have in mind?') since no plan is named yet.
 [PROP,['Sounds good! What time works for you?','Works for me :) what time?']],
 [/(are|r) (you|u) free/i,['Yeah I\'m free! What did you have in mind?','I think so! What\'s up?']],
 [/what time/i,['How about 7pm? Happy to fit your time','Anytime after 6 works for me!']], // 12/23 22h: 'what time should we meet?' got a day answer
 [/when (are|r) you free|when works|when should we|free (on|this|tomorrow|tonight)/i,['Saturday afternoon works for me! When suits you?','How about 7pm? Happy to fit your time']],
 [/where should we|where do you want to/i,['Anywhere works for me! Any place in mind?','Your pick! Where sounds good?']],
 // 12/28 18h perspective 12: 'what do you wanna watch?'·'what should we do?' got 'Sounds great haha when should we go?' (asks the day again instead of answering) → answer and ask back
 [/what (?:do |did |d'?)?(?:you|u|ya) (?:wanna|want to|feel like) (?:watch|see)|what (?:should|shall) we (?:watch|see)|which (?:movie|show|one) (?:should|do) we/i,['Anything works for me haha anything you want to see?','Down for anything! Comedy or action?']],
 [/what did (?:you|u) watch\b/i,['Just some random videos lol, you?','Nothing special haha, watched anything good lately?']], // 12/28 18h: 'what did you watch?' had no answer
 [/what (?:do |d'?)?(?:you|u) (?:wanna|want to) do (?:after (?:college|school|graduation|graduating|uni|university)|with your life|in the future|when you (?:graduate|grow up))|what are your plans (?:after (?:college|school|graduation)|for the future)/i,['Still figuring it out honestly haha, what about you?','I have a few ideas! What about you?']], // 12/28 18h: 'what do you want to do after college?' got 'I'd love that! What time works?'
 [/what (?:should|shall) we do|what (?:do |d'?)?(?:you|u) (?:wanna|want to) do(?! (?:after (?:college|school|graduation|graduating|uni|university)|with your life|in the future|when you (?:graduate|grow up)))/i,['Food and a walk maybe? Open to ideas haha','Up to you! Anything you\'ve been wanting to try?']],
 [/what should we eat|what (do|did) you (want to )?eat/i,['Anything works! Craving something?','Something warm sounds good haha you?']],
 [/(doing|up to|plans).{0,12}(after work|after class|tonight|later)/i,['Probably just relaxing at home haha you?','No plans yet! What about you?']], // 12/23 22h: future plans got 'Just relaxing now'
 [/watching anything|what are you watching|seen anything good|anything good (to watch|lately)|any (show|movie) recs?/i,['Not much lately, any recommendations?','Just rewatching old stuff haha you?']],
 [/\bor\b[^?]*\?\s*$/i,['Both sound good lol, what are you craving more?','Ooh tough call haha which one are you leaning to?']],
 // 12/24 viewpoint 4 (45 sample last lines, 22 off): common getting-to-know-you questions had no answer, so 'We should hang out sometime next week!' came first
 // (ignoring the question) → answer first and ask back; guess/ask-back instead of inventing facts. Holidays join the weekend plans question.
 // 12/24 viewpoint 4, 2nd pass (18 more lines, all off): 'why didn't you text me?', 'what do you think of me?', 'what are you doing tomorrow?' (got 'Just finished my stuff!'),
 // 'can i call you?', 'did you sleep well?', 'your type', siblings/school/sign, 'where are you' (ask back without 'where are you?', which reads like checking up)
 [/why (didn'?t|didnt|did ?n'?t|haven'?t|havent) (you|u) (text|reply|answer|call)|why (are|r) (you|u) (so )?(late|slow) (to|replying)/i,['Sorry! It got a bit hectic. How was your day?','Sorry :( things finally calmed down']],
 [/what (are|r) (you|u) (making|having|eating|getting) for (dinner|lunch|breakfast)/i,['Haven\'t decided yet! Any ideas?','Still thinking haha what about you?']],
 [/^(talk|text|chat) (tomorrow|tmrw|later)\s*\?/i,['Yes! Talk tomorrow :)','Of course haha, good night!']],
 [/(want to|wanna) see (a |my |the )?(pic|photo|video|selfie)|should i send (you )?(a |the )?(pic|photo|video)/i,['Yes please! haha','Omg yes, send it!']], // 12/28 19h: 'want to see a pic of my cat?' got 'Sounds great haha when should we go?'
 [/\b(are|r) (you|u) (ok|okay|alright|all right|hurt)\b|\b(you|u) (ok|okay|good)\s*\?/i,['Yeah I\'m okay now, thanks for asking :)','A little shaken but I\'m fine! Thanks haha']], // 12/28 19h: 'that's crazy, are you okay?' (concern) had no answer
 [/^\s*((oh|ooh|wow)[,! ]+)?(nice|cool|sure|ok(ay)?|sounds good|yes|yess+)?[!,. ]*when\s*\?+\s*$/i,['How about Saturday afternoon?','I\'m free this weekend! What works for you?']],
 [/\bmbti\b/i,['Guess lol what\'s yours?','You first haha what are you?']],
 [/(have|did) (you|u) (seen|see|watch|watched) (this|that|the) (movie|show|film|series)/i,['Not yet! Is it good?','Heard of it haha is it good?']],
 [/did (you|u) (see|watch|catch) the (game|match|fight|race)\b/i,['Not yet! Who won?','Only the highlights haha, was it good?']], // 12/24 09h perspective 4
 [/what do (you|u) think of me|how do (you|u) see me/i,['You\'re really fun to talk to :)','You seem great haha why do you ask?']],
 [/(think|thought|thinking) (about|of) me/i,['Haha yes :) did you?','Of course haha did you?']],
 [/(doing|up to|plans).{0,6}(tomorrow|tmrw|tmr)/i,['Probably just relaxing at home haha you?','No plans yet! What about you?']],
 [/can i (call|facetime|ft)|(call|facetime) (me|now|later)\?|wanna (call|facetime)/i,['Sure! I\'m free now :)','Can we do it in 10 min? Then I\'m free!']],
 [/your type|ideal type/i,['Someone easy to talk to haha you?','Someone who laughs a lot? haha what\'s yours?']],
 [/did (you|u) eat|have (you|u) eaten|(eat|ate) (yet|already)\b/i,['Yep I just ate! What did you have?','Not yet :( what about you?']], // 01h: 'did u eat?' had no answer
 [/\bdo (you|u) drink\b|drink much/i,['Not much lol do you?','A little haha you?']],
 [/siblings|brothers?|sisters?|only child|where did (you|u) go to school|what did (you|u) study|your major|your (star )?sign|zodiac|hometown|where are (you|u) from/i,['Guess lol what about you?','You first haha!']],
 [/where are (you|u)( rn| right now| now)?\?|^wya\b/i,['Home haha you?','Just stepped out! You?']],
 [/who are (you|u) with/i,['With a friend :)','Just chilling alone! You?']],
 [/sleep well|sweet dreams\?|how did (you|u) sleep/i,['Yep slept great haha you?','Not really :( did you?']],
 [/(are|r) (you|u) home|home yet/i,['Yep just got home! You?','Not yet, heading there soon!']],
 [/what are (you|u) wearing/i,['Just comfy clothes lol you?']],
 [/\b(are|r) (you|u) single\b/i,['Yep haha are you?','I am lol what about you?']],
 [/\b(boyfriend|girlfriend|bf|gf)\b|\b(seeing|dating) (someone|anyone)\b/i,['Nope haha what about you?','Not right now! Do you?']],
 [/how old|your age|what year were you born/i,['Guess lol how old are you?','You first haha how old are you?']],
 [/where do you live|what (area|part of town)|which neighborhood/i,['Hope it\'s close lol where do you live?','Guess haha where do you live?']],
 [/hobbies|hobby|(free|spare) time/i,['Walks and movies lately haha you?','Mostly chilling at home lol what are your hobbies?']],
 [/what do you do (for (work|a living)|now)|what('?s| is) your job|where do you work/i,['Just a regular office job haha what about you?','Guess lol what do you do?']],
 [/\bpets?\b|have a (dog|cat|puppy|kitten)/i,['Not yet :( I want one though! Do you?','Yes haha I\'ll show you pics sometime!']],
 [/(song|music).{0,12}(recs?|recommend|listen)|listening to|what (kind of )?music/i,['A bit of everything lately haha what do you listen to?','Got any song recs? I\'m curious']],
 [/\brecs?\b|recommend/i,['Ooh what are you into? haha','I\'ll send you something if I think of one!']],
 [/still (up|awake)|not asleep|why are you (up|awake)/i,['Yeah still up haha you too?','About to sleep! You?']],
 [/^((wait|omg|oh|wow)[,!. ]+)?(really|for real|seriously|fr)[!. ]*\?/i,['Yep for real lol','Really haha crazy right?']],
 [/(doing|up to|plans).{0,20}(christmas|xmas|new year'?s?|\bnye\b|the holidays|holiday|thanksgiving|winter break)/i,['No plans yet! What about you?','Probably just a cozy day at home haha you?']],
 [/(doing|up to|plans).{0,20}(weekend|saturday|sunday)/i,['Just planning to relax haha you?','No plans yet! What about you?']],
 [/did you eat|have you eaten|had (lunch|dinner)/i,['Yep! What did you have?','Not yet :( did you?']],
 [/what are you (doing|up to)|wyd|what r u doing/i,['Just relaxing now haha what about you?','Just finished my stuff! What are you up to?']],
 [/do you (like|love|enjoy)|what('?s| is) your fav/i,['I like a bit of everything haha what about you?','Hard to pick just one lol you?']],
 [/are you good at|can you (sing|cook|dance)/i,['Not great but I enjoy it lol you?','A little? haha are you?']],
 [/wanna|want to|shall we|should we|down to/i,['I\'d love that! What time works?','Sounds great haha when should we go?']],
 [/how was|how('?s| is) your|how did|did you (have|enjoy)|hbu|wbu|what about you|how are you|how r u/i,P.answer._]];
const REACT=[
 // 12/24 viewpoint 4: holiday greetings, 'miss you', 'had fun today', 'got home', 'text me when…', 'brb', "can't sleep", 'so full', 'we broke up', "don't want to see you"
 // had no reaction ('My treat next time…' first) → react to that line first; refusals step back (no plans/new questions).
 ['hi',/^\s*(hey+|hi+|hello|heyy+|sup|what'?s up|wassup|yo)[\s!.~]*$/i,['Hey :) how was your day?','Hi! What are you up to?']], // 01h: a plain 'hey' got a hang-out line first
 ['cya',/^\s*(cya|see ya|bye+|bye bye|later|laters|gotta go|g2g|gtg)[\s!.~]*$/i,['Bye! Talk soon :)','See ya! Text me later haha']],
 ['omw',/\b(omw|on my way)\b(?!\s*(back )?home)/i,['Okay, get here safe :)','See you soon!']],
 ['bored',/^\s*(i'?m |im |so )?(so )?bored[\s!.~]*$/i,['Same haha what are you up to?','Let\'s talk then :) what did you do today?']],
 ['hol',/(have|enjoy) (a |the |your )?(good|great|nice|lovely|happy)? ?(holiday|holidays|break|christmas)/i,['You too! Have a cozy holiday :)','Thanks! Enjoy your holidays too :)']],
 ['cold',/don'?t want to (see|meet|talk)|don'?t miss (you|u)\b|not interested|leave me alone|stop texting/i,['Okay, no worries. Take care :)','Got it, talk whenever you feel like it']],
 ['xmas',/merry (christmas|xmas|x-?mas)|happy holidays/i,['Merry Christmas! 🎄 Have a cozy day','Merry Christmas to you too :) any plans today?']],
 ['newyear',/happy new year|\bhny\b/i,['Happy New Year to you too :)','Happy New Year! Here\'s to a great one']],
 ['photoask',/\b(send|show) (me )?(a |one )?(pic|photo|selfie)s?\b/i,['Haha one sec','Shy lol I\'ll send one later!']],
 ['love',/\blove (you|u|ya)\b|\bily\b/i,['Love you too :)','Aww ❤️']],
 ['miss',/\bmiss(ed|ing)? (you|u|ya)\b/i,['Miss you too :)','Me too haha let\'s meet soon!']],
 ['funday',/\b(had (so much |such |a lot of |a )?(fun|great time|good time|nice time))\b.*\b(today|tonight|with you|yesterday)\b|\b(today|tonight) was (so |really )?(fun|great)\b|\b(thanks for|loved) (today|tonight)\b/i,['I had so much fun too :)','Me too! Let\'s do it again']],
 ['thankme',/\b(good|great) (job|work) today\b|\byou worked (so )?hard\b|\byou must be (so )?(tired|exhausted)\b/i,['Thanks :) you too, get some rest!','Aw thanks, you too!']],
 ['arrived',/\b(got|made it|back) home\b|\bhome (now|safe)\b|\bi'?m home\b/i,['Glad you got home safe :)','Long day! Get some rest']],
 ['callme',/^\s*text me[\s!.~]*$|\btext me when\b|\blet me know when you get\b|\bcall me (when|later)\b/i,['Will do :)','Sure, I\'ll text you!']],
 ['brb',/\bbrb\b|\bbe right back\b|\b(gonna|going to|need to|taking a) shower\b|\bgive me a (sec|min)\b|\bone sec\b/i,['Sure, take your time!','Okay haha see you in a bit']],
 ['insomnia',/\b(can'?t|cant|couldn'?t) sleep\b|\bnot sleepy\b/i,['Try some warm tea and lying down :)','Same haha what\'s on your mind?']],
 ['full',/\b(so|too|super) full\b|\bate too much\b|\bstuffed\b/i,['Haha what did you have?','Sounds like a good meal lol what was it?']],
 ['bye',/good ?night|\bgn\b|night ?night|nighty? ?night|\bnite\b|going to (bed|sleep)|gonna (sleep|crash)|heading to bed|sweet dreams/i,['Good night! Sweet dreams :)','That was fun, sleep well!','Night! Talk tomorrow :)']],
 // 12/28 20h viewpoint 4: 'I'll call you tonight!'·'Call you in 10 min!'·'Let's talk tomorrow!'·"Can't wait to talk" (a call/talk already set) got 'We should hang out sometime next week!' / day-off questions → agree and look forward to it
 // 12/28 21h: a shared number/email is hidden as '(number)'/'(email)', and the first idea was 'My treat next time' — acknowledge it first
 ['contactpay',/\((?:number|number hidden)\)[^?]*\b(?:venmo|zelle|pay|send|transfer)|\b(?:venmo|zelle|pay me|send|transfer)\b[^?]*\((?:number|number hidden)\)/i,['Got it, I\'ll send it soon!','Okay! I\'ll let you know once it\'s sent :)']],
 ['contact',/\((?:number|email|number hidden|email hidden)\)|\[(?:number|email) hidden\]/i,['Saved! :)','Got it, saved haha thanks!']],
 ['willcall',/^(?!.*\?\s*$).*(?:\b(?:i'?ll|i will|i'?m (?:gonna|going to))\s+(?:call|facetime|ft|ring)\b(?!\s+(?:my|her|him|them|the|a|an|mom|mum|dad|work|back)\b)|^\s*(?:call|facetime|ft) (?:you|u|ya)\b|\b(?:let'?s|we can|we'?ll) (?:talk|chat|call|facetime)\b(?! about)|\btalk (?:to you )?(?:tomorrow|later|soon|tonight|then)\b|\bcan'?t wait to (?:talk|call|hear your voice))/i,['Sounds good, talk then :)','Okay! Looking forward to it haha']],
 // 12/23 22h viewpoint 4 (40 sample last messages, 18 off): offers to meet → pick a day (no topic/plan lines), trips, rain/snow, workouts, waking up, sleepy, pets, hair, payday, plans to go somewhere
 ['offer',/\b(let'?s|we should)\s+(get|grab|go|hang|meet|do|see)\b|\b(wanna|want to)\s+(get|grab|hang|meet)\b.*\b(sometime|together|with me)\b/i,['Yes! When works for you?','I\'d love that, let\'s pick a day!']],
 ['sick',/\b(sick|caught a cold|have a cold|got a cold|getting a cold|coming down with|under the weather|sore throat|not feeling (well|good|great)|fever|flu|headache)\b/i,['Oh no, are you okay? Did you take something?','Feel better soon! Get some rest tonight','That sounds rough :( take it easy']],
 ['care',/\b(something on my mind|been thinking a lot|broke up|got dumped|break ?up|tired|exhausted|sick|caught a cold|have a cold|got a cold|fever|flu|sad|stressed|rough day|bad day|(today|day|work|week|it) was (so |really )?(rough|hard)|long day|depressed|got yelled|yelled at me|got scolded|chewed me out|feel(ing)? (so |really |kinda |a bit |pretty )?(down|low|blue|awful|terrible|bad|lonely|anxious)|upset|crying|cried|worn out|headache)\b/i,['Oh no, are you okay? Get some rest tonight','That sounds rough :( take it easy','Want to talk about it? I\'m here']],
 ['morning',/good ?morning|\bgm\b|just (woke|got) up/i,['Good morning! Have a great day :)','Morning! Did you sleep well?']],
 ['sleepy',/\b(sleepy|so tired today)\b/i,['Late night? Try to sleep early tonight haha','Coffee time! Hang in there :(']],
 ['drinks',/team dinner|work dinner|drinks (tonight|later)|happy hour|company party|office party/i,['Have fun! Get home safe :)','Enjoy, don\'t stay out too late haha']],
 ['tripgo',/going on a trip|trip next|traveling to|flying to|on (a )?(trip|vacation) (now|rn)/i,['Ooh fun! Where are you going?','So jealous haha have a great trip!']],
 ['rain',/\b(pouring|raining|rainy|storming)\b/i,['Stay dry! Did you bring an umbrella?','Perfect weather to stay in haha']],
 ['snow',/\bsnow(ing|ed|y)?\b/i,['Ooh snow! Is it a lot?','Stay warm and watch your step!']],
 ['exhard',/(workout|gym|run|training|class) was (so |really |pretty )?(rough|hard|brutal|tough|intense)/i,['Sounds intense haha rest up tonight!','Ooh tough one, stretch well!']],
 ['exdone',/(finished|done with|just did) (my |a )?(workout|run|gym)|back from the gym|went for a run/i,['Nice work! Bet you feel great','Ooh what did you do today?']],
 ['exercise',/started (working out|going to the gym|running|yoga|pilates)|\b(workout|yoga|pilates)\b/i,['Nice! What kind of workout?','Love that, good for you!']],
 ['hair',/haircut|new hair|dyed my hair|cut my hair/i,['Ooh nice, I bet it looks great!']],
 ['pay',/\bpayday\b|got paid/i,['Nice! Treat yourself to something good :)']],
 ['cat',/\b(cats?|kitty|kitten)\b/i,['Aww what\'s their name?','Cat pics please haha']],
 ['dog',/\b(dogs?|puppy|pup)\b/i,['Aww what\'s their name?','Love that, send a pic!']],
 ['wantgo',/\b(wanna|want to|dying to) go to\b/i,['That sounds so fun! Do you go often?','Ooh fun, I haven\'t been in ages!']],
 ['eatwhat',/what should i (eat|get|order)/i,['Something warm sounds good! Soup?','You can never go wrong with pizza haha']],
 // 12/28 19h perspective 4: 'thanks for the birthday wishes!' (thanking me) got 'Happy birthday!!' as if I hadn't said it yet
 ['congthx',/thanks?( you)?( so much)? for (the |your )?(birthday |bday )?(wishes|message|text|congrats)/i,['Of course! Hope you have the best day :)','Anytime! Hope it\'s a great one']],
 ['gotcong',/congrat|happy (birth|b-?)day|\bhbd\b|happy belated/i,['Thank you!! That made my day :)','Aww thanks, that means a lot!']], // 12/23: partner congratulating me → thank, not congratulate back
 ['bday',/birthday|bday/i,['Happy birthday!! Any plans today?','Happy birthday! Hope it\'s a great one']],
 ['yay',/\b(exams? (are|is) over|finals are over|done with (my )?(exams?|finals)|passed(?! away)|got the job|got promoted|finished my exams?|nailed it|i did it|went (really )?(well|great))\b/i,['Congrats!! You totally earned it','That\'s amazing! Go celebrate :)']],
 ['later',/\b(driving|in a meeting|in class|at the gym|eating now|ttyl|text you later|i'?ll text you|talk later|call you later)\b/i,['No rush, talk later :)','Sure! Text me when you\'re free']],
 ['decline',/can'?t make it|won'?t make it|can'?t come|not gonna make it|can'?t do (that day|saturday|sunday|tomorrow)/i,['No worries! Let\'s find another time :)','All good, don\'t worry about it!']],
 ['luck',/\b(interview|exam|presentation|audition|test)\b/i,['Good luck! You\'ve got this','You\'ll do great, rooting for you!']],
 ['home',/omw home|on my way home|heading home|going home/i,['Get home safe :)','Have a safe trip home!']],
 ['rest',/vacation|day off|time off|\boff (tomorrow|today|this weekend)\b/i,['Nice! Enjoy the break','So jealous haha rest up!']],
 ['move',/\b(moving|my move|packing)\b/i,['Moving is a lot :( good luck with it!']],
 ['funny',/so funny|hilarious|cracked me up/i,['Haha what happened? Tell me!']],
 ['thanks',/\b(thanks|thank you|thx|ty)\b/i,['Anytime :)','Of course! Happy to help haha']],
 ['sorry',/\b(sorry|my bad)\b/i,['No worries at all!','All good, don\'t worry about it :)']],
 ['hungry',/\b(hungry|starving)\b/i,['What are you craving?','Go eat something good!']],
 // 12/24 09h perspective 4 (30 last messages): these got only generic ideas, and 'my mom is visiting this weekend' got 'Any plans for the weekend?' (they just said)
 ['guess',/^(guess what|you(?:'ll| will) never guess)\b/i,['What?? Tell me!','Omg what happened?']],
 ['parcel',/\b(my )?(package|parcel|order) (came|arrived|is here)\b/i,['Ooh what did you get?','Yay! What did you order?']],
 ['traffic',/\b(stuck in traffic|traffic is (so )?(bad|crazy|awful))\b/i,['Ugh that\'s the worst, hang in there!','Noo, hope it clears up soon']],
 ['outfriends',/\b(heading|going) out with (friends|the girls|the guys|my friends)\b/i,['Have fun tonight!','Enjoy! Tell me about it later haha']],
 ['battery',/\b(phone|battery) (is )?(about to die|dying|almost dead|at \d+%)/i,['Go charge it haha, talk later!','Haha okay, text me when it\'s charged']],
 ['song',/\b(listen to this( song)?|this song is|you have to hear this)\b/i,['Ooh I\'ll give it a listen!','Playing it now haha']],
 ['failtest',/\b(i )?(failed|bombed|flunked) (my|the) (test|exam|quiz)\b/i,['Aw I\'m sorry :( you\'ll get it next time','That sucks :( want to talk about it?']],
 ['watching',/\b(i'?m|im|just) watching (a |the )?(movie|show|film|series|netflix)\b/i,['Ooh what are you watching?','Nice, is it good?']],
 ['boss',/\b(my )?(boss|manager|coworker) is (so )?(annoying|the worst|driving me crazy)\b/i,['Ugh sounds rough, what happened?','That sounds so annoying :( hang in there']],
 ['tgif',/\b(finally friday|tgif|happy friday)\b/i,['Finally! Any plans for the weekend?','Yesss we made it haha']],
 ['mondays',/\b(ugh|happy|hate) mondays?\b|\bmondays? (suck|again|are the worst)\b|case of the mondays/i,['Mondays are the worst haha hang in there!','Ugh same, almost through it lol']],
 ['sweet',/\b(you'?re|ur|you are|youre) (so |really |too )?(sweet|cute|kind|nice|funny)\b/i,['Haha you are too :)','Stop it, you\'re making me smile lol']],
 ['tease',/\b(you'?re|ur|you are|youre) (so |such a |a )?(weird|silly|dork|goof|crazy|ridiculous)\b/i,['Haha you love it though','Takes one to know one lol']],
 ['airport',/\b(at|to) the airport\b|\b(about to board|boarding now|my flight)\b/i,['Ooh where are you headed?','Safe flight! Text me when you land :)']],
 ['cooking',/\b(i'?m|im|just) (cooking|making|baking)\b/i,['That sounds so good, save me some haha','Chef mode! Send a pic when it\'s done']],
 ['visit',/\b(mom|dad|parents|family|sister|brother|grandma|grandpa|cousins?)\b.{0,20}\b(is |are )?(visiting|coming over|in town|coming to visit)\b/i,['Oh nice! Have fun with them :)','Aw that\'s nice, enjoy the time together!']],
 // 12/28 19h perspective 4 (40 sample last lines, 17 off): 'i wanna go home already'·'i'm on a diet'·'i just moved'·'going to busan this weekend'·'omg'·'lmaooo that's insane'·'oh nice' got a hang-out line or a generic question first
 ['wantoff',/\b(want to|wanna) go home\b|\bcan'?t wait to (go home|leave work|get off work)\b|\bwork is (so )?(boring|dragging)\b/i,['Almost there, hang in there!','Ugh, treat yourself to something good when you get home']],
 ['diet',/\b(on a diet|dieting|cutting (carbs|sugar)|eating clean)\b/i,['Ooh good for you! Don\'t push too hard though','Respect haha how\'s it going so far?']],
 ['moved',/\b(just moved|finally moved|moved (in|into|to)|finished moving|done moving)\b/i,['Congrats on the new place! How do you like it?','Moving is so much work, hope you can rest now!']],
 ['goplace',/\b(going|heading|off) to [a-z]+\b.{0,15}\b(this weekend|tomorrow|next week|on (mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(this weekend|tomorrow|next week)\b.{0,10}\b(going|heading) to [a-z]+/i,['Ooh fun! What\'s the plan there?','Have a great trip! Stay safe :)']],
 ['wow',/^\s*(omg+|wow+|whoa+|no way|wtf|dang|lmf?a+o+)\b[^?]{0,30}$|\bthat'?s (so )?(insane|crazy|wild)\b/i,['Right?? lol','Haha I know right!']],
 ['good',/^\s*(oh |ooh |aw )?(nice|cool|awesome|that'?s (nice|cool|awesome|great))[\s!.~]*$/i,['Right? haha','Haha I knew you\'d like it']]];
const NOTCARE=/\b(not|no longer|isn'?t|wasn'?t|never)\s+(that\s+|so\s+|too\s+)?(tired|sick|sad|stressed)\b|feel(ing)? better/i;
function react(t){t=String(t);if(/\?\s*$/.test(t))return null;for(const r of REACT)if(r[1].test(t)&&!(r[0]==='care'&&NOTCARE.test(t))&&!(r[0]==='funday'&&/\b(friends?|family|mom|dad|sister|brother|coworkers?|the movie|the show|the concert|the game)\b/i.test(t))&&!(r[0]==='miss'&&/\b(don'?t|do not|never|won'?t) miss\b/i.test(t))&&!(r[0]==='callme'&&/\bi'?ll\b/i.test(t))&&!(r[0]==='photoask'&&/thanks|sent|saw/i.test(t))&&!(r[0]==='goplace'&&/\b(going|heading) to (be|work|school|class|the office|the doctor|the hospital|the gym|bed|sleep|have|do|get|try|call|text|eat|study|stay|need|go|see|make|take|work|visit my)\b/i.test(t))&&!(r[0]==='luck'&&/\b(went|was|did|done|over|finished|passed|failed|bombed)\b/i.test(t)))return r;return null}
// 'are you busy?' asked to me is not 'they are busy'
const askFree=t=>String(t).replace(/\b(?:are\s+)?(?:you|u)\s+busy\b/gi,' ');
const PDAY=/^(?!.*\b(was|did|went|had|how was)\b)(?=.*\b((mon|tues|wednes|thurs|fri|satur|sun)day|weekend|tomorrow|tonight)\b).*\b(want|wanna|let'?s|how about|works?|free|grab|meet|see you|should we|shall we|down)\b/i,PAGREE=/^(sounds (good|great|perfect)|deal|perfect|works for me|see you)\b|\b(it'?s a date|see you then|works for me)\b/i;
const BAN=/why (didn't|aren't|haven't) you|left me on read|who (were|are) you with|where are you\??$|ignor|disappoint|answer me|hurry/i;
function h(s){let x=2166136261;for(const c of s)x=Math.imul(x^c.codePointAt(0),16777619);return x>>>0}
// 12/24 01h viewpoint 4 (3rd pass): texting shorthand ('wyd'·'u up?'·'hru'·'nite'·'sry'·'omw'·'hey'·'sup'·'bored'·'cya'·'did u eat?'·'u free tmrw?')
// wasn't recognized, so 'We should hang out sometime next week!' came first (37 sample lines, 22 off) → read the last line in its long form when picking replies only (score and screen text unchanged).
const NZ=[[/\bu\b/gi,'you'],[/\br\b/gi,'are'],[/\b(tmrw|tmr|tmrrw|2moro|2mrw)\b/gi,'tomorrow'],[/\b(sry|soz|srry)\b/gi,'sorry'],[/\bhru\b/gi,'how are you?'],
 [/^\s*wyd\b\s*\??\s*$/i,'what are you up to?'],[/\bwyd\b/gi,'what are you up to'],[/^\s*(are )?you up\s*\??\s*$/i,'are you still up?'],[/^\s*(nite|night|nighty night|gnight|g'?night)[\s!.~]*$/i,'good night'],
 [/^\s*morning[\s!.~]*$/i,'good morning'],[/\bhmu\b/gi,'text me'],[/\bwanna\b/gi,'want to'],[/^\s*you free\b/i,'are you free']];
// 12/28 18h perspective 12: 'Next week won't work either'·'tomorrow I have to work early' were read as offering another time → a negation or 'have to' inside the match (or 'not' right before it) means no offer
const ALTE=(()=>{const R=/\b(?:next (?:week|weekend|month|time)|after (?:that|this|it|work|exams?|finals)|another (?:day|time)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tmrw)\b.{0,24}?\b(?:works?|free|good|fine|okay|ok|could|can|sound|down)\b|\b(?:free|good|down)\b.{0,12}?\b(?:next (?:week|weekend|month)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow)\b/gi,N=/\b(?:won[’']?t|can[’']?t|cannot|don[’']?t|doesn[’']?t|isn[’']?t|aren[’']?t|not|no|never|have to|has to|gotta|got to|need to|must)\b/i,B=/\b(?:not|never|isn[’']?t|aren[’']?t|no)\s+$/i,A=/^(?:[’']t|n[’']?t|not)\b/i;return{test(t){t=String(t);R.lastIndex=0;let m;while((m=R.exec(t))){if(N.test(m[0])||B.test(t.slice(Math.max(0,m.index-12),m.index))||A.test(t.slice(m.index+m[0].length)))continue;return true}return false}}})();
function nz(t){t=String(t);for(const [a,b] of NZ)t=t.replace(a,b);return t}
// 12/29 19h viewpoint 1/4: after 'please stop texting me' / 'not interested, leave me alone' the ideas were 'talk whenever you feel like it' (inviting more contact) →
// if one of their last 3 bubbles asks to stop contact (and no 'jk' after it), show only short replies that accept it.
const SCX=(typeof MaeumScoreEN!=='undefined'&&MaeumScoreEN.isStop)?MaeumScoreEN:(typeof require!=='undefined'?(()=>{try{return require('./score_en.js')}catch(_){return null}})():null);
const STOPR=["Okay, I won't text again.",'Understood. Take care.','Got it. Sorry if I made you uncomfortable.'];
function askedStop(msgs){if(!SCX||!SCX.isStop)return false;const L=msgs.filter(m=>m.who==='them').slice(-3);const i=L.map(m=>SCX.isStop(String(m.text))).lastIndexOf(true);
 return i>=0&&!L.slice(i+1).some(m=>/\bjk\b|kidding|joking/i.test(String(m.text)))}
const FRR=['Got it, thanks for being honest.','Sure, friends it is :)','No worries at all!'];
function saidFriend(msgs){if(!SCX||!SCX.isFriend)return false;const L=msgs.filter(m=>m.who==='them').slice(-3);const i=L.map(m=>SCX.isFriend(String(m.text))).lastIndexOf(true);
 return i>=0&&!L.slice(i+1).some(m=>/\bjk\b|kidding|joking/i.test(String(m.text)))}
// 12/29 19h viewpoint 4: 'my grandma passed away yesterday' got "That's amazing! Go celebrate :)" ('passed' read as passing an exam) and 'i got fired today' got generic ideas →
// if their last bubble is about a death/funeral or losing a job, show only comforting replies (no plans, no new topics).
const GRIEF=/\bpassed away\b|\bfuneral\b|\b(?:mom|dad|mother|father|grandma|grandpa|grandmother|grandfather|nana|brother|sister|aunt|uncle|friend|cousin|dog|cat)\b.{0,15}\b(?:died|passed)\b|\blost my (?:mom|dad|mother|father|grandma|grandpa|grandmother|grandfather|nana|brother|sister|aunt|uncle|best friend|friend|cousin|dog|cat)\b/i,JOBLOSS=/\b(?:got fired|been fired|was fired|got laid off|was laid off|been laid off|lost my job|got let go|was let go|been let go)\b/i;
const SENS={grief:["I'm so sorry. Take all the time you need.","That's really hard. I'm here if you need anything.",'Sending you a hug. Text me whenever you want.'],job:["Oh no, I'm sorry. Are you okay?","That's rough. Be kind to yourself tonight.","I'm here if you want to talk about it."]};
function sensKind(msgs){const lt=msgs.filter(m=>m.who==='them').slice(-1)[0];if(!lt)return null;const t=String(lt.text);if(/\?\s*\S{0,3}$/.test(t)||/\b(?:jk|kidding|movie|show|episode|game|book|character)\b/i.test(t))return null;return GRIEF.test(t)?'grief':JOBLOSS.test(t)?'job':null}
function suggest(msgs,res){if(askedStop(msgs))return STOPR.slice();const sk=sensKind(msgs);if(sk)return SENS[sk].slice();if(saidFriend(msgs))return FRR.slice();return suggest1(msgs,res)}
function suggest1(msgs,res){const them=msgs.filter(m=>m.who==='them');const s=res.score,p=res.parts||{};
 const key=msgs.map(m=>m.who[0]+m.text).join('|'),hv=h(key),pick=(a,k=0)=>a[(hv+k)%a.length];const out=[],add=t=>{if(t&&!out.includes(t)&&!BAN.test(t)&&t.length<=60)out.push(t)};
 const last0=msgs[msgs.length-1],last=last0&&Object.assign({},last0,{text:nz(last0.text)});
 if(last&&last.who==='them'&&/\?|how was|wbu|hbu|what about you|^(so |and )?what are you (up to|doing)\b/i.test(last.text) /* 12/24 09h: 'what are you up to' with no '?' (and 'wyd rn') got 'Want to pick a day…' */){const hit=(QA.find(([re])=>re.test(last.text))||[])[1];if(hit)add(pick(hit))}
 // 12/24 09h perspective 4: their last bubble is a bare link -> got only generic ideas
 if(last&&last.who==='them'&&String(last0.text).trim()==='(link)')add('Ooh, checking it out now!');
 // 12/28 perspective 4: 'busy this week, next week works!' got 'Sounds like a lot on your plate' first; 'free next week!' had no idea that takes the offer → take the offered time first
 if(last&&last.who==='them'&&!out.length&&ALTE.test(last.text)){const d=(last.text.match(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\btomorrow\b/gi)||[]).pop();add(d?`Great, ${/^tomorrow$/i.test(d)?'tomorrow':d[0].toUpperCase()+d.slice(1).toLowerCase()} it is! What time works?`:'Sounds good! Which day works best for you?')}
 // 12/28 18h perspective 12: a flat no to a time ('tomorrow won't work'·'not free next week'·'saturday doesn't work') got 'Great, tomorrow it is!' (before the fix) or an unrelated question first → one line that doesn't push and leaves the next step to them
 if(last&&last.who==='them'&&!out.length&&!/\?/.test(last.text)&&/\b(?:tomorrow|tonight|today|next week|this weekend|the weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i.test(last.text)&&/\b(?:won[’']?t work|doesn[’']?t work|does not work|not (?:really )?free|can[’']?t(?! wait)|cannot|is ?n[’']?t (?:good|great) for me|is no good|can[’']?t make it)\b/i.test(last.text))add('No worries! Just let me know when works for you.')
 if(endedByMe(msgs)){for(let k=0;out.length<3&&k<6;k++)add(pick(P.next,k));return out.slice(0,3)}
 // 12/24 viewpoint 4: 'merry christmas! what are you up to?' answered only the question → greet back after the answer
 if(out.length&&last.who==='them'){const g=REACT.find(r=>['xmas','newyear','morning','gotcong','bday'].includes(r[0])&&r[1].test(String(last.text)));if(g)add(g[2][0])}
 const re=last&&last.who==='them'&&!out.length?react(last.text):null,mode=re?re[0]:'';if(re)add(pick(re[2]));
 if(mode==='bye'||mode==='care'||mode==='sick'||mode==='later'||mode==='brb'||mode==='cold'||mode==='decline'||mode==='cya'||mode==='willcall'){for(let k=1;out.length<3&&k<6;k++)add(pick(re[2],k));if(mode==='bye')add(P.warm[1]);else if(mode==='willcall')add(P.warm[0]);else if(mode==='decline')add(P.plan[0]);else add(P.light[0]);if(out.length<3)add(P.warm[1]);return out.slice(0,3)}
 const tp=[];if(mode!=='offer'&&mode!=='drinks')for(const m of [...them].reverse()){const lt=m.text.toLowerCase();for(const [w,t] of TOPIC)if(new RegExp('\\b'+w+'(s|es|d|ing|ed)?\\b').test(lt)&&!tp.includes(t)&&topicOk(t,lt))tp.push(t)}
 // 12/24 01h viewpoint 4: after answering their invite ('want to go together this weekend?' → 'Sounds great…'), 'Any plans for the weekend?' and 'My treat next time' still came (sample chat) → 'Can't wait :)' instead.
 const invited=out.length&&last.who==='them'&&!/\b(see|send)\b.{0,8}\b(pics?|photos?|videos?|selfies?)\b|\bgo home\b/i.test(last.text)&&(PROP.test(last.text)||/\b(want to|down to|would you like to|do you want to)\b.{0,30}\b(go|grab|get|see|watch|hang|come|meet|try)\b|\bwanna\b.{0,30}\b(go|grab|get|see|watch|hang|come|meet|try)\b/i.test(last.text));
 if(tp.length&&!(invited&&['weekend','movie','food'].includes(tp[0])))add(pick(P.topic[tp[0]]));
 if(invited)add('Can\'t wait :)');
 // 12/23 22h viewpoint 4: once a day is set and agreed ('saturday works' → 'sounds great!'), don't suggest 'Want to pick a day…' again
 const rec=msgs.slice(-6),di=rec.findIndex(m=>PDAY.test(m.text)),planSet=di>=0&&rec.slice(di+1).some(m=>PAGREE.test(String(m.text).trim()));
 if(s>=70&&mode!=='offer'&&mode!=='tripgo'&&!invited)add(planSet?'Looking forward to it :)':pick(P.plan,1));
 if(s>=40&&(p['Questions to you']||0)<4)add(pick(P.ask,2));
 // 12/23 관점④: 'Let's catch up when things calm down' assumes they're busy — only offer it when their messages say so (busy/tired/later/work).
 const busy=them.some(m=>/\b(busy|tired|exhausted|sleepy|later|work|working|late|bed|sleep)\b/i.test(askFree(m.text))),LIGHT=busy?P.light:[P.light[0]]; // 01h: 'Hope you get some rest tonight' only when they sound busy/tired (sample mid chat got it first)
 if((p['Short / putting off']||0)<=-8||s<40)add(pick(LIGHT,3));
 if(s>=55)add(pick([P.warm[0],P.warm[2]],4));
 for(let k=0;out.length<3;k++)add(pick(s>=55||!busy&&k%2?P.ask:LIGHT,k+5));
 return out.slice(0,3)}
// 12/28 관점④ (same as KO): one rule for "you ended the chat" so the reply ideas (tomorrow's opener) and the note above them agree.
function endedByMe(msgs){const l=msgs&&msgs[msgs.length-1];if(!l||l.who!=='me')return false;const t=String(l.text).trim(),r=react(t);
  return !!(r&&r[0]==='bye')||/^(ok(ay)?\s|alright\s|cool\s)?(talk to|talk with|text|see|chat with|chat to)\s(you|ya|u)\s(tomorrow|tmrw|tmr|later)[\s!.:)]*$|^(ttyl|ttyt|cya tomorrow|see you tomorrow|sleep well|night night)[\s!.:)]*$/i.test(t)}
const api={suggest,BAN,P,endedByMe};if(typeof module!=='undefined')module.exports=api;else root.MaeumRepliesEN=api;
})(this);
