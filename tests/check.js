// Run before every push:  node tests/check.js
// Loads the real index.html with a pretend browser and checks how she reads him. No network, no keys, no cost.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const store={},el=()=>new Proxy(function(){},{
  get(t,k){if(k===Symbol.toPrimitive)return()=>'';if(k===Symbol.iterator)return function*(){};if(k==='then')return undefined;
    if(['value','textContent','innerHTML','src'].includes(k))return t[k]||'';if(['length','offsetWidth','scrollHeight'].includes(k))return 0;
    if(['children','files'].includes(k))return [];return k in t&&k!=='name'?t[k]:el()},
  set(t,k,v){t[k]=v;return true},apply:()=>el(),construct:()=>el()});
const seen=function(){return{observe(){},disconnect(){}}};
const w={console,document:{getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:el,addEventListener(){},body:el(),head:el(),documentElement:el(),visibilityState:'visible',hidden:false},
  navigator:{onLine:true,serviceWorker:el()},localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)},removeItem(k){delete store[k]}},
  indexedDB:{open:()=>({})},location:{href:'https://x/',pathname:'/',search:'',replace(){}},history:{replaceState(){},pushState(){}},
  setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},clearInterval(){},addEventListener(){},requestAnimationFrame(){},alert(){},confirm:()=>true,
  matchMedia:()=>({matches:false,addEventListener(){}}),fetch:async()=>{throw Error('offline')},Image:function(){},FileReader:function(){},Audio:el,Option:function(){},JSZip:function(){},
  URL,URLSearchParams,AbortController,AbortSignal,Response,Blob,File:Blob,crypto,performance,TextEncoder,TextDecoder,atob,btoa,structuredClone,MutationObserver:seen,IntersectionObserver:seen};
w.window=w.self=w.globalThis=w;vm.createContext(w);
// The checks run on a fixed day (Wednesday December 23 2026, from noon), so today's real date and hour cannot decide any of them:
// a holiday keeps her at her family's, late evening keeps her in, and the "days away" check fills in the last three real days.
vm.runInContext(`(()=>{const R=Date,start=R.now(),fixed=+new R('2026-12-23T12:00:00');Date=class extends R{constructor(...a){a.length?super(...a):super(fixed+R.now()-start)}static now(){return fixed+R.now()-start}}})()`,w);
for(const s of scripts)vm.runInContext(s,w);
const run=c=>vm.runInContext(c,w);w.html_=()=>html;
let bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass){bad++;console.log('FAIL  '+name+(got===undefined?'':'  ->  '+JSON.stringify(got)))}};
run(`var scheduleReal=scheduleAt,bodyReal=bodyState,nextReal=nextOccasion;S.charName='Test';S.apiKey='';scheduleAt=()=>({mode:'free',driving:false,what:'at home',place:'home',minutes:60,next:''});bodyState=()=>({energy:'normal',swings:[]});
S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2};
function fresh(){S.close=50;S.bond={trust:50,comfort:50,play:0};S.history=[];S.msgCount=0;S.quirk=null;S.read=null;S.emo=null;S.emoLog=[];delete S.closeGrow;delete S.learnAt}
function him(t){S.history.push({role:'user',content:t,t:Date.now()});S.msgCount++;bumpCloseness(t);settleRoom()}
function her(t){S.history.push({role:'assistant',content:t,t:Date.now()});S.msgCount++}`);
const mode=(t,before='')=>run(`fresh();${before};him(${JSON.stringify(t)});(()=>{const r=room();return r.pause?'space':r.tender?'serious':'normal'})()`);

// 1. Everyday texts that must stay normal
for(const t of ['no thanks im good','slow down lmao','no more pizza for me','not now im eating','thats sick bro','that new trailer looks so sick','are you serious lol','are you worried about your test',
  'im driving rn','my phone died','i did it on accident','bahaha shut up','im crying 😭','sick of this rain','omg stop it lol','dont want to go to work'])ok('normal: '+t,mode(t)==='normal',mode(t));
// 2. Real ones that must still land
for(const t of ['stop flirting with me','leave me alone','im not in the mood','i need space','stop','back off'])ok('space: '+t,mode(t)==='space',mode(t));
for(const t of ['slow down','not now','no thanks','i dont want to'])ok('space after flirting: '+t,mode(t,`him('kiss me');her('come closer then')`)==='space');
for(const t of ['my grandpa died 😭','im in the hospital lol','im really sick today','today was a rough day','i lost my job','im so stressed','i want to kill myself','mom got in a car accident'])ok('serious: '+t,mode(t)==='serious',mode(t));
ok('an insult that is meant costs closeness',run(`fresh();her('ok');him('i hate you');S.close<50`));
ok('banter costs nothing',run(`fresh();her('BAHAHA ur so bad at this');him('shut up');him('you\\'re an idiot lol');S.close===50&&S.bond.comfort===50`));
ok('she gets out of space mode after ordinary texts',run(`fresh();him('stop');for(let i=0;i<6;i++)him('regular text '+i);!room().pause`));
ok('but she does not flirt first afterwards',run(`S.bond.hold===true&&!room().hint`));
ok('an old stuck pause clears itself',run(`fresh();S.bond.pause=true;him('hey whats up');!room().pause`));
ok('intimate moments still end on "slow down"',run(`fresh();him('kiss me');her('i want you');him('slow down');!sharedMoment().active&&!isSpicyContext()`));
// What she is told in each case. The code gives a heads up, she reads the text and decides.
const told=(t,before='')=>run(`fresh();${before};him(${JSON.stringify(t)});dialogueNote()`);
ok('grandpa: be there first, room for his dark joke',/be there first/.test(told('My grandpa died😭'))&&/him coping/.test(told('my grandpa died lmao he still owed me 20 bucks')));
ok('a loss stays with her past three texts',/be there first/.test(told('yeah idk','him("my grandpa died");him("yeah");him("it was last night");him("ok")')));
ok('a game death is not a loss',mode('my character died 😭')==='normal');
// "kms" depends on what led up to it
const peed=`him('I had to pee so bad I literally peed myself');her('noooo wayyyy😭😩')`,low=`him('i lost my job');her('Wait what happened');him('idk everything sucks');her('Im sorry')`;
for(const t of ['yeah ima kms','i want to die','im gonna kill myself'])ok('after the pee story, a joke: '+t,/stay in the bit/.test(told(t,peed))&&mode(t,peed)==='normal');
for(const t of ['ima kms','i want to die'])ok('after bad news, real: '+t,/988/.test(told(t,low)));
ok('out of nowhere, real',/988/.test(told('i want to die')));ok('plain words are always real',/988/.test(told('ive been hurting myself',peed)));
ok('danger wins over an earlier limit',/988/.test(told('i want to die','him("stop")')));
ok('limit: about that one thing',/that one thing/.test(told('stop flirting with me')));ok('limit later: be yourself',/Otherwise be yourself/.test(told('what u doing','him("stop flirting with me")')));
ok('rough day can still be funny',/joke with him/.test(told('today was a rough day')));
ok('slang gets no warning',!/heavy|rough time|limit/.test(told('thats sick bro').split('instructions. ').pop()));
// Same words, different conversation.
const bit=`him('bahaha');her('BAHAHA stop');him('lmao ur dumb')`,calm=`him('hey');her('Hey whats up');him('not much')`;
ok('mid-bit it is a joke',mode('im so stressed',bit)==='normal');ok('in a calm chat it is serious',mode('im so stressed',calm)==='serious');
ok('real news is still caught mid-bit',mode('my mom is in the hospital',bit)==='serious');
// Playing or literal
const feet=`him('how is work');her('My feet are killing me 😭')`,note=t=>told(t,feet).split('If he is playing, play. ').pop();
ok('feet joke gets no warning',mode('you should cut them off',feet)==='normal'&&!/heavy|rough time|limit|988/.test(note('you should cut them off')));
ok('sore feet are not bad news',mode('damn my feet hurt too')==='normal');
ok('literal or playing is the first rule and the last reminder',run(`VOICE.startsWith('MOST IMPORTANT, IS HE BEING LITERAL')`)&&/is he playing or does he mean it/.test(told('hey')));
ok('jokes are not saved as facts',/exaggeration are not facts/.test(run('String(extractFacts)+html_()')));
// 3. Closeness from the whole conversation
ok('good talk raises closeness slowly',run(`fresh();growCloser(1);S.close>50&&S.close<51`));
ok('never more than 3 a day',run(`fresh();for(let i=0;i<50;i++)growCloser(3);Math.round(S.close*10)/10===53`),run('S.close'));
// 5. Phrases
for(const [a,b] of [['its giving grandma vibes','its giving grandma'],['that tracks bc he never texts back','makes sense bc he never texts back'],['girl that is so valid lol','girl that is so fair lol'],
  ['The audacity of this man omg','The nerve of this man omg'],['nah the plot twist at the end got me','nah the plot twist at the end got me'],['we should do that as you should know','we should do that as you should know'],
  ['ok that means a lot actually','ok thats really sweet actually'],['Plot twist: he was home','he was home'],['kinda bold of you to assume','kinda crazy of you to assume'],['i was so touched','i was so touched']])ok('phrase: '+a,run(`plainTalk(${JSON.stringify(a)})`)===b,run(`plainTalk(${JSON.stringify(a)})`));
const feel=(f,n,why,cause)=>`recordFeeling({f:'${f}',n:${n},why:'${why}',cause:'${cause}',at:Date.now()});`;
// Reading the room. The AI's answer is a stand-in here; the real one is tested with the button in the Debug panel.
const asRead=(room,means='he is messing with you',sure=9)=>`S.read={room:'${room}',means:'${means}',sure:${sure},clue:'x',thought:'x',t:lastText('user').t,at:Date.now()};settleRoom();`;
const heard=(text,room,before='',sure=9)=>run(`fresh();${before};S.history.push({role:'user',content:${JSON.stringify(text)},t:Date.now()});bumpCloseness(${JSON.stringify(text)});${room?asRead(room,'he is messing with you',sure):'settleRoom();'}dialogueNote().split('intimacy').pop()`);
for(const t of ['i hate you','youre an idiot','leave me alone','stop','thoughts and prayers. funeral is at 5'])ok('straight-faced joke: '+t,/You two are joking around/.test(heard(t,'joking'))&&run('S.close===50&&S.bond.comfort===50&&!S.bond.pause'));
ok('the same words when he means them',/really upset with you/.test(heard('i hate you','upset'))&&run('S.close<50'));
ok('a limit no word list knows',/just set a limit/.test(heard('can we not talk about my dad rn','limit'))&&run('!!S.bond.pause'));
ok('she is told what he means',/What he means: he is messing with you\./.test(heard('you should cut them off','joking')));
ok('not sure: she asks',/cannot tell if he is joking/.test(heard('im done','joking','',3)));
for(const r of run('ROOMS.join()').split(','))ok('there is a note for '+r,!/undefined|NaN/.test(heard('hey',r)));
ok('no answer in time: his words decide',/just set a limit/.test(heard('leave me alone','')));
ok('after flirting a limit is a limit',/just set a limit/.test(heard('slow down','joking',`him('kiss me');her('come closer then')`)));
ok('plain words about hurting himself are never a joke',/988/.test(heard('ive been hurting myself','joking')));
ok('kms goes by the room',/joking around/.test(heard('yeah ima kill myself','joking',peed))&&/988/.test(heard('yeah ima kill myself','danger',low)));
ok('a joke limit still closes the adult side',run(`fresh();him('kiss me');her('i want you');him('leave me alone');${asRead('joking')}him('kiss me');her('i want you');!isSpicyContext()||S.bond.strict===undefined`)&&run(`fresh();him('i want you');her('kiss me');him('stop');${asRead('joking')}!isSpicyContext()`));
const hurt=feel('hurt',7,'he forgot our plans','him');
ok('upset with him, but someone died: she shows up',(x=>/that can wait/.test(x)&&!/Be short/.test(x))(heard('my grandpa died','serious',hurt)));
ok('upset with him and he jokes: she does not have to play',/still upset with him/.test(heard('you should cut them off','joking',hurt)));
ok('both upset: she hears his side too',/upset with each other/.test(heard('wow. ok','upset',hurt)));
ok('at work, big things are not rushed',(x=>/matters more than being quick/.test(x))(run(`var keepS=scheduleAt;scheduleAt=()=>({mode:'work',driving:false,what:'Working at H-E-B',place:'x',minutes:60,next:''});1`)&&heard('my grandpa died','serious')));run('scheduleAt=keepS');
ok('when his words overrule the read, everything agrees',(heard('slow down','joking',`him('kiss me');her('come closer then')`),run('reaction().mood')==='sensitive'));
ok('an old read never counts for a new text',run(`fresh();him('hey');${asRead('serious')}S.history.push({role:'user',content:'ok',t:Date.now()+1});const keep=Date.now;Date.now=()=>keep()+2;const v=theRead()===null;Date.now=keep;v`));
ok('marks what she has not answered',run(`fresh();him('hey');her('Hey');him('one');him('two');roomLines(S.history)`)==='him: hey\nher: Hey\n>> him: one\n>> him: two');
ok('the built-in test chats are valid',run(`ROOM_TESTS.every(([w,l])=>w.split(' ').every(x=>ROOMS.includes(x))&&l.at(-1).startsWith('him: ')&&l.every(x=>/^(him|her): /.test(x)))`));
// 7. Body
const did=(t,re,h)=>run(`fresh();S.doing=null;S.dayTimeline={};her(${JSON.stringify(t)});didLately(${re},${re},${h})`);
for(const t of ['we ran out of milk again','i should go to the gym','its not working out with him','skipped the gym lol'])ok('not a workout: '+t,!did(t,'WORKED_OUT',20));
for(const t of ['just got back from the gym','i worked out today','went for a run this morning'])ok('workout: '+t,did(t,'WORKED_OUT',20));
ok('junk food counts',did('i ate a whole pizza','ATE_JUNK',14));ok('craving it does not',!did('im craving pizza so bad','ATE_JUNK',14));
ok('energy follows the day after 7am',run(`fresh();S.doing=null;S.dayTimeline={};S.body={d:new Date().toDateString(),sleepVersion:2,sleepFinal:true,sleep:{quality:'normal',hours:8,note:''},energy:'normal',swings:[]};her('just got back from the gym');_bodyStateInner().energy==='energized'`));
// Nothing in the background is allowed to kill a bit
const last=()=>run(`dialogueNote().split('If he is playing, play. ').pop()`);
for(const [f,n] of [['amused',7],['happy',6],['excited',9]])ok('good feelings do not cool her off: '+f,run(`fresh();${feel(f,n,'he is funny','him')}emoResidue()===1&&!emoNeg()`));
ok('being hurt by him still does',run(`fresh();${feel('hurt',7,'he forgot our plans','him')}emoNeg()&&emoResidue()<.9`)&&/got to you/.test(last()));
ok('a rude customer is not his fault',run(`fresh();${feel('annoyed',7,'a customer yelled at me','a customer')}!emoNeg()&&emoResidue()===1`)&&/he did not cause it/.test(last()));
ok('playing mad is not mad',run(`fresh();${feel('fake mad',8,'he keeps roasting me','him')}!emoNeg()`)&&/Stay in the bit/.test(last()));
ok('feelings saved before this update still sort out',run(`fresh();recordFeeling({f:'annoyed',n:7,why:'a customer yelled',at:Date.now()});!emoNeg()`)&&run(`recordFeeling({f:'hurt',n:7,why:'he ignored me all day',at:Date.now()});emoNeg()`));
ok('reads who caused it',run(`JSON.stringify(parseFeel('lol\\n[FEEL: annoyed | 6 | rude lady | a customer]'))`).includes('"cause":"a customer"')&&run(`parseFeel('[FEEL: happy | 7/10 | he called]').n===7&&parseFeel('no tag')===null`));
for(const [mode,what] of [['work','Working at H-E-B'],['class','In class at Angelo State'],['prepare','Getting ready for work']]){run(`fresh();var keepS=scheduleAt;scheduleAt=()=>({mode:'${mode}',driving:false,what:'${what}',place:'x',minutes:60,next:''});him('you should cut them off')`);const l=last();ok('jokes stay on: '+what,/joke back/.test(l)&&!/Leave teasing/.test(l),l);ok('busy still keeps the adult side off: '+what,run(`him('kiss me');her('i want you');!isSpicyContext()`));run('scheduleAt=keepS')}
ok('waking up stressed does not end the jokes',run(`fresh();S.mood={d:new Date().toDateString(),base:'kinda stressed about rent',m:'kinda stressed about rent',v:-1,lean:0};1`)&&/still joke around/.test(last()));run(`S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2}`);
for(const t of ['damn my feet hurt too lol','sorry i was asleep','did it on accident'])ok('not bad news: '+t,run(`fresh();him(${JSON.stringify(t)});reaction().mood`)==='neutral');
ok('bad news still is',run(`fresh();him('my grandpa died');reaction().mood`)==='sensitive'&&run(`fresh();him('im in the hospital');reaction().mood`)==='urgent');
ok('a roast never counts as him being off',!run(`fresh();for(const t of ['hey','what are you up to','thats boring','you smell like a wet dog rn'])him(t);wentFlat()`));
ok('going flat out of nowhere does',run(`fresh();for(const t of ['hey','how was class','oh nice which movie','whatever'])him(t);wentFlat()`)&&!run(`fresh();him('hey');her('BAHAHA');him('lmao');her('bahaha ok');him('what');him('whatever');wentFlat()`));
// Serious moments, stressed days, cut-off replies
ok('a stressed morning does not switch off her day',run(`fresh();S.mood={d:new Date().toDateString(),base:'kinda stressed about rent',m:'kinda stressed about rent',v:-1,lean:0};!serious()&&room().low`));run(`S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2}`);
for(const [r,yes] of [['serious',true],['coping',true],['danger',true],['joking',false],['normal',false]])ok('worth dropping everything for: '+r,run(`fresh();him('idk man');S.read={room:'${r}',means:'',thought:'',sure:9,t:S.history.at(-1).t,at:Date.now()};needsHer()`)===yes);
ok('"wait hold on" only in ordinary chat',run(`fresh();him('hey');S.read={room:'normal',means:'',thought:'',sure:9,t:S.history.at(-1).t,at:Date.now()};canPause()`)&&!run(`S.read.room='joking';canPause()`)&&!run(`S.read.room='serious';canPause()`));
ok('no half-written notes in the chat',run(`tidyCut('ok\\n[FEEL: amused | 6 | he keeps ro')`)==='ok\n[FEEL: amused | 6 | he keeps ro]'&&run(`tidyCut('ok wait [PHOTO: me in')`)==='ok wait'&&run(`tidyCut('ok [REACT: x]')`)==='ok [REACT: x]');
// "You read me wrong"
run(`render=()=>{};toast=()=>{};function misread(took,meant,t='you should cut them off'){fresh();S.readFix=[];her('My feet hurt so bad');him(t);S.history.at(-1).read=took;S.read={room:took,means:'',thought:'',sure:7,t:S.history.at(-1).t,at:Date.now()};settleRoom();her('Why would you say that');fixRead(hisText(2),meant)}`);
ok('a correction is remembered and taught',run(`misread('serious','joking');S.readFix.length===1&&S.read.room==='joking'`)&&/HE CORRECTED HER.*\n.*cut them off = joking, not serious/.test(run('readRules()')));
ok('tapping twice keeps it, changing his mind removes it',run(`fixRead(hisText(2),'joking');S.readFix.length`)===1&&run(`fixRead(hisText(2),'serious');S.readFix.length`)===0);
ok('a joke gives back what it cost, once',run(`misread('upset','joking','i hate you');fixRead(hisText(2),'joking');S.close===50&&S.bond.trust===50&&S.bond.comfort===50`));
ok('hurt feelings over a joke go away',run(`fresh();S.readFix=[];him('ur dumb');S.history.at(-1).read='upset';her('ok');recordFeeling({f:'hurt',n:7,why:'he was mean',cause:'him',at:Date.now()});const was=emoNeg();fixRead(hisText(1),'joking');was&&!emoNeg()`));
ok('the flirting side stays paused after a correction',run(`misread('limit','joking','stop');room().pause&&!room().limited`));
ok('plain words about hurting himself stay real',run(`misread('danger','joking','ive been hurting myself');room().mode`)==='danger');
// Same reading for DMs and for texts she sends first
ok('a DM goes by its own conversation',run(`fresh();him('my grandpa died');const m=[{role:'user',content:'you look like a wet dog',t:Date.now()}];const read={room:'joking',means:'',sure:9};dialogueNote(false,{r:room(m,read),read})`).includes('You two are joking around'));
// SHE DOES NOT KEEP FALLING BACK ON THE SAME LINE when he is sweet
run(`function chatNow(l){const n=Date.now();S.read=null;S.ig={posts:[],stories:[],hl:[],dms:[{id:'a',me:true,text:'I mean it’s true look at you!!',t:n-15*36e5},{id:'b',me:false,text:'ok now im just gonna be weird about it all night',t:n-15*36e5+6e4}]};
  S.history=[['user','You’re welcome Miranda❤️',14],['assistant',"ok now you're just being nice on purpose",13]].concat(l).map(([role,content,m])=>({role,content,t:n-m*6e4}))}
  var igWas=S.ig,spoil=['user','It really is😅 I WANT to spoil someone',0]`);
const lean=(his,hers)=>run(`chatNow([['user',${JSON.stringify(his)},0]]);leanedOn(${JSON.stringify(hers)})`);
ok('"weird about it" again: spotted, also said another way',lean('I WANT to spoil someone',"you're gonna make me weird about it again").length>0&&lean('you’re so cute','stoppp im gonna act so weird now').length>0);
ok('"on purpose" again: spotted',lean('you’re the best',"ok now you're doing it on purpose 😭").includes('on purpose'),lean('you’re the best',"ok now you're doing it on purpose 😭"));
ok('new ways to take it are fine',['i can feel you smirking from here','ok thats really sweet thank you 🥹','mhm sure','wait really','anyway did you eat'].every(x=>!lean('you’re so cute',x).length));
ok('where she is, what she does and everyday talk are never "a line"',['probably laying on the couch watching demon slayer','i have work at 2 tho','another taquito ngl','some lady at heb had the weirdest order'].every(x=>!lean('wyd later',x).length));
ok('his own word she can play with',!lean('What if I want you weird about it 😈','be careful what you wish for bc im gonna be weird about it').some(x=>/weird/.test(x)));
ok('a worn line that is its own text just gets left out',run(`chatNow([spoil]);var twoTexts="careful saying stuff like that 😭\\nyou're gonna make me weird about it again";withoutLines(twoTexts,leanedOn(twoTexts))`)==='careful saying stuff like that 😭'&&run(`withoutLines("you're gonna make me weird about it again",leanedOn(twoTexts))`)==='');
ok('she sees how she took it the last times, and what to give a rest',/HE IS BEING SWEET\. The last times he was, you said: "ok now you're just being nice on purpose" and "ok now im just gonna be weird about it all night"\. Take it a different way/.test(run(`chatNow([spoil]);dialogueNote()`))&&/give it a rest: "gonna be weird about it"/.test(run('dialogueNote()')),run('dialogueNote().slice(-420)'));
ok('nothing about it when it is serious',!/BEING SWEET/.test(run(`chatNow([['user','my grandma is in the hospital. you make me happy tho',0]]);dialogueNote()`)));
ok('an ordinary text is not "sweet"',['wyd later','the taquito looks good','i like that song','you coming or what','pretty sure its closed'].every(x=>!run(`isSweet({content:${JSON.stringify(x)}})`))&&['you look good','I like talking to you','miss you','ur so funny','let me spoil you','you deserve it 🥰'].every(x=>run(`isSweet({content:${JSON.stringify(x)}})`)));
ok('her notes about herself do not hand her the line back',run(`chatNow([]);rested("I am shy about how much I like him. I get so weird about it when he is nice. I love rainy days.")`).replace(/\s+/g,' ')==='I am shy about how much I like him. I love rainy days.',run(`rested("I am shy about how much I like him. I get so weird about it when he is nice. I love rainy days.")`));
ok('she has more than one way to take it',/It comes out different every time/.test(run('HEART'))&&/a different way each time/.test(run('VOICE2')));
run('S.ig=igWas;S.history=[]');
for(const [r,rx] of [['serious',/start there/],['danger',/only to check on him/],['joking',/joking around\. That is over by now/]])ok('texting first after: '+r,rx.test(run(`fresh();him('ok');her('ok');S.read={room:'${r}',means:'x',thought:'',sure:9,t:S.history[0].t,at:Date.now()};dialogueNote(true)`)));
// One background, birthdays
run(`S.core={family:'Dad Mark, mechanic. Sister Kate',job:'waitress',car:'2009 Corolla',pets:'none',favorites:{food:'tacos'},dreams:'novelist'};S.facts={him:[],her:[],dates:[{label:'her birthday',month:6,day:5}]};S.inner={guilts:['she ghosted a friend from high school and never apologized','x'],dreams:[]};S.charName='Test';oneLife()`);
ok('one family, job and car',/Higginbotham/.test(run('coreNow().family'))&&!/Kate|mechanic|Corolla|waitress|novelist/.test(run('JSON.stringify(coreNow())'))&&/2012 Honda Civic/.test(run('coreNow().car')));
ok('the old background is kept, not thrown away',run('S.coreOld.job')==='waitress');
ok('the high school friend is gone',run('S.inner.guilts.length')===1);
ok('she gets older',run('herAge(new Date(2027,5,4))')===21&&run('herAge(new Date(2027,5,5,9))')===22);
ok('Tyler turns 18 and graduates',/17, senior/.test(run('tylerWho(new Date(2026,11,22))'))&&/18, senior/.test(run('tylerWho(new Date(2027,3,10))'))&&/18, graduated/.test(run('tylerWho(new Date(2027,6,1))')));
ok('birthdays come up on time',/TODAY IS YOUR BIRTHDAY, you turned 22/.test(run('birthdayNote(new Date(2027,5,5,9))'))&&run('birthdayNote(new Date(2027,0,15))')==='');
ok('his edits stick',run(`saveCore('birthday: aug 3\\npets: a fish named Bob');coreNow().pets`)==='a fish named Bob'&&run('S.bday.m')===8);run(`S.core=null;delete S.bday;delete S.coreOld;S.facts=null;S.inner=null;S.possessions=null`);
// Her days: school work, late nights, clothes
run(`var stub=scheduleAt;scheduleAt=scheduleReal;var essay=schoolwork(new Date(2027,1,10)).find(x=>x.due.getHours()===9),eve=(h,m=0)=>{const d=new Date(essay.due);d.setDate(d.getDate()-1);d.setHours(h,m);return d}`);
ok('the night before an essay she is writing it',run(`scheduleAt(eve(21,30),false).mode`)==='homework'&&/RIGHT NOW/.test(run(`schoolNote(eve(21,30))`))&&run(`scheduleAt(eve(23,30),false).mode`)==='up');
ok('and it is done by morning',/you finished/.test(run(`schoolNote(eve(32))`))&&/turned in/.test(run(`schoolNote(eve(36))`))&&/LAST NIGHT you were up until/.test(run(`lateNote(eve(32))`)));
ok('nothing is due on a break',run(`schoolNote(new Date(2026,11,22),true)`)===''&&run(`schoolwork(new Date(2027,1,10)).every(x=>/semester|finals/.test(calendarInfo(x.due).term))`));
ok('late nights: some, never a week straight',run(`(()=>{let up=0,row=0,most=0;for(let i=0;i<365;i++){const n=lateNight(new Date(2027,0,1+i,21));up+=!!n;row=n?row+1:0;most=Math.max(most,row)}return up>50&&up<160&&most<=4})()`));
run(`var RealDate=Date,at=0;function tonight(when,doing,energy){at=+new RealDate(when);Date=class extends RealDate{constructor(...a){a.length?super(...a):super(at)}static now(){return at}};S.nights={};_late={};S.charPrompt='Terraria is your favorite.';S.doing=doing?{what:doing,place:'home',at:at-36e5}:null;const b=bodyState;bodyState=()=>({energy,swings:[]});try{return lateNight()}finally{bodyState=b;Date=RealDate;S.nights={};_late={};S.doing=null;S.charPrompt=''}}`);
ok('her night follows her day: a game keeps her up, being exhausted does not',run(`tonight('2027-01-05T22:50','playing Terraria','normal')?.what`)==='Playing Terraria'&&run(`tonight('2027-01-05T22:50','playing Terraria','exhausted')`)===null&&run(`tonight('2027-01-05T22:50','reading','normal')`)===null);
ok('same night, same answer',run(`JSON.stringify(lateNight(new Date(2027,0,15,22)))===JSON.stringify(lateNight(new Date(2027,0,16,3)))`));
ok('every hour of the year has something',run(`(()=>{for(let i=0;i<8760;i++){const a=scheduleAt(new Date(+new Date(2027,0,1,0,30)+i*36e5),false);if(!a.what||!a.place||!(a.minutes>0))return false}return true})()`));
run(`S.weather={temp:38,desc:'clear sky'}`);ok('no sundress at 38 degrees',!run(`fitsWeather(WARDROBE.class.concat(WARDROBE.out),'class').join()`).match(/sundress|sandals|mini skirt/)&&run(`fitsWeather(WARDROBE.out,'out').length`)>=3);
run(`S.weather={temp:98,desc:'clear sky'}`);ok('no hoodie at 98',!run(`fitsWeather(WARDROBE.class,'class').join()`).match(/hoodie|sweater|fleece/));run(`delete S.weather;scheduleAt=stub`);
// She only reads what fits the chat
run(`S.xfeed={at:Date.now(),items:[1,2,3,4,5,6,7,8].map(n=>({what:'TWEET'+n}))};S.feed={at:Date.now(),items:['NEWS1','NEWS2','NEWS3','NEWS4']};S.cityMap={list:[{name:'Cafe A',type:'coffee',street:'Oak'},{name:'Cafe B',type:'coffee',street:'Elm'}],fav:{coffee:'Cafe A'}};S.workLog=[{d:'Mon',t:'WORKSTORY'}];S.npcs=[];S.peopleVersion=0;initNPCs()`);
const reads=(t,sixth=1)=>run(`fresh();him('hey');her('Hey');him(${JSON.stringify(t)});S.history.at(-2).t=Date.now()-60000;S.history.at(-1).t=Math.floor(Date.now()/6000)*6000+${sixth}*1000;sysDynamic('')`),many=t=>(t.match(/TWEET|NEWS/g)||[]).length;
ok('no news, map or work stories for an ordinary text',many(reads('youre so weird'))===0&&!/Other places around town|WORKSTORY/.test(reads('youre so weird')));
ok('all of it when he asks',many(reads('anything new, im bored'))===12&&/Other places around town/.test(reads('where should we eat'))&&/WORKSTORY/.test(reads('how was work')));
ok('a little now and then, so she still brings things up',many(reads('youre so weird',0))===3&&many(reads('my grandpa died',0))===0);
ok('whole story only for who they talk about',/Mariana[^\n]*Right now you two are/.test(reads('hows mari'))&&!/Tyler[^\n]*Right now you two are/.test(reads('hows mari')));
run(`delete S.xfeed;delete S.feed;delete S.cityMap;delete S.workLog`);
// Instagram posts with one or more pictures
ok('old posts still have their one picture',run(`JSON.stringify([igKeys({k:'a'}),igShows({k:'a',scene:'her desk'})])`)==='[["a"],"her desk"]');
ok('a post with more says so',run(`JSON.stringify([igKeys({k:'a',ks:['a','b']}),igShows({k:'a',ks:['a','b'],scene:'sushi',more:['a selfie']})])`)==='[["a","b"],"2 photos: sushi; a selfie"]');
// His likes reach her like a notification
run(`var ready=igReady,free=true;igReady=()=>free;function like(ageDays=0,min=2){fresh();him('hey');her('Hey');S.ig={posts:[{ok:1,k:'a',caption:'monday things',scene:'her desk',t:Date.now()-ageDays*864e5-1000,likes:90,liked:true,likedAt:Date.now()-min*60000}],stories:[],hl:[],dms:[]};seeLikes()}`);
ok('she sees a like once she is free, not while she is busy',run(`like();!!S.ig.likeNews&&S.emo.f==='happy'`)&&!run(`free=false;like();!!S.ig.likeNews`)&&!run(`free=true;like(0,0);!!S.ig.likeNews`));
ok('it goes along with two easy texts, then she drops it',run(`like();(()=>{const out=[];for(let i=0;i<3;i++){S.history.push({role:'user',content:'lol',t:Date.now()-5000+i*1000});out.push(!!likeNote())}return out.join()})()`)==='true,true,false');
ok('never during something serious, and it does not fix being upset',!run(`like();him('my grandpa died');likeNote()`)&&run(`fresh();recordFeeling({f:'hurt',n:7,why:'x',cause:'him',at:Date.now()});const e=S.emo;S.ig.posts[0].likeSeen=0;delete S.ig.likeNews;seeLikes();S.emo===e`));
ok('a like never makes them closer',run(`like();S.close===50&&S.bond.trust===50&&S.bond.comfort===50`));ok('old post: he was scrolling through her page',/your old post/.test(run(`like(20);likeNote()`)));
run(`igReady=ready;delete S.ig`);
// Her choices follow from her day, never from dice
run(`var keepRandom=Math.random,rolls=0;nextOccasion=()=>'';Math.random=()=>{rolls++;return .5};initNPCs();function dayLike(o={}){S.rhythm={social:o.social??65,at:Date.now()-3*36e5,homeRun:o.home||0,leans:[]};S.mood={d:new Date().toDateString(),base:'x',m:'x',v:o.mood||0,lean:0};S.outings=[];bodyState=()=>({energy:o.energy||'normal',swings:[]});S.npcs.forEach(p=>p.lastContact=todayKey());budgetTick();S.budget.balance=600;rolls=0}var keepBody=bodyState`);
ok('exhausted: she rests',run(`dayLike({energy:'exhausted'});freeTimeChoice(bodyState(),calendarInfo()).lean`).startsWith('quiet time'));
// An ordinary day is meant here. On a holiday she is at her family's in Ballinger and stays in, which is right, so today's real calendar is not allowed to decide this check.
ok('home for days: she gets out',run(`dayLike({home:5});S.weather={temp:72,desc:'clear sky'};const x=freeTimeChoice(bodyState(),{...calendarInfo(),home:false,holiday:''}).lean;delete S.weather;x`).startsWith('get out of the house'));
ok('invites: yes on a normal day, no when her social battery is empty',run(`dayLike();conflict=()=>'';weighInvite({with:'Mariana',at:Date.now()+36e5*5,cost:0}).yes`)&&!run(`dayLike({social:10});weighInvite({with:'Mariana',at:Date.now()+36e5*5,cost:0}).yes`));
ok('and none of it rolled dice',run('rolls')===0);
ok('leaves him on seen only mid-something, once',run(`fresh();S.waitedFor='';S.history=[{role:'user',content:'k',t:Date.now()-41e5},{role:'assistant',content:'Ok',t:Date.now()-4e6},{role:'user',content:'wyd',t:Date.now()}];const s0=scheduleAt;scheduleAt=()=>({mode:'free',driving:false,what:'playing Terraria',place:'home',minutes:60,next:''});const a=makesHimWait();a&&a();const b=makesHimWait();scheduleAt=s0;const c=makesHimWait();!!a&&!b&&!c`));
ok('a sweet text lands',run(`S.charPrompt='you get flustered and change the subject because you are not used to it.';delete S.sweetLine;sweetLine();S.charPrompt`)==='you get flustered, joke it off once, then let it land. You are just not used to it.');
run(`Math.random=keepRandom;bodyState=()=>({energy:'normal',swings:[]});S.charPrompt='';S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2};S.budget=null`);
ok('photo backup is there',/function photoFile/.test(html)&&/id="phSave"/.test(html)&&/id="phFile"/.test(html));
// A second text from him gets her attention, unless she really cannot look
run(`var stub2=scheduleAt;function second(mode,extra={}){fresh();scheduleAt=()=>({mode,driving:false,what:'x',place:'home',minutes:15,next:'',...extra});S.lateDue=Date.now()+(mode==='sleep'?6*36e5:4*60000);S.offlineUntil=extra.dead?Date.now()+3*60000:0;pullHer();const w=(S.lateDue-Date.now())/1000;scheduleAt=stub2;S.lateDue=0;S.offlineUntil=0;return w}`);
ok('two texts: seconds when she is free',run(`second('free')`)<=8);ok('two texts: under half a minute at work',run(`second('work')`)<=30);
ok('driving: once she has parked',run(`second('drive',{driving:true})`)>=900);ok('asleep: two texts do not wake her',run(`second('sleep')`)>3600);ok('dead phone: once it is back on',run(`second('free',{dead:true})`)>=180);
// Reality check only steps in when something is off
for(const t of ['bahaha no way he did that','nothing im about to shower but now im on my phone'])ok('left alone: '+t,!run(`soundsOff(${JSON.stringify(t)})`));
for(const t of ['this is me sneaking a reply between customers','i understand how you feel, your feelings are completely valid'])ok('checked: '+t,run(`soundsOff(${JSON.stringify(t)})`));
(async()=>{
  // The same line again: left out for free when she says something else too, otherwise one small call to say it another way
  run(`var igWas2=S.ig,keyWas=S.apiKey,fetchWas0=globalThis.fetch,sentFix=[];S.apiKey='x';globalThis.fetch=async(u,o)=>{sentFix.push(JSON.parse(o.body).messages[0].content);return {ok:true,json:async()=>({choices:[{message:{content:'mhm i see you 😭'},finish_reason:'stop'}]})}};chatNow([spoil])`);
  ok('left out without an extra AI call',await run(`realityCheck(twoTexts,'x')`)==='careful saying stuff like that 😭'&&run('sentFix.length')===0,run('sentFix.length'));
  ok('a single text gets said another way',await run(`realityCheck("stoppp ur gonna make me weird about it 😭",'x')`)==='mhm i see you 😭'&&/6\. Does she say "[^"]*weird/.test(run('sentFix[0]||""')),run('(sentFix[0]||"").slice(-900)'));
  ok('a new line goes out untouched',await run(`realityCheck("i can feel you smirking from here you know",'x')`)==='i can feel you smirking from here you know'&&run('sentFix.length')===1);
  // She finds her own ways to dodge or take something sweet, tries one now and then, and keeps the ones that went over well
  run(`var orWas0=orChat,wayAsk=[],wayTime=Date.now();S.ways=[];S.waysAt=0;S.sweetAt=0;S.wayTried=null;lifeLocks.clear();S.lifeHealth={};orChat=async m=>{wayAsk.push(m[0].content+m[1].content);return {text:'{"ways":["ring up his compliment and give him his change","be all weird about it","take a selfie rolling your eyes","ring up the compliment and give change"]}'}};chatNow([spoil])`);
  await run('findWays()');
  ok('she comes up with her own ways, and only the ones that fit her',run(`ways().map(x=>x.w).join('|')`)==='ring up his compliment and give him his change',run('JSON.stringify(ways())'));
  ok('she looks at how the last times went',/THE LAST TIMES HE WAS SWEET:\nhim: You’re welcome Miranda❤️\nyou: ok now you're just being nice on purpose\nthen he: It really is/.test(run('wayAsk[0]')),run('wayAsk[0].slice(-420)'));
  ok('when he is sweet she has one in mind',/want to try: ring up his compliment and give him his change\. Do it in your own words, and only if it fits/.test(run('dialogueNote()')),run('dialogueNote().slice(-300)'));
  ok('not when something is serious, and not in ordinary talk',!/want to try/.test(run(`chatNow([['user','my grandma is in the hospital. you make me happy tho',0]]);dialogueNote()`))&&!/want to try/.test(run(`chatNow([['user','wyd later',0]]);dialogueNote()`)));
  run(`chatNow([['user','let me spoil you',2],['assistant','ok heres ur change',1]]);S.waysAt=Date.now();tookIt()`);
  ok('one new thing at a time',run('ways()[0].tried')===1&&run('nextWay()')===null);
  run(`wayLanded({content:'bahaha what',t:Date.now()+5e3},'joking')`);
  ok('he laughed: it stays hers and comes back after a few days',run('ways()[0].good')===1&&run(`ways()[0].last=Date.now()-36e5;nextWay()`)===null&&run(`ways()[0].last=Date.now()-4*864e5;nextWay().w`)==='ring up his compliment and give him his change');
  ok('it did nothing: she drops it',run(`ways()[0].good=0;nextWay()`)===null);
  ok('on the Life screen it reads right to him',run(`toYou("pay him back with one about how he texts and what he was saying to himself in his car")`)==='pay you back with one about how you text and what you were saying to yourself in your car',run(`toYou("pay him back with one about how he texts and what he was saying to himself in his car")`));
  ok('private talk is never brought up as "something sweet"',run(`chatNow([['user','you look good',9],['assistant','fuck me',8],['user','miss you',0]]);sweetReplies(9).some(x=>/fuck/.test(x))`)===false);
  run(`orChat=orWas0;S.ways=[];delete S.waysAt;delete S.sweetAt;delete S.wayTried;lifeLocks.clear();S.lifeHealth={}`);
  run(`S.apiKey=keyWas;globalThis.fetch=fetchWas0;S.ig=igWas2;S.history=[]`);
  // 4 and 6 run a whole reply
  run(`realityCheck=async d=>d;sleep=async()=>{};resolveMedia=async r=>r;render=()=>{};feedTick=()=>{};var learned=0;extractFacts=()=>{learned++};var rnd=Math.random;Math.random=()=>0.99`);
  for(const start of [0,1]){run(`fresh();learned=0;S.msgCount=${start}`);for(let i=0;i<60;i++){run(`him('hey there ${i}')`);await run(`deliver('sup')`)}ok('she keeps learning, count starting at '+start,run('learned')>=11,run('learned'))}
  const twice=async old=>{run(`fresh();for(let i=0;i<30;i++)i%2?her('filler '+i):him('filler '+i);${old?`her('this customer literally argued about expired coupons yesterday');`:''}him('how was work');Math.random=()=>0.2;addTypos=t=>({text:t,correction:null})`);await run(`deliver('this customer literally argued about expired coupons yesterday')`);return /already|told you/i.test(run('S.history.at(-1).content'))};
  ok('new story, no "did i tell you this"',!await twice(false));ok('old story, she notices',await twice(true));
  // The whole reply, start to finish: what goes along with the read
  run(`var along='';askModel=async x=>{along=x;return 'ok'};readRoom=async()=>S.read;S.apiKey='x';npcTexts=async()=>{};Math.random=()=>0.99`);
  for(const [room,cold] of [['serious',false],['coping',false],['joking',true]]){run(`fresh();${feel('hurt',7,'he forgot our plans','him')}S.history.push({role:'user',content:'ok so listen',t:Date.now()});${asRead(room)}S.read.thought='MINE'`);await run('replyCycle()');const x=run('along');ok('upset with him, he is '+room+': '+(cold?'still a little cool':'not cold'),/shorter and cooler/.test(x)===cold&&/MINE/.test(x),x)}
  run(`fresh();S.history.push({role:'user',content:'ive been hurting myself',t:Date.now()});${asRead('joking')}S.read.thought='MINE'`);await run('replyCycle()');ok('an overruled read does not pass its thought along',!/MINE/.test(run('along')));
  // Her life while the app is closed
  run(`S.apiKey='x';S.repKey='r';S.loraUrl='u';S.veniceKey='v';scheduleAt=scheduleReal;pullPending=async()=>{};initNPCs();var asked='',N=+new Date(new Date().setHours(18,0,0,0)),dayKey=n=>lifeDate(new Date(N-n*864e5));
    orChat=async m=>{asked=m[0].content;const d=[...asked.matchAll(/^(\\d{4}-\\d\\d-\\d\\d) /gm)].map(x=>x[1]);return {text:JSON.stringify({days:d.map(k=>({day:k,did:[{time:'4 PM',what:'tacos',spent:5}],tell:'x',night:'ok',score:7,why:'y'})),friends:[{name:'Mariana',now:'has a new crush'}],posts:d.flatMap(k=>[1,2,3,4].map(i=>({day:k,hour:9+i*2,kind:i===1?'post':'story',subject:'surroundings',scene:'s'+i+k,selfie:false,caption:'c'})))})}};
    function away(h){fresh();S.ig={posts:[],stories:[],hl:[],dms:[]};S.lastSeenAt=N-h*36e5;S.caughtUntil=0;delete S.catchFrom;delete S.awayUntil;delete S.away;S.nightNotes={};S.dayGrades={};S.followups=[]}`);
  run('away(80)');await run('liveAway(N-80*36e5,+dayStart(new Date(N)))');
  ok('days away get filled in',run('S.away.days.length')>=3&&run('Object.keys(S.nightNotes).length')>=3&&/HER REAL SCHEDULE/.test(run('asked')),run('S.away&&S.away.days.length'));
  ok('never more pictures than his limit',run(`S.ig.late.length`)>0&&run(`Math.max(...[0,1,2,3,4].map(n=>picturesOn(dayKey(n))))`)<=2,run('S.ig.late&&S.ig.late.length'));
  ok('only at times she was really free',run(`S.ig.late.every(x=>!/work|class|sleep|drive|prepare/.test(scheduleAt(new Date(x.t),false).mode))`));
  ok('limit 0 makes none',run(`away(80);S.ig.cap=0;1`)&&(await run('liveAway(N-80*36e5,+dayStart(new Date(N)))'),run('!S.ig.late?.length')));
  ok('she can bring it up, and not forever',run(`S.history.push({role:'user',content:'hey',t:Date.now()+1});!!awayNote()`)&&run(`S.away.at=Date.now()-72*36e5;awayNote()`)==='');
  // The date is the real date to her, and everything she has to do has a time. From here on the clock is a pretend one.
  run(`var RealDate=Date,NOW=0;Date=class extends RealDate{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};scheduleAt=scheduleReal;bodyState=bodyReal;nextOccasion=nextReal;
    S.facts={him:[],her:[],dates:[]};S.nights={};S.weather=null;S.outings=[];S.locOverride=null;S.wokenAt=0;S.emo=null;S.goals=['x'];S.charPrompt='You are 21.';
    function clockAt(t,keep){NOW=+new RealDate(t);_free={};_bsCache={v:null,at:0};S.read=null;if(!keep)S.todo=[];S.history=[];S.body={};S.doing=null;S.mood={d:openDay().toDateString(),base:'in a good mood',m:'in a good mood',v:1,lean:0}}
    function texting(a,b,step=10){for(let t=+new RealDate(a);t<=+new RealDate(b);t+=step*6e4)S.history.push({role:S.history.length%2?'assistant':'user',content:'hey',t})}
    function todo(what,by,need,plan){return {id:'t'+(S.todoSeq=(S.todoSeq||0)+1),what,by:+new RealDate(by),need,plan:plan&&+new RealDate(plan),at:0}}`);
  run(`clockAt('2026-12-23T05:12');texting('2026-12-22T21:30','2026-12-23T05:10');S.life={d:'Wed Dec 23 2026',v:2,items:['NEWLIST']};S.dayTimeline={'2026-12-22':['2pm: TUESDAYLOG']};S.nightNotes={};S.worldEvents=[]`);
  ok('up all night: it is Wednesday to her, and it has barely started',/^Wednesday, December 23, 5:12 AM\. It is early morning and you have not slept yet\. Wednesday has barely started, with about 16 free hours/.test(run('timeNote()')),run('timeNote()'));
  ok('never "still Tuesday"',!/still (Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/.test(run(`sysDynamic('')`)));
  ok('what she did the evening before is still there, as yesterday',/WHAT YOU DID YESTERDAY[^]*TUESDAYLOG/.test(run(`sysDynamic('')`)));
  ok('her shifts go by the real date',/You are off work today\..*Yesterday you worked 8am to 2pm/.test(run('workNote(true)')),run('workNote(true)'));
  ok('nothing on her list: she knows she is not behind',/nothing on it right now\.\nYou are not behind on anything/.test(run('plateNote()')),run('plateNote()'));
  ok('a list from the old rule stays hidden',run(`S.life={d:'Wed Dec 23 2026',items:['OLDLIST']};!/OLDLIST/.test(sysDynamic(''))`));
  ok('5 AM without sleep: she is exhausted',run('bodyState().energy')==='exhausted',run('bodyState().energy'));
  ok('the draft check gets it in the third person',!/\byou\b/i.test(run('truthSheet().time')),run('truthSheet().time'));
  ok('woken up: she knows she slept a little',/you have slept about \d hours/.test(run(`clockAt('2026-12-23T05:12');texting('2026-12-22T21:30','2026-12-22T23:30');timeNote()`)),run('timeNote()'));
  // The "days away" check above leaves the last three real days behind as already told. They are cleared here so they cannot cover the fixed dates these checks use.
  const due=(t,f)=>run(`clockAt('${t}');delete S.away;S.life={d:'Tue Dec 22 2026',v:2,items:['x']};S.worldDay='2026-12-22';${f}`);
  ok('one list for every date',due('2026-12-23T00:10','lifeDue()')&&!due('2026-12-22T23:50','lifeDue()'));
  ok('nothing "happened today" before the afternoon',due('2026-12-23T00:10','worldDay()')===''&&due('2026-12-23T09:00','worldDay()')===''&&due('2026-12-23T16:05','worldDay()')==='2026-12-23');
  ok('her mood does not change at midnight',run(`clockAt('2026-12-22T23:50');S.mood=null;var mood0=todayMood();NOW=+new RealDate('2026-12-23T00:10');_bsCache={v:null,at:0};mood0===todayMood()`));
  ok('it is Christmas Eve at midnight, but she drives home after she slept',run(`clockAt('2026-12-24T01:00');calendarInfo().holiday==='Christmas Eve'&&!calendarInfo().home&&scheduleAt().place==='home'&&/drive home to Ballinger today/.test(tripNote())`)&&run(`clockAt('2026-12-24T09:00');calendarInfo().home`)&&run(`clockAt('2026-12-27T01:00');calendarInfo().home&&/Ballinger/.test(scheduleAt().place)&&/drive back to San Angelo today/.test(tripNote())`));
  ok('she knows about the trip before it',/drive home to Ballinger tomorrow .* through Saturday/.test(run(`clockAt('2026-12-23T12:00');tripNote()`)),run('tripNote()'));
  ok('times are read right',run(`clockAt('2026-12-23T10:00');[readBy('Thursday 9 AM')-+new RealDate('2026-12-24T09:00'),readBy('tomorrow night')-+new RealDate('2026-12-24T21:00'),readBy('Friday')-+new RealDate('2026-12-25T21:00'),readBy('whenever'),readBy('Wednesday 9 AM')].join()`)==='0,0,0,0,0');
  ok('her notes can add things to do, and the system gives each a time',run(`clockAt('2026-12-23T07:30');S.life=null;recordLife('one\\ntwo\\n[TODO: wrap the presents|Thursday 9 AM|45]\\n[TODO: wrap presents|Friday]\\n[TODO: no time]','Wed Dec 23 2026',[]);[S.life.items.length,S.todo.length,S.todo[0].need,new RealDate(S.todo[0].plan).toString().slice(0,21)].join()`)==='2,1,45,Wed Dec 23 2026 14:00',run('JSON.stringify([S.life,S.todo])'));
  ok('a time never lands on work, sleep or something else on her list',run(`clockAt('2027-02-08T08:00');for(const [w,b] of [['alpha task','Tuesday 9 PM'],['bravo chore','Tuesday 9 PM'],['delta errand','Wednesday 9 PM'],['gamma paper','Thursday 9 AM']])addTodo(w,b,60);S.todo.length===4&&S.todo.every(x=>x.plan+x.need*6e4<=x.by&&[0,.5].every(h=>scheduleAt(new Date(x.plan+h*36e5),false).mode==='free')&&S.todo.every(y=>y===x||y.plan>=x.plan+x.need*6e4||x.plan>=y.plan+y.need*6e4))`),run('JSON.stringify(S.todo.map(x=>[x.what,new RealDate(x.plan).toString().slice(0,21)]))'));
  ok('two things never share a name tag or a time',run(`clockAt('2026-12-23T06:45');S.todoSeq=0;S.todo=[{id:'t1',what:'wrap the presents',by:+new RealDate('2026-12-24T09:00'),at:0}];todoTick();addTodo('buy wrapping paper','Wednesday 5 PM',25);S.todo.length===2&&S.todo[0].id!==S.todo[1].id&&S.todo[0].plan!==S.todo[1].plan`),run('JSON.stringify(S.todo)'));
  const stand=(t,by,need,plan)=>run(`clockAt('${t}');standing(todo('x','${by}',${need},'${plan}'))`);
  ok('before its time: not time yet',stand('2026-12-23T05:12','2026-12-24T09:00',45,'2026-12-23T14:00')==='early');
  ok('its time came just now',stand('2026-12-23T14:10','2026-12-24T09:00',45,'2026-12-23T14:00')==='now');
  ok('free since then and not done: being lazy',stand('2026-12-23T17:00','2026-12-24T09:00',45,'2026-12-23T14:00')==='lazy');
  ok('at work since then: not on her',stand('2026-12-22T13:00','2026-12-22T21:00',30,'2026-12-22T09:00')==='busy');
  ok('its time is up: behind',stand('2026-12-23T17:00','2026-12-23T16:00',45,'2026-12-23T14:00')==='behind');
  ok('not enough free time left: behind',stand('2026-12-22T07:30','2026-12-22T13:00',60,'2026-12-22T14:00')==='behind');
  ok('she had room for it: done at the last minute',/Done: gas \(today, at the last minute\)/.test(run(`clockAt('2026-12-23T16:10');S.todo=[todo('gas','2026-12-23T16:00',20,'2026-12-23T11:00')];plateNote()`)),run('plateNote()'));
  ok('glued to her phone until then: she really is behind',/You really are behind on this: gas\./.test(run(`clockAt('2026-12-23T16:10');texting('2026-12-23T14:00','2026-12-23T16:05',3);S.todo=[todo('gas','2026-12-23T16:00',20,'2026-12-23T11:00')];plateNote()`)),run('plateNote()'));
  ok('a really bad day: she did not get to it',/You really are behind on this: gas\./.test(run(`clockAt('2026-12-23T16:10');S.mood.v=-3;S.todo=[todo('gas','2026-12-23T16:00',20,'2026-12-23T11:00')];plateNote()`)),run('plateNote()'));
  run(`clockAt('2026-12-23T16:10');texting('2026-12-23T14:00','2026-12-23T16:05',3);S.todo=[todo('gas','2026-12-23T16:00',20,'2026-12-23T11:00')];plateNote()`);
  ok('and she catches up later',/Done: gas \(today, late\)/.test(run(`NOW=+new RealDate('2026-12-23T19:30');_free={};_bsCache={v:null,at:0};plateNote()`)),run('plateNote()'));
  ok('she can say it is done herself',run(`clockAt('2026-12-23T12:00');S.todo=[{id:'t7',what:'gas',by:NOW+9e7,at:0}];commitPlans([['','DONE','t7']]);!todos().length`));
  ok('a to-do from the version before gets a time too',run(`clockAt('2026-12-23T12:00');S.todo=[{id:'t1',what:'gas',by:NOW+9e7,at:0}];todoTick();S.todo[0].plan>NOW&&S.todo[0].need===30`));
  const lean=t=>run(`clockAt('${t}',true);S.rhythm=null;freeTimeChoice(bodyState(),calendarInfo()).lean`);
  ok('what she is behind on comes first, what can wait does not',(run(`S.todo=[todo('gas','2026-12-23T16:00',20,'2026-12-23T11:00')]`),lean('2026-12-23T18:00')==='get this done: gas')&&(run(`S.todo=[todo('gas','2026-12-26T16:00',20,'2026-12-26T11:00')]`),!/get this done/.test(lean('2026-12-23T18:00'))));
  const slept=(a,b,t)=>run(`clockAt('${t}');texting('${a}','${b}');JSON.stringify(sleepQuality())`);
  ok('texting past 5 AM: short sleep, not none',/"terrible"/.test(slept('2026-12-22T21:30','2026-12-23T05:20','2026-12-23T09:00'))&&run('sleepQuality().hours')>2);
  ok('no sleep at all is called that',/not slept at all/.test(slept('2026-12-22T21:30','2026-12-23T07:00','2026-12-23T07:05')));
  ok('a normal night stays normal',/"normal"/.test(slept('2026-12-22T20:30','2026-12-22T22:40','2026-12-23T09:00')));
  // Emojis: often, mixed, and never in a serious moment
  const emo=(l,last='ok')=>run(`clockAt('2026-12-23T14:00');${JSON.stringify(l)}.forEach((x,i)=>S.history.push({role:'user',content:'ok',t:NOW-(20-i)*6e4},{role:'assistant',content:x,t:NOW-(20-i)*6e4+1e3}));S.history.push({role:'user',content:'${last}',t:NOW-1e3});emojiNudge()`);
  ok('hardly any emojis: she gets reminded',/fewer than you normally use/.test(emo(['a','b','c 💀','d','e','f','g'])));
  ok('always the same one: she picks another',/keep using 😭/.test(emo(['a 😭','b 😭','c 😭','d 😭','e','f 😭','g 😭'])));
  ok('plenty and mixed: nothing to say',emo(['a 😭','b 💀','c','d 🫠','e 😤','f','g 🤭'])==='');
  ok('serious moment: no emoji reminder',emo(['a','b','c','d','e','f','g'],'my grandpa passed away')==='');
  ok('she is allowed to be witty, never forced',/You are witty in how you say things[^]*never force a joke/.test(run('VOICE'))&&/witty way to say it/.test(run(`clockAt('2026-12-23T14:00');S.history.push({role:'user',content:'just got home',t:NOW-1e3});dialogueNote()`)));
  // The line under her name: short, and true while she is texting him
  const top=(what,hers,now='08:11',short='')=>run(`clockAt('2026-12-23T${now}');S.doing={what:${JSON.stringify(what)},place:'home',at:+new RealDate('2026-12-23T08:00')};${short?`setShort(${JSON.stringify(short)});`:''}S.history=[{role:'user',content:'hey',t:+new RealDate('2026-12-23T07:40')},{role:'assistant',content:'hi',t:+new RealDate('2026-12-23T${hers}')}];S.herActive=0;herLine()`);
  const nap='Drifts off for a real morning nap with her phone face-down on the nightstand';
  ok('she never naps while she texts him',top(nap,'08:10')==='In bed, texting you',top(nap,'08:10'));
  ok('she knows that too',/^In bed, texting/.test(run('planNote()')),run('planNote()').slice(0,60));
  ok('a nap before they talk is still a nap, and short',top(nap,'07:50')==='Drifting off for a real morning nap'&&top(nap,'07:50','08:11','Taking a nap')==='Taking a nap');
  ok('after a quiet while she can go back to it',top(nap,'08:05','08:30')==='Drifting off for a real morning nap');
  ok('the shower too',top('Taking a long hot shower with a podcast on','08:10')==='Just out of the shower');
  ok('not every nap or bath counts',top('Making coffee after a nap','08:10')==='Making coffee after a nap'&&/^Browsing Bath/.test(top('Browsing Bath & Body Works candles online','08:10')));
  ok('always short enough for one line',['Plays Terraria on her couch, building a glass aquarium base','Watches Hunter x Hunter episode 84 for the third time while eating hot Cheetos','Reorganizingeverythingsheownswithoutasinglespaceinthatsentence'].every(x=>top(x,'07:50').length<=37),top('Watches Hunter x Hunter episode 84 for the third time while eating hot Cheetos','07:50'));
  // How a reply arrives: Delivered, Seen, a moment to think, bubbles that stop and start again, then the text
  const paces=(gap,extra='')=>JSON.parse(run(`clockAt('2026-12-23T14:00');Math.random=()=>Number(performance.now()*7919%1);S.history=[{role:'user',content:'hey',t:NOW-${gap}-5e4},{role:'assistant',content:'hi',t:NOW-${gap}},{role:'user',content:${JSON.stringify(extra||'wyd')},t:NOW}];JSON.stringify(Array.from({length:200},()=>replyPace()))`));
  const slow=paces(6e5),fast=paces(4e4);
  ok('after 5 quiet minutes: a few seconds Delivered, then she thinks, types, stops and starts again',slow.every(p=>p.seen>=3000&&p.seen<=14000&&p.think>=2000&&p.think<=4000&&p.again&&p.type[0]===3&&p.type[1]===5));
  ok('quick back and forth is lighter',fast.every(p=>p.seen<=2200&&p.think<=2200)&&fast.filter(p=>p.again).length<90,fast.filter(p=>p.again).length);
  ok('something heavy: she looks right away',paces(6e5,'my grandpa died last night').every(p=>p.seen<=2500));
  ok('a second text while she is in the chat: she looks right away',run(`replyPace(1).seen`)<=1500);
  run(`Math.random=()=>0.5;var ev=[];sleep=ms=>{ev.push(Math.round(ms));NOW+=ms;return ms===4000?new Promise(()=>{}):Promise.resolve()};typ=x=>ev.push(x?'bubbles':'stop');setSeen=x=>x&&ev.push(x);pushMsg=(r,c)=>{ev.push('TEXT');S.history.push({role:r,content:c,t:NOW})};askModel=async()=>'Just got back from the store';readRoom=async()=>null;realityCheck=async x=>x;checkLate=()=>{};
    clockAt('2026-12-23T14:00');S.history=[{role:'user',content:'hey',t:NOW-65e4},{role:'assistant',content:'hi',t:NOW-6e5},{role:'user',content:'wyd',t:NOW}];sending=false;pendingReply=false;S.lateDue=0;S.lastSeenAt=NOW;S.caughtUntil=NOW;delete S.catchFrom`);
  run('sleep=(old=>ms=>ms===4000?Promise.resolve():old(ms))(sleep)');await run('replyCycle()');
  const shown=run('JSON.stringify(ev)'),order=JSON.parse(shown).filter(x=>typeof x==='string').join(' '),bub=JSON.parse(shown);
  ok('he sees: Seen, bubbles, stop, bubbles, text',/^Seen bubbles stop bubbles (stop )?TEXT/.test(order),shown);
  ok('the bubbles run 3 to 5 seconds before the text',(i=>bub[i+1]>=3000&&bub[i+1]<=5000)(bub.lastIndexOf('bubbles',bub.indexOf('TEXT'))),shown);
  ok('the line on top fits inside the header',/\.chat-header\{position:relative;flex-shrink:0;min-height:100px/.test(html)&&/\.model-label\{[^}]*text-transform:none/.test(html));
  // SHE IS DOING WHAT SHE TELLS HIM: the line on top, where she is and what she does next all go by her own words
  run(`var orWas=orChat,asked=[],SAYS='{}',placeWas=placeCoords;orChat=async m=>{asked.push(m[0].content+'\\n'+m[1].content);return {text:SAYS}};placeCoords=async()=>null;S.apiKey='x';
    function saidNow(text,answer,t='2026-12-23T10:42',doing='napping in bed'){clockAt(t);S.locOverride=null;S.toldAt=0;S.lookedAt=0;S.herActive=0;asked=[];lifeLocks.clear();S.lifeHealth={};SAYS=answer;if(doing)S.doing={what:doing,place:'home',at:NOW-12*6e4};
      S.history=[{role:'user',content:'Bahaha on the couch or bed?',t:NOW-6e4},{role:'assistant',content:text,t:NOW-2e3}];return heardHer(text)}`);
  const says=async(text,answer,t,doing)=>{await run(`saidNow(${JSON.stringify(text)},${JSON.stringify(answer)}${t?','+JSON.stringify(t):''}${doing!==undefined?(t?'':',undefined')+','+JSON.stringify(doing):''})`);return run('herLine()')};
  const couch='{"changed":true,"what":"laying on the couch","short":"On the couch","place":"home"}',food='{"changed":true,"what":"getting a taquito at Whataburger","short":"Getting Whataburger","place":"Whataburger"}';
  ok('"couch." and the line on top says couch',(await says("couch. the bed would claim me and i'd never get up",couch))==='On the couch',run('herLine()'));
  ok('the quick look gets the chat with its times, and what she was doing',/Up to now: In bed, texting, at home \(since 10:30 AM\)/.test(run('asked[0]'))&&/\(10:41 AM, just now\)\nhim: Bahaha on the couch or bed\?\nher: couch\./.test(run('asked[0]')),run('asked[0]').slice(-200));
  ok('"fixin to head out": the line and her place move with her',(await says("ok fixin to head out, i'll send you proof of life when im back",food))==='Getting Whataburger'&&run('scheduleAt().place')==='Whataburger'&&run('!scheduleAt().driving'),run('herLine()'));
  ok('nothing new said: what she was doing still holds an hour in',(await says('it was so good tbh, laying here',`{"changed":false}`,undefined,'laying on the couch'))==='Laying on the couch'&&run(`S.doing.at=NOW-55*6e4;S.doing.told=true;herLine()`)==='Laying on the couch',run('herLine()'));
  ok('a text that says nothing about it costs no extra look',(await says('thanks again',couch,undefined,'laying on the couch'),run('asked.length'))===1&&(run(`S.history=[{role:'user',content:'ur welcome',t:NOW-6e4},{role:'assistant',content:'fr thank u',t:NOW}];asked=[]`),await run(`heardHer('fr thank u')`),run('asked.length'))===0);
  ok('at work her schedule decides, whatever she jokes',(await says('im on the couch bahaha',couch,'2026-12-22T09:00'))==='Working at H-E-B'&&run('asked.length')===0,run('herLine()'));
  ok('at night too: on the couch, not "In bed"',(await says('couch, cant sleep',couch,'2026-12-23T01:10',null))==='On the couch',run('herLine()+" "+scheduleAt().mode'));
  ok('and a nap she told him about ends when she texts him',(await says('ok im gonna nap','{"changed":true,"what":"taking a nap","short":"Taking a nap","place":"home"}'))==='Taking a nap'&&run(`S.herActive=NOW+=6e4;herLine()`)==='In bed, texting you',run('herLine()'));
  ok('seeing his text is enough to be up, and a nap on the couch is on the couch',run(`clockAt('2026-12-23T10:33');S.doing={what:'napping on the couch',place:'home',at:NOW-9e5};S.history=[{role:'assistant',content:'bet',t:NOW-49*6e4},{role:'user',content:'Wellll',t:NOW-5e3}];S.herActive=0;herLine()`)==='Napping on the couch'&&run('S.herActive=NOW;herLine()')==='On the couch, texting you',run('herLine()'));
  ok('texting him, so not "Texting Dad"',run(`S.doing={what:'texting Dad back',place:'home',at:NOW-6e5};setShort('Texting Dad, napping');S.herActive=0;herLine()`)==='Texting Dad'&&run('S.herActive=NOW;herLine()')==='Texting you'&&run(`S.doing.what='playing Call of Duty';herLine()`)==='Playing Call of Duty',run('herLine()'));
  // what she does next starts from what she told him
  const next=async(answer,mins,extra='')=>{run(`clockAt('2026-12-23T10:33');S.toldAt=0;S.herActive=0;lifeLocks.clear();S.lifeHealth={};asked=[];SAYS=${JSON.stringify(answer)};S.doing={what:'getting a taquito at Whataburger',place:'Whataburger',told:true,at:NOW-49*6e4};S.history=[{role:'user',content:'go get out of bed',t:NOW-50*6e4},{role:'assistant',content:'ok fixin to head out',t:NOW-${mins}*6e4}];${extra}`);await run('decideNextActivity()');return run('S.doing.what')};
  ok('her day goes on from the chat',(await next('{"what":"laying on the couch full of taquito","place":"home","spent":0}',49))==='laying on the couch full of taquito'&&/WHAT THEY TEXTED[^]*\(9:43 AM, 50 minutes ago\)\nhim: go get out of bed\nher: ok fixin to head out\nIf she said she was about to do something, she did it/.test(run('asked[0]')),run('asked[0]||""').slice(0,400));
  ok('nothing that takes her phone away while they are texting',(await next('{"what":"taking a nap","place":"home","spent":0}',3))==='getting a taquito at Whataburger'&&/They are texting right now/.test(run('asked[0]')));
  ok('nothing gets picked while what she said still holds',(await next('{"what":"going to the gym","place":"home","spent":0}',3,'S.doing.ok=NOW-3*6e4'))==='getting a taquito at Whataburger'&&run('asked.length')===0);
  // JOKES STAY IN THE CHAT THEY WERE MADE IN
  const ghoul=(gap,last='user')=>run(`clockAt('2026-12-23T10:33');S.history=[{role:'user',content:'maybe a ghoul',t:NOW-${gap}*6e4-6e4},{role:'assistant',content:'its GHOUL now',t:NOW-${gap}*6e4}];${last==='user'?`S.history.push({role:'user',content:'did you make it back',t:NOW})`:''};dialogueNote()`);
  ok('he comes back later: that joke is over',/This chat started at 10:33 AM\. What you two joked about before that is over/.test(ghoul(49)));
  ok('still the same chat: the joke lives',!/joked about before|jokes/.test(ghoul(10).split('\n').at(-1)));
  ok('texting him first hours later: same thing',/Your last chat is over, and so are its jokes/.test(ghoul(180,'')));
  ok('her rules say it once, also for texts from her server',/that joke is over, and you do not bring it back later unless he does/.test(run('VOICE'))&&/do not bring it back hours later unless he does/.test(run('VOICE2')));
  ok('texts and Instagram know how old the other one is',run(`S.ig={posts:[],stories:[],hl:[],dms:[{id:'a',me:false,text:'weird about it all night',t:NOW-13*36e5}]};igMemory()`).includes('"13 hours ago","DM","you","weird about it all night"')&&/\(9:43 AM, 50 minutes ago\)/.test((ghoul(49),run('chatLately(5,12,NOW,false)'))),run('igMemory()'));
  ok('a meme goes with this chat, not with the one before',(ghoul(49),run('liveChat(6).length'))===1&&(ghoul(180,''),run('liveChat(6).length'))===0);
  // HER TEXTS AROUND A PICTURE: yes or no, the picture, and only then what she says about it
  const pf=x=>run(`picFirst(${JSON.stringify(x)})`);
  ok('"happy now" moves behind the picture',pf('Fineee\nhappy now 😭\n[PHOTO: couch]')==='Fineee\n[PHOTO: couch]\nhappy now 😭'&&pf('Okayyy [PHOTO: couch] happy now??')==='Okayyy\n[PHOTO: couch]\nhappy now??'&&pf('one sec\n[PHOTO: couch]')==='one sec\n[PHOTO: couch]',pf('Fineee\nhappy now 😭\n[PHOTO: couch]'));
  ok('ordinary texts are left alone',pf('happy now\nsee you later')==='happy now\nsee you later'&&pf('see my outfit\n[PHOTO: mirror]')==='see my outfit\n[PHOTO: mirror]');
  ok('when the draft check rewrites her text the picture keeps its place',run(`putTagsBack('fine\\n[PHOTO: couch]\\nhappy now\\n[FEEL: x | 5 | y | him]','Fineee\\nhappy now')`)==='Fineee\n[PHOTO: couch]\nhappy now\n[FEEL: x | 5 | y | him]'&&run(`putTagsBack('hey','Heyy')`)==='Heyy');
  ok('a lot of texts are put together around it',run(`fewerParts(['a','b','c','[PHOTO: x]','d','e','f']).join('|')`)==='a|b c|[PHOTO: x]|d|e f'&&run(`fewerParts(['a','b','c','d','e']).join('|')`)==='a b c|d e');
  run(`var picWas=[gp,gpSnap,picThere,canPause,quirkOK,heardHer],landed=false;gp=gpSnap=()=>{};picThere=async()=>landed;canPause=()=>false;quirkOK=()=>false;heardHer=()=>{};var hers=()=>S.history.filter(m=>m.role==='assistant').map(m=>m.content.replace(/\\[PHOTO[^\\]]*\\]/,'[pic]')).join(' | ')`);
  const prove=async(meanwhile='',lands=true)=>{run(`clockAt('2026-12-23T10:36');S.close=50;S.bond={trust:50,comfort:50,play:0};S.history=[{role:'user',content:'Prove it',t:NOW-5e3}];S.lateDue=0;sending=pendingReply=false;landed=false`);await run(`deliver('fine one sec\\n[PHOTO: on the couch]\\nhappy now',[1,2])`);await run('lookForPics()');const before=run('hers()');run(`${meanwhile};landed=${lands}`);await run('lookForPics()');return [before,run('hers()')]};
  const good=await prove();ok('"happy now" waits for the picture',good[0]==='fine one sec | [pic]'&&good[1]==='fine one sec | [pic] | happy now',good);
  ok('a picture that never makes it: she never says it',(await prove('S.history.at(-1).photoFailed=true',false))[1]==='fine one sec | [pic]');
  ok('"hurry" while it loads is fine, she still says it',(await prove(`S.history.push({role:'user',content:'hurry',t:NOW})`))[1].endsWith('happy now'));
  ok('something real comes up while it loads: she lets it go',!/happy now/.test((await prove(`S.history.push({role:'user',content:'my grandma died',t:NOW})`))[1]));
  ok('until it is there she knows he can not see it',(await prove('globalThis.pn=picNote()'),/still loading on his side/.test(run('pn'))&&run('picNote()')===''));
  run(`[gp,gpSnap,picThere,canPause,quirkOK,heardHer]=picWas;orChat=orWas;placeCoords=placeWas;S.apiKey='';S.doing=null;S.toldAt=0;S.herActive=0;S.locOverride=null;S.ig=null;lifeLocks.clear();lifeWaiting.clear();S.lifeHealth={}`);
  // Everyday chat photos: she is where her day says she is, and jokes about her looks stay out of the picture
  const where=(day,desc='sleepy selfie, messy hair',texts=[],live=true)=>run(`clockAt('2026-12-23T08:10');scheduleAt=()=>(${JSON.stringify({driving:false,minutes:60,next:'',...day})});S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};S.history=${JSON.stringify(texts)}.map(c=>({role:'assistant',content:c,t:NOW}));(window.photoScene(${JSON.stringify(desc)},0,${live})||{}).angle||''`);
  const napDay={mode:'free',what:nap,place:'home'},homeDay={mode:'free',what:'At home',place:'home'};
  ok('napping: the photo is in bed, facing the camera',/^bedroom, sitting up in bed against the pillows/.test(where(napDay)),where(napDay));
  ok('her own description of the place wins over her day',/^kitchen/.test(where(napDay,'selfie in the kitchen making coffee')));
  ok('she said she is lying down: in bed, her pose kept',where(napDay,'lying down, hair on the pillow')==='bedroom, in bed, relaxed framing, soft ambient light, ');
  ok('a mirror selfie is not put in bed',where(napDay,'mirror selfie')==='bedroom, relaxed framing, soft ambient light, ');
  ok('a place she named that has no ready scene is left alone',where(napDay,'selfie in the car')==='');
  ok('her day beats an older text about the kitchen',/^bedroom/.test(where(napDay,undefined,['i was in the kitchen making coffee earlier'])));
  ok('plain "At home": older texts and the usual pose pick decide, as before',/^kitchen/.test(where(homeDay,undefined,['in the kitchen making coffee']))&&where(homeDay)==='');
  ok('at work, on campus, out with a friend, on the couch',/grocery store/.test(where({mode:'work',what:'Working at H-E-B',place:'H-E-B'}))&&/^campus/.test(where({mode:'campus',what:'On campus between classes',place:'Angelo State campus'}))&&/^at Fuji Japanese Steakhouse/.test(where({mode:'outing',what:'Dinner with Mariana',place:'Fuji Japanese Steakhouse'}))&&/^at home on the couch/.test(where({mode:'free',what:'Naps on the couch with the TV still on',place:'home'})));
  ok('a business is described by what it is, not by its name',run(`S.cityMap={list:[{name:'Stripes',type:'gas station'},{name:'Fuzzy\\'s Taco Shop',type:'Mexican restaurant'}],at:NOW};1`)&&where({mode:'free',what:'Getting gas',place:'Stripes'})==='at a gas station, casual handheld framing, ambient light, '&&/^at a Mexican restaurant/.test(where({mode:'outing',what:'Tacos with Nicole',place:"Fuzzy's Taco Shop"}))&&/^at Lake Nasworthy/.test(where({mode:'outing',what:'Walk with Mariana',place:'Lake Nasworthy'})));
  const real=(what,hers,desc='sleepy selfie, messy hair')=>run(`scheduleAt=scheduleReal;clockAt('2026-12-23T08:11');S.doing={what:${JSON.stringify(what)},place:'home',at:+new RealDate('2026-12-23T08:00')};S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};S.history=[{role:'user',content:'show me',t:+new RealDate('2026-12-23T07:40')},{role:'assistant',content:'one sec',t:+new RealDate('2026-12-23T${hers}')}];herActivity()+' | '+((window.photoScene(${JSON.stringify(desc)},1,true)||{}).angle||'')`);
  ok('the photo goes by the same line he reads under her name',/^In bed, texting \| bedroom, sitting up in bed/.test(real(nap,'08:10'))&&/^Drifts off[^|]*\| bedroom, sitting up in bed/.test(real(nap,'07:50')),real(nap,'08:10'));
  ok('a nap that is over is not a photo in bed',real('Making coffee after a nap','08:10')==='Making coffee after a nap | ',real('Making coffee after a nap','08:10'));
  ok('driving, homework and getting ready add no place',[{mode:'driving',driving:true,what:'Driving to H-E-B',place:'in transit'},{mode:'homework',what:'Working on her English essay',place:'home'},{mode:'prepare',what:'Getting ready for work',place:'home'}].every(d=>where(d)===''));
  ok('Instagram and the test buttons do not read her day',where(napDay,undefined,[],false)===''&&run(`window.photoScene('sleepy selfie')`)===null);
  const look=t=>run('plainLook('+JSON.stringify(t)+')');
  ok('"zombie" never reaches the image model',look('me looking like a zombie in my robe, messy hair')==='me sleepy in my robe, messy hair'&&look('zombie mode selfie, no makeup')==='sleepy selfie, no makeup'&&!/gremlin|death|goblin/.test(look('im a gremlin rn')+look('i look like death')+look('goblin mode on the couch')));
  ok('nor do tired or puffy eyes and dark circles',look('messy hair, tired eyes, dark circles, no makeup')==='messy hair, sleepy, no makeup'&&!/eyes|bags/.test(look('bags under my eyes, puffy eyes, coffee in hand')));
  ok('a real costume, a zombie game and ordinary descriptions are untouched',['zombie costume for halloween, fake blood','playing a zombie game on the couch','smiling selfie at a coffee shop with a latte','bright eyes, big smile, hair down','mirror selfie, hand on hip'].every(t=>look(t)===t));
  ok('no over-the-shoulder pose in a selfie, and the tag asks for plain words',!/glance over one shoulder/.test(html)&&/PHOTO: what the selfie shows, in plain literal words a camera would see/.test(html)&&/Never describe her eyes/.test(html));
  ok('the robe is worn closed',/bathrobe worn closed over a tank top/.test(run('WARDROBE.morning.join()')));
  // Adult chat photos: the room she is really in, plain words, the request on record. Steps, strength and seed are left alone.
  ok('her private highlight can reach the pose list, and "Make test picture" can reach its text box',run(`typeof POSES_SPICY==='object'&&POSES_SPICY.length>100`)&&html.includes("var desc=$('mTestPose').value.trim()")&&!html.includes("var desc=gid('mTestPose').value.trim()||'Standing, looking at the camera';\nreturn window.standardChatPhoto"));
  ok('a pose that names a room fits only that room, one that names none fits anywhere',run(`(id=>poseFits(id('shower').p,'bath')&&!poseFits(id('shower').p,'bed')&&!poseFits(id('bedmessy').p,'bath')&&!poseFits(id('kitchencounter').p,'away')&&['bed','bath','couch','kitchen','away'].every(s=>poseFits(id('biting').p,s))&&poseFits(id('shower').p,'home')&&poseFits(id('shower').p,''))(x=>POSES_SPICY.find(p=>p.id===x))`));
  ok('every closeness level has poses for every room',run(`['bed','bath','couch','kitchen','gym','away'].every(s=>[1,2,3,4].every(t=>POSES_SPICY.filter(p=>p.t<=t&&poseFits(p.p,s)).length>=3))`));
  const spotOf=(day,desc)=>run(`clockAt('2026-12-23T08:10');scheduleAt=()=>(${JSON.stringify({driving:false,minutes:60,next:'',...day})});S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};S.history=[];(a=>a.spot+'|'+a.place)(${desc===undefined?'{spot:herSpot(),place:""}':'adultSpot('+JSON.stringify(desc)+')'})`);
  ok('where she is: in bed, on the couch, cooking, plain at home, out',spotOf(napDay)==='bed|'&&spotOf({mode:'awake',what:'In bed, texting',place:'home'})==='bed|'&&spotOf({mode:'free',what:'Watching anime on the couch',place:'home'})==='couch|'&&spotOf({mode:'free',what:'Cooking dinner',place:'home'})==='kitchen|'&&spotOf(homeDay)==='home|'&&[{mode:'work',what:'Working at H-E-B',place:'H-E-B'},{mode:'outing',what:'Dinner with Mariana',place:'Fuji Japanese Steakhouse'},{mode:'driving',driving:true,what:'Driving home',place:'in transit'},{mode:'free',what:'Getting gas',place:'Stripes'},{mode:'free',what:'Smelling candles',place:'Bath & Body Works'},{mode:'free',what:'Buying a shelf',place:'Home Depot'},{mode:'free',what:'Movie night',place:"Mariana's apartment"}].every(d=>spotOf(d)==='away|'),[spotOf(napDay),spotOf(homeDay)]);
  ok('her place as free text: her bedroom, the couch, her apartment',spotOf({mode:'free',what:'Scrolling TikTok',place:'her bedroom'})==='bed|'&&spotOf({mode:'free',what:'Scrolling TikTok',place:'on the couch'})==='couch|'&&spotOf({mode:'free',what:'Scrolling TikTok',place:'her apartment'})==='home|'&&spotOf({mode:'free',what:'Scrolling TikTok',place:'family home in Ballinger'})==='home|',spotOf({mode:'free',what:'Scrolling TikTok',place:'her bedroom'}));
  const spotReal=(what,hers)=>run(`scheduleAt=scheduleReal;clockAt('2026-12-23T08:11');S.doing={what:${JSON.stringify(what)},place:'home',at:+new RealDate('2026-12-23T08:00')};S.history=[{role:'user',content:'hey',t:+new RealDate('2026-12-23T07:40')},{role:'assistant',content:'hi',t:+new RealDate('2026-12-23T${hers}')}];herActivity()+' | '+herSpot()`);
  ok('it goes by the line he reads under her name',spotReal(nap,'08:10')==='In bed, texting | bed'&&spotReal('Taking a long hot shower with a podcast on','08:10')==='Just out of the shower | bath'&&spotReal('Making coffee after a nap','08:10')==='Making coffee after a nap | home',[spotReal(nap,'08:10'),spotReal('Taking a long hot shower with a podcast on','08:10')]);
  ok('her own description of the place comes before her day',spotOf(napDay,'fresh out of the shower, hair wet')==='bath|'&&spotOf(napDay,'selfie in the car')==='away|'&&spotOf(napDay,'home from the gym, sweaty')==='gym|'&&spotOf(napDay,'in my gym shorts, hair up')==='bed|in her bedroom'&&spotOf(napDay,'in my bathrobe with my glasses on')==='bed|in her bedroom'&&spotOf(homeDay,'thinking about you')==='home|at home',spotOf(napDay,'in my gym shorts, hair up'));
  ok('a bathrobe is clothing, so it is not forced nude',run(`nudeTag('in my bathrobe')===''&&nudeTag('lying in bed')!==''`));
  // An earlier check pins Math.random to one value. These need real variety, the same on every run.
  run('var warnWas=console.warn;console.warn=()=>{}');
  run(`Math.random=(s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(20261223);var adultCap=[],adultSent=[],keysWere=[S.repKey,S.veniceKey,S.loraUrl,isSpicyContext];S.repKey='r8_test';S.veniceKey='v_test';S.loraUrl='https://example.com/l.safetensors';isSpicyContext=()=>true;
    function adultJob(desc){const j={photo:{origin:S.history[1],slot:0,key:'k',desc},attempts:[],check(){},saving(){},done(){},wait:()=>Promise.resolve(),error:'',reason:'',fetch:async(url,init)=>{adultCap.push({url,body:init&&init.body});return {ok:false,status:500,text:async()=>'',json:async()=>({})}}};
      Object.defineProperty(j,'sent',{set(v){adultSent.push(v)},get(){return adultSent.at(-1)}});return j}`);
  const adult=async(day,desc,close=85)=>{
    run(`adultCap=[];adultSent=[];S.close=${close};S._lastPoses=[];clockAt('2026-12-23T08:10');scheduleAt=()=>(${JSON.stringify({driving:false,minutes:60,next:'',...day})});S.doing=null;S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};S.history=[{role:'user',content:'come here',t:NOW-3000},{role:'assistant',content:'one sec',t:NOW-1000}]`);
    await run(`generatePhoto(${JSON.stringify(desc)},1,adultJob(${JSON.stringify(desc)}))`);
    const got=JSON.parse(run(`JSON.stringify({first:adultCap[0]||null,sent:adultSent[0]||''})`));let inp={};try{inp=JSON.parse(got.first.body).input}catch(e){}
    return {prompt:String(inp.prompt||''),steps:inp.num_inference_steps,scale:inp.lora_scale,seed:inp.seed,recorded:got.sent===inp.prompt,rooms:run(`roomsIn((POSES_SPICY.find(p=>${JSON.stringify(String(inp.prompt||''))}.includes(p.p))||{p:''}).p)`)};
  };
  const inBed=await adult(napDay,'zombie mode in my bathrobe with my glasses on, tired eyes');
  ok('napping: the adult photo is in her bedroom, and "bathrobe" or "glasses" no longer pick a shower pose',/in her bedroom, natural lighting, .*natural ambient light, .*looks like an unedited phone photo$/.test(inBed.prompt)&&!/shower|bathroom|glass shower/.test(inBed.prompt),inBed.prompt);
  ok('her joke about how she looks stays out of it',/sleepy in my bathrobe with my glasses on/.test(inBed.prompt)&&!/zombie|eyes/.test(inBed.prompt),inBed.prompt);
  ok('what was asked is on record for Photo activity',inBed.recorded&&inBed.prompt.length>200);
  ok('still 40 steps, same strength and seed rule as before',inBed.steps===40&&inBed.scale===1.3&&inBed.seed===undefined&&(await adult(napDay,'thinking about you',20)).scale===1.2&&run('FACE_SEED')===(await adult(napDay,'thinking about you',20)).seed&&!/num_inference_steps:(?!40\b)\d/.test(html));
  let strays=[],variety=new Set();for(let i=0;i<150;i++){const r=await adult(napDay,'thinking about you');variety.add(r.prompt);if(r.rooms.length&&!r.rooms.includes('bed'))strays.push(r.rooms.join())}
  ok('150 photos while she is in bed: none in the shower, kitchen or anywhere else, and still plenty of different poses',!strays.length&&variety.size>40,[strays.length,variety.size]);
  const atWork=await adult({mode:'work',what:'Working at H-E-B',place:'H-E-B'},'quick one for you'),plain=await adult(homeDay,'thinking about you'),showered=await adult(napDay,'fresh out of the shower, hair wet');
  ok('out of the house: no pose that names a room, and no store name',!atWork.rooms.length&&!/H-E-B|at work|bedroom/.test(atWork.prompt),atWork.prompt);
  ok('plain "At home" is as before, and her own "shower" still wins over her day',/thinking about you, at home, natural lighting, .*natural ambient light, .*looks like an unedited phone photo$/.test(plain.prompt)&&/fresh out of shower, towel barely wrapped/.test(showered.prompt)&&!/bedroom/.test(showered.prompt),showered.prompt);
  // Her private highlight: the photo request goes out and is on record
  run(`var igCap=[],fetchWas=window.fetch;window.fetch=async(url,init)=>{igCap.push(String(url));return new Response('{}',{status:500})};S.ig={posts:[],stories:[],hl:[]};S.close=85`);
  await run('igSpicyPhoto()');
  const igLog=JSON.parse(store['photo.activity']||Object.entries(store).filter(([k])=>/activity/i.test(k)).map(([,v])=>v)[0]||'[]')[0]||{};
  ok('her private highlight asks for a photo again',run('igCap.length')===1&&/predictions$/.test(run('igCap[0]'))&&igLog.kind==='Private story photo'&&/ohwx woman/.test(igLog.sent||''),igLog);
  ok('the adult test box sends his words as typed, first, with nothing taken out',html.includes("const prompt=nudeTag(poseDesc)+poseDesc+', photo taken with iPhone of ohwx woman, ohwx body proportions, '+BODY_SFW+', ohwx woman face, face in focus, natural lighting';")&&!/plainLook\(poseDesc|adultSpot\(poseDesc/.test(html));
  // Adult chat photos come from her trained model alone: no Venice key needed, one more try on a quick failure, and no Venice stand-in
  run(`var FileReaderWas=FileReader;FileReader=function(){this.readAsDataURL=()=>{this.result='data:image/jpeg;base64,AAAA';this.onload()}};
    function routeJob(desc,works){const j=adultJob(desc);j.done=()=>{j.finished=true};j.fetch=async(url,init)=>{adultCap.push({url:String(url),body:init&&init.body});
      if(works&&/predictions$/.test(url))return {ok:true,status:200,text:async()=>'',json:async()=>({output:['https://img.example/x.jpg']})};
      if(works)return {ok:true,status:200,blob:async()=>({}),json:async()=>({})};
      return {ok:false,status:500,text:async()=>'',json:async()=>({})}};return j}`);
  const route=async(keys,works)=>{
    run(`adultCap=[];adultSent=[];S.close=85;S._lastPoses=[];clockAt('2026-12-23T08:10');scheduleAt=()=>(${JSON.stringify({driving:false,minutes:60,next:'',...napDay})});S.doing=null;S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};
      S.history=[{role:'user',content:'come here',t:NOW-3000},{role:'assistant',content:'one sec',t:NOW-1000,photoKeys:['k']}];[S.repKey,S.loraUrl,S.veniceKey]=${JSON.stringify(keys)};var routeJ=routeJob('thinking about you',${works})`);
    await run(`generatePhoto('thinking about you',1,routeJ)`);
    return JSON.parse(run(`JSON.stringify({replicate:adultCap.filter(c=>/predictions$/.test(c.url)).map(c=>{try{return JSON.parse(c.body).input.prompt}catch(e){return ''}}),venice:adultCap.filter(c=>/venice/.test(c.url)).length,failed:!!S.history[1].photoFailed,finished:!!routeJ.finished})`));
  };
  const lora='https://example.com/l.safetensors',noVenice=await route(['r8_test',lora,''],false),down=await route(['r8_test',lora,'v_test'],false),fine=await route(['r8_test',lora,''],true),veniceOnly=await route(['','','v_test'],false);
  // An adult request: the adult wording and one of the adult poses, never the everyday "fully clothed" wording or her tracked outfit
  const isAdult=p=>/^(?:completely naked, no clothing, bare skin, )?(?:photo taken with iPhone|Casual iPhone front-camera selfie|Casual iPhone mirror selfie) of ohwx woman, ohwx body proportions, /.test(p||'')&&run(`POSES_SPICY.some(x=>${JSON.stringify(p||'')}.includes(x.p))`)&&!/fully clothed|raw photorealistic|wearing towel-dried/.test(p);
  ok('no Venice key saved: a flirty moment still gives an adult photo from her trained model, not a clothed one',isAdult(noVenice.replicate[0]),noVenice.replicate[0]);
  ok('a quick failure gets one more try with the same request',down.replicate.length===2&&down.replicate[0]===down.replicate[1]&&isAdult(down.replicate[0]),down.replicate.length);
  ok('if it still fails, Venice does not stand in, and she is told the photo never arrived',down.venice===0&&down.failed&&!down.finished&&noVenice.venice===0&&noVenice.failed,down);
  ok('when it works the photo is delivered, with no second photo request and nothing from Venice',fine.finished&&!fine.failed&&fine.venice===0&&fine.replicate.filter(isAdult).length===1,fine);
  ok('a setup with only a Venice key still gets its adult photo from Venice',veniceOnly.venice===1&&veniceOnly.replicate.length===0,veniceOnly);
  // Chat selfies: one fixed phone-camera wording around her own description, on both photo models
  const camWords=(shows,clothed=true)=>run(`phoneSelfie('WHO',${JSON.stringify(shows)},${clothed})`);
  const camCouch=camWords('sitting on the couch, lamp light, small smile'),inBedCam=camWords('lying in bed, window light, messy hair',false);
  ok('her own description sits in the slot of the phone-selfie wording',camCouch==="Casual fully clothed iPhone front-camera selfie of WHO, sitting on the couch, lamp light, small smile, "+run(`phoneHow('arm')+phoneLook('lamp light')`)&&camCouch.endsWith('looks like an unedited phone photo'),camCouch);
  ok('the camera words are the same whatever she describes',camCouch.replace('sitting on the couch, lamp light, small smile','X').replace('fully clothed ','')===inBedCam.replace('lying in bed, window light, messy hair','X')&&!/fully clothed/.test(inBedCam),inBedCam);
  ok('a mirror selfie is a photo of her reflection: phone pointed at the mirror, eyes on her screen, a few steps back so she looks smaller, mirror off-center with the wall around it',camWords('mirror selfie in my room')==="Casual fully clothed iPhone mirror selfie of WHO, mirror selfie in my room, "+run(`phoneHow('mirror')+PHONE_LOOK`)&&/points at the mirror, a normal full-size smartphone seen from the back in the reflection, she is looking at her phone screen, taken from a few steps back so she looks smaller and further away with most of her body in the picture, the mirror off-center with its frame and the wall around it showing/.test(camWords('mirror selfie in my room'))&&!/arm's length|front-camera/.test(camWords('mirror selfie in my room')),camWords('mirror selfie in my room'));
  ok('a propped-up phone is still her own front camera: the selfie opening, no arm\'s-length part, further away, and not someone else\'s photo',camWords('phone propped on a bench at the gym, timer photo')==="Casual fully clothed iPhone front-camera selfie of WHO, phone propped on a bench at the gym, timer photo, "+run(`phoneHow('propped')+PHONE_LOOK`)&&/which is propped up a short distance away, she is not holding the phone, the phone itself is not in the picture, she looks smaller in the picture with the room around her showing/.test(camWords('phone propped on a bench at the gym, timer photo'))&&!/arm's length/.test(camWords('eating cereal at the counter, bowl in one hand and spoon in the other, phone propped up against the toaster')),camWords('phone propped on a bench at the gym, timer photo'));
  ok('both hands busy with the phone propped up reads as propped, and a photo a friend took stays a plain photo',run(`[phoneKind('bowl in one hand and spoon in the other, phone propped up against the toaster'),phoneKind('phone leaning against the mirror frame on a timer'),phoneKind('candid photo taken by a friend standing close'),phoneKind('holding a bowl of ice cream in one hand')].join()`)==='propped,propped,other,arm'&&/^Casual fully clothed iPhone photo of WHO, candid photo taken by a friend/.test(camWords('candid photo taken by a friend standing close')));
  ok('an arm\'s-length selfie opens and closes with his prompt, word for word without "with mild edge distortion"; between them: the phone is the camera, she is close with the room further away, and the room is an ordinary one',run(`phoneSelfie('[subject/action]','')`)==="Casual iPhone front-camera selfie of [subject/action], held at arm's length slightly above eye level, ~24mm wide-angle selfie perspective, seen through the phone's own front camera, her arm reaching toward the lens and cut off at the edge of the frame, the phone itself is not in the picture, her face and shoulders close to the camera with the room behind her further away, ordinary lived-in surroundings with everyday things around her, nothing staged, natural ambient light, on-device HDR processing with slightly flat contrast, visible skin texture and pores, no beauty filter, mild sensor noise and JPEG compression, slightly imperfect framing, no bokeh, looks like an unedited phone photo",run(`phoneSelfie('[subject/action]','')`));
  ok('private photos from her trained model: an arm\'s-length selfie pose gets his opening and the arm\'s-length part, a mirror selfie the mirror opening, any other pose keeps its own, and all end with his camera words',[...variety].every(p=>run(`(()=>{const p=${JSON.stringify(p)},pose=(POSES_SPICY.find(x=>p.includes(x.p))||{p:'selfie, looking at camera'}).p,kind=/\\bselfie\\b/i.test(pose)?phoneKind(pose):'photo',lead=kind==='arm'?'Casual iPhone front-camera selfie of ':kind==='mirror'?'Casual iPhone mirror selfie of ':'photo taken with iPhone of ';return p.replace(/^(?:completely naked, no clothing, bare skin, |NSFW, bare skin, exposed body, )/,'').startsWith(lead+'ohwx woman, ohwx body proportions, ')&&p.endsWith(', natural lighting, '+(kind==='arm'||kind==='mirror'?phoneHow(kind):'')+PHONE_LOOK)&&!/distortion/.test(p)})()`))&&new Set([...variety].map(p=>/front-camera selfie of/.test(p)?'arm':/mirror selfie of/.test(p)?'mirror':'photo')).size===3,[...variety].length);
  ok('she is told to say when it is a mirror selfie, and the tag still asks for plain words',/Write "mirror selfie" when it is one/.test(html)&&/PHOTO: what the selfie shows, in plain literal words a camera would see: what you are doing, caught mid-action \(spoon halfway to your mouth, not just "eating"\), where you are, the light there \(lamp, ceiling light, bathroom light, window daylight, TV glow\), how you are sitting, standing or lying, what your free hand is doing or holding \(your other hand is holding the phone\)/.test(html)&&/A selfie only shows you from about the chest up, so say that what you are holding is held up by your chest or face/.test(html)&&/If both your hands are busy, write "phone propped up" and say where it is propped/.test(html));
  ok('the place stays and "candid framing" and the old light words go',run(`selfiePlace('at home, relaxed candid framing, ambient room light, ')`)==='at home, '&&run(`selfiePlace('bedroom, sitting up in bed against the pillows with the blanket over her lap, relaxed framing, soft ambient light, ')`)==='bedroom, sitting up in bed against the pillows with the blanket over her lap, '&&run(`selfiePlace('outdoors, natural ambient light, slight breeze, ')`)==='outdoors, slight breeze, '&&run(`selfiePlace('')`)==='');
  run(`var camJob=d=>{const j=routeJob(d,false);return j}`);
  const igAsk=async(desc,angle)=>{run(`adultCap=[];S.repKey='r8_test';S.loraUrl='https://example.com/l.safetensors'`);await run(`window.igSelfiePhoto(${JSON.stringify(desc)},${JSON.stringify(angle)},camJob('x'),null)`);return run(`(()=>{try{return JSON.parse(adultCap[0].body).input.prompt}catch(e){return ''}})()`)};
  const igSelf=await igAsk('selfie at the coffee shop with a latte','a small smile, '),igFriend=await igAsk('at the lake with Mariana','candid photo taken by a friend standing close, framed from the waist up, ');
  ok('her Instagram selfies get the same phone-selfie wording as chat',/^Casual fully clothed iPhone front-camera selfie of ohwx woman, ohwx body proportions, /.test(igSelf)&&igSelf.includes(', '+run(`phoneHow('arm')`)+'natural ambient light, ')&&/looks like an unedited phone photo, face visible/.test(igSelf),igSelf);
  ok('an Instagram photo a friend took gets the phone look without the arm\'s-length part',/^Casual fully clothed iPhone photo of ohwx woman, ohwx body proportions, /.test(igFriend)&&/taken by a friend standing close, framed from the waist up/.test(igFriend)&&!/arm's length|front-camera/.test(igFriend)&&/no bokeh, looks like an unedited phone photo, face visible/.test(igFriend),igFriend);
  run(`adultCap=[];S.veniceKey='v_test';S.history=[{role:'user',content:'wyd',t:NOW-3000},{role:'assistant',content:'eating',t:NOW-1000,photoKeys:['k']}]`);
  await run(`generateSnap('my coffee and a muffin on the desk',1,camJob('my coffee and a muffin on the desk')).catch(()=>{})`);
  const snapAsk=run(`(()=>{try{return JSON.parse(adultCap[0].body).prompt}catch(e){return ''}})()`);
  ok('a photo with nobody in it is taken from her own point of view and gets his camera words without the part about skin',/^amateur iPhone photo, no people, my coffee and a muffin on the desk/.test(snapAsk)&&/casual snapshot, taken from her own point of view with the phone in her hand, slightly tilted, natural ambient light, on-device HDR processing with slightly flat contrast, mild sensor noise and JPEG compression, slightly imperfect framing, no bokeh, looks like an unedited phone photo, realistic$/.test(snapAsk)&&!/skin|beauty/.test(snapAsk),snapAsk);
  ok('her private highlight ends with his camera words too',/looks like an unedited phone photo$/.test(igLog.sent||''),String(igLog.sent||'').slice(-120));
  // She says what her free hand is doing and names the light where she is; her light replaces the fixed one
  const lit=camWords('brushing my teeth at the bathroom sink, toothbrush in one hand, bathroom light'),unlit=camWords('sitting on the couch, bowl of ice cream in one hand'),blue=camWords('on my bed in a light blue hoodie');
  ok('when she names the light, hers is used and the fixed "natural ambient light" steps aside',lit.startsWith("Casual fully clothed iPhone front-camera selfie of WHO, brushing my teeth at the bathroom sink, toothbrush in one hand, bathroom light, "+run(`phoneHow('arm')`)+'on-device HDR')&&!/natural ambient light/.test(lit)&&lit.endsWith('looks like an unedited phone photo'),lit);
  ok('when she names no light, his fixed light stays, and a "light blue hoodie" is not a light',unlit.includes('bowl of ice cream in one hand, '+run(`phoneHow('arm')`)+'natural ambient light, ')&&/natural ambient light/.test(blue),unlit);
  ok('lamp light, TV glow and window daylight count as a light; light makeup does not',run(`[namesLight('lamp light'),namesLight('TV glow on my face'),namesLight('window daylight'),namesLight('ceiling lights on'),namesLight('light makeup, small smile'),namesLight('light grey sweater')].join()`)==='true,true,true,true,false,false');
  ok('it is a mirror selfie only when she says so, not when a mirror is merely mentioned',run(`[phoneKind('mirror selfie in my room'),phoneKind('selfie in the bathroom mirror'),phoneKind('standing in front of my full-length mirror'),phoneKind('gym mirror selfie by a squat rack'),phoneKind('brushing my teeth, bathroom mirror light'),phoneKind('on my bed, mirror behind me')].join()`)==='mirror,mirror,mirror,mirror,arm,arm');
  ok('every arm\'s-length selfie says the phone is the camera and is not in the picture; a mirror selfie still shows the phone in the mirror',unlit.includes(", seen through the phone's own front camera, her arm reaching toward the lens and cut off at the edge of the frame, the phone itself is not in the picture, ")&&/the phone itself is not in the picture/.test(camWords('eating cereal, bowl in one hand and spoon in the other, phone propped up against the toaster'))&&/seen from the back in the reflection/.test(camWords('mirror selfie in my room'))&&!/not in the picture|seen through/.test(camWords('mirror selfie in my room')),unlit);
  ok('the step that reads her texts asks for her one free hand and the light',/caught mid-action, what her one free hand is holding or doing \(her other hand holds the phone, so write "in one hand", and "held up by her chest" so it is in the picture\), and the light where she is when her texts say it/.test(html));
  run(`var dbWas=db,dbGetWas=dbGet;db=db||{};dbGet=async(st,k)=>k==='seedreamRefs'?['data:image/jpeg;base64,REF1','data:image/jpeg;base64,REF2','data:image/jpeg;base64,REF3']:dbGetWas(st,k);
    function dreamJob(desc,venice){const j=routeJob(desc,true),next=j.fetch;j.fetch=async(url,init)=>{if(!/venice/.test(url))return next(url,init);adultCap.push({url:String(url),body:init&&init.body});
      return venice?{ok:true,status:200,headers:{get:()=>null},blob:async()=>({type:'image/jpeg',size:9})}:{ok:false,status:500,headers:{get:()=>null},text:async()=>''}};return j}`);
  const dreamSelfie=async(isOn,venice,spicy=false,desc='sitting on the couch, lamp light, small smile')=>{
    run(`adultCap=[];adultSent=[];localStorage.setItem('seedream_chat',${JSON.stringify(isOn?'on':'off')});isSpicyContext=()=>${spicy};S.close=85;S._lastPoses=[];clockAt('2026-12-23T08:10');scheduleAt=()=>(${JSON.stringify({driving:false,minutes:60,next:'',...homeDay})});S.doing=null;S.outfit={slot:'morning',text:WARDROBE.morning[2],at:NOW,manual:true};
      S.history=[{role:'user',content:'send me a pic',t:NOW-3000},{role:'assistant',content:'okayyy',t:NOW-1000,photoKeys:['k']}];[S.repKey,S.loraUrl,S.veniceKey]=['r8_test','https://example.com/l.safetensors','v_test'];var dreamJ=dreamJob(${JSON.stringify(desc)},${venice})`);
    await run(`generatePhoto(${JSON.stringify(desc)},1,dreamJ)`);
    return JSON.parse(run(`JSON.stringify({venice:adultCap.filter(c=>/venice/.test(c.url)).map(c=>({url:c.url,...JSON.parse(c.body)})),replicate:adultCap.filter(c=>/predictions$/.test(c.url)).map(c=>JSON.parse(c.body).input.prompt),finished:!!dreamJ.finished,sent:adultSent.join(' || ')})`));
  };
  const lockStart='Keep the woman from the reference photo exactly as she is: the same face and facial features, the same hair, the same skin tone, the same body shape and proportions. Do not beautify, slim, enlarge, age or reshape her face or body in any way. Change only what this describes: ';
  const trainedPhone=/^Casual fully clothed iPhone front-camera selfie of ohwx woman, ohwx body proportions, .*sitting on the couch, lamp light, small smile, wearing .+, held at arm's length slightly above eye level, ~24mm wide-angle selfie perspective, seen through the phone's own front camera, her arm reaching toward the lens and cut off at the edge of the frame, the phone itself is not in the picture, her face and shoulders close to the camera with the room behind her further away, ordinary lived-in surroundings with everyday things around her, nothing staged, on-device HDR.*looks like an unedited phone photo, face visible, realistic fabric weave, natural skin texture, true-to-life exposure, no beauty filter$/;
  const lockTwo=run(`window.seedreamChatPhoto.lock(2)`);
  ok('with one photo everything is locked to it; with two, her face is copied from the close-up and her body from the full-body photo',run(`window.seedreamChatPhoto.lock(1)`)===lockStart&&lockTwo.startsWith('Keep the woman exactly as she is in the reference photos. Her face and facial features come from the second photo, the close-up of her face: copy that face exactly. Her hair, skin tone, body shape and proportions come from the first photo, the full-body one.')&&lockTwo.endsWith('Do not beautify, slim, enlarge, age or reshape her face or body in any way. Change only what this describes: '),lockTwo);
  ok('Seedream for chat is off until he switches it on',run(`localStorage.removeItem('seedream_chat');window.seedreamChatPhoto.enabled()`)===false);
  const dreamOff=await dreamSelfie(false,true);
  ok('switched off: her trained model makes the selfie, with the phone wording around her words and her model words kept',dreamOff.venice.length===0&&dreamOff.replicate.length===1&&trainedPhone.test(dreamOff.replicate[0])&&!/candid|ambient room light/.test(dreamOff.replicate[0]),dreamOff);
  const dreamOn=await dreamSelfie(true,true),dreamAsk=dreamOn.venice[0]||{};
  ok('switched on: the selfie goes to seedream-v5-5-edit with her full-body photo and the close-up of her face, and no other saved photo',dreamOn.venice.length===1&&/\/image\/multi-edit$/.test(dreamAsk.url)&&dreamAsk.modelId==='seedream-v5-5-edit'&&dreamAsk.images.length===2&&dreamAsk.images[0]==='REF1'&&dreamAsk.images[1]==='REF2'&&dreamOn.replicate.length===0&&dreamOn.finished,dreamOn);
  ok('her face and body are locked every time, then the phone wording around her own words',String(dreamAsk.prompt).startsWith(lockTwo+'Casual fully clothed iPhone front-camera selfie of the same woman, ')&&/sitting on the couch, lamp light, small smile, wearing .+, held at arm's length/.test(dreamAsk.prompt)&&!/ohwx|bust|hips/.test(String(dreamAsk.prompt).slice(lockTwo.length)),dreamAsk.prompt);
  ok('what was asked is on record for Photo activity',/^seedream-v5-5-edit · 2 reference photos · Keep the woman exactly as she is in the reference photos/.test(dreamOn.sent),dreamOn.sent);
  const dreamFell=await dreamSelfie(true,false);
  ok('if Seedream cannot make it, her trained model makes the photo as before',dreamFell.venice.length===1&&dreamFell.replicate.length===1&&trainedPhone.test(dreamFell.replicate[0]),dreamFell);
  const dreamClose=await dreamSelfie(true,true,true,'lying in bed, lamp light'),dreamCloseAsk=dreamClose.venice[0]||{};
  ok('a private moment keeps the same lock and camera words, with only what she described',String(dreamCloseAsk.prompt).startsWith(lockTwo+'Casual iPhone front-camera selfie of the same woman, lying in bed, lamp light, held at arm\'s length')&&!/fully clothed|wearing/.test(dreamCloseAsk.prompt)&&dreamClose.replicate.length===0,dreamCloseAsk.prompt);
  const dreamLamp=await dreamSelfie(false,true,true,'lying in bed, lamp light'),lampAsk=dreamLamp.replicate[0]||'';
  ok('a private photo from her trained model uses the light she named, with no second light after it',/lying in bed, lamp light/.test(lampAsk)&&!/natural lighting|natural ambient light/.test(lampAsk)&&lampAsk.endsWith('looks like an unedited phone photo'),lampAsk.slice(-260));
  run(`localStorage.removeItem('seedream_chat');db=dbWas;dbGet=dbGetWas`);
  // His own photo as the face reference: saved where the screen and the face repair read it, and kept when the model changes
  run(`var dbWas2=db,putWas=dbPut,getWas=dbGet,faceStore={},ImageWas=Image;db={};dbPut=async(s,k,v)=>{faceStore[k]=v};dbGet=async(s,k)=>faceStore[k];Image=function(){this.decode=async()=>{};this.width=600;this.height=600};S.loraUrl='https://example.com/l.safetensors';S.falKey=''`);
  await run(`window.saveOwnFace('data:image/jpeg;base64,OWN')`);
  const ownFace=await run(`(async()=>{const a=await window.readFacePortrait('https://example.com/l.safetensors');S.loraUrl='https://example.com/other.safetensors';const b=await window.readFacePortrait('https://example.com/other.safetensors'),kept=faceStore['selfie-trained-portrait-v1'];return JSON.stringify([a&&a.src,b&&b.src,kept&&kept.own,localStorage.getItem('merge_face')])})()`);
  ok('his own photo is saved as the face reference, with no fal.ai key, and stays when the model changes',ownFace===JSON.stringify(['data:image/jpeg;base64,OWN','data:image/jpeg;base64,OWN',true,'data:image/jpeg;base64,OWN']),ownFace);
  ok('the upload no longer asks for a fal.ai key and the screen says whose picture is saved',!html.includes("if(!S.falKey){st('Enter your fal.ai key first');return}")&&/id="trainedNote"/.test(html)&&/your photo, saved on this device/.test(html));
  run(`db=dbWas2;dbPut=putWas;dbGet=getWas;Image=ImageWas;localStorage.removeItem('merge_face')`);
  run(`FileReader=FileReaderWas;console.warn=warnWas`);
  run(`window.fetch=fetchWas;[S.repKey,S.veniceKey,S.loraUrl,isSpicyContext]=keysWere;scheduleAt=scheduleReal`);
  // Seedream test in Settings: only ever the exact model he asked for
  ok('the Seedream test names seedream-v5-5-edit and no other Seedream model',/const MODEL='seedream-v5-5-edit'/.test(html)&&/modelId:MODEL/.test(html)&&(html.match(/seedream-v[\w-]*edit/g)||[]).every(x=>x==='seedream-v5-5-edit'));
  console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{console.log('CRASH',e);process.exit(1)});
