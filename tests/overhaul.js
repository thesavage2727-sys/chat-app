// Run before every push, after tests/master.js:  node tests/overhaul.js
// Version 312, first part of the overhaul: several texts in a row read as one message, late replies that give the real reason or none,
// facts that are retired when they stop being true, a filler word opening text after text, and proof that looking at the prompt changes
// nothing. Made-up saves, a pretend clock, no network, no keys, no cost. These checks show what she is TOLD and what the app does.
// They cannot show how her real replies read: that needs real replies from the model, which no test here makes.
let finishedRun=false;process.on('exit',()=>{if(!finishedRun){console.log('STOPPED EARLY: a check never finished, so the checks after it did not run');process.exitCode=1}});
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(process.env.APP||path.join(__dirname,'..','index.html'),'utf8');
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
// A clock the checks can move: it stands still at Wednesday December 23 2026, noon, until a check moves it.
vm.runInContext(`(()=>{const R=Date;globalThis.RealDate=R;globalThis.NOW_=+new R('2026-12-23T12:00:00');Date=class extends R{constructor(...a){a.length?super(...a):super(NOW_)}static now(){return NOW_}}})()`,w);
for(const s of scripts)vm.runInContext(s,w);
const run=c=>vm.runInContext(c,w);
let bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass){bad++;console.log('FAIL  '+name+(got===undefined?'':'  ->  '+JSON.stringify(got)))}};
const guard=(name,f)=>{try{f()}catch(e){n++;bad++;console.log('CRASH '+name+': '+String(e&&e.message).slice(0,200))}};
run(`var realScheduleAt=scheduleAt`);// her real schedule, for the checks on sleeping and waking
run(`scheduleAt=()=>({mode:'free',driving:false,what:'at home',place:'home',minutes:60,next:''});bodyState=()=>({energy:'normal',swings:[]});
function reset(){NOW_=+new RealDate('2026-12-23T12:00:00');S.charName='Miranda';S.apiKey='';S.charPrompt='';S.charStory='';S.history=[];S.msgCount=0;S.close=55;S.bond={trust:55,comfort:55,play:0};delete S.rel;delete S.marks;delete S.projects;delete S.dating;delete S.charEdit;S.emojiUse='rare';/* 306: when he has not chosen, the app now uses "now and then". The emoji checks here were written for "rare", which is still a setting, so they set it. */delete S.typos;S.emo=null;S.emoLog=[];S.persona=null;S.inner=null;S.read=null;S.goals=null;S.runningJokes=null;S.facts={him:[],her:[],dates:[]};S.firstTalk=NOW_-20*864e5;S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2};_bsCache={v:null,at:0}}
function him(t){S.history.push({role:'user',content:t,t:NOW_});S.msgCount++;bumpCloseness(t);settleRoom()}
function her(t){S.history.push({role:'assistant',content:t,t:NOW_});S.msgCount++}
function hours(h){NOW_+=h*36e5;_bsCache={v:null,at:0}}
reset()`);
// Everything she is told for a text, without her private-side rules (those are the adult side and were not part of this work).
const told=()=>run(`(()=>{const hid=hiddenSideNote();return (sysPersonality()+'\\n'+sysDynamic()).split(hid).join('')})()`);
const server=()=>run(`(()=>{const hid=hiddenSideNote();return syncData().charPrompt.split(hid).join('')})()`);

const fnSrc=(src,name)=>{const m=src.match(new RegExp('\\n(?:async )?function '+name.replace(/\$/g,'\\$')+'\\('));if(!m)return null;const rest=src.slice(m.index+1),j=rest.slice(1).search(/\n(?:async )?function /);return j<0?rest:rest.slice(0,j+1)};
const prev=fs.readFileSync(path.join(__dirname,'..','previous.html'),'utf8');
run(`(()=>{const R=reset;reset=function(){R();for(const k of ['opened','facts','told','retired','core','npcs','peopleVersion','lifeFix288','memory','journal','goals','bday','nightNotes'])delete S[k]}})()`);// a clean save for every case
const all=()=>run(`[sysPersonality(),sysDynamic(),JSON.stringify(syncData())].join('\\n')`);
const picks=q=>run(`(()=>{reset();him(${JSON.stringify(q)});return canonPick().map(x=>x.id).join()})()`);

const code=html.replace(/\/\/[^\n]*/g,'');
run(`function sched(o,f){const s0=scheduleAt;scheduleAt=()=>Object.assign({mode:'free',driving:false,what:'At home',place:'home',minutes:60,next:''},o);try{return f()}finally{scheduleAt=s0}}
function mins(n){NOW_+=n*6e4;_bsCache={v:null,at:0}}`);
const guide=()=>run(`(()=>{const hid=hiddenSideNote();return sysDynamic().split(hid).join('')})()`);

// ---- 1. Several texts in a row are one message ----
guard('several texts',()=>{
  const three=run(`(()=>{reset();S.msgCount=120;her('how was your day');him('finally got the truck fixed');him('took them long enough lmao');him('anyway what are you doing');return sysDynamic()})()`);
  ok('three texts in a row, the newest moving on to a question: they are one message, she answers the newest, and what came before still gets a line',/HE SENT 3 TEXTS IN A ROW\. They are one message: read all of them before you answer, and answer what they add up to\. His newest text moves on to something else\. Answer that one, and give what came before it a line of its own first: it still happened\. One reply for the lot, not one per text/.test(three));
  ok('three texts on one subject with a question among them: the earlier ones get their reaction and the question gets its answer',/HE SENT 3 TEXTS IN A ROW\. They are one message: read all of them before you answer, and answer what they add up to\. News or a feeling in the earlier ones gets its reaction, the question in there gets its answer, and the newest one is where the conversation is now\./.test(run(`(()=>{reset();S.msgCount=120;her('how was your day');him('finally got the truck fixed');him('took them long enough lmao');him('you think it will hold up');return sysDynamic()})()`)));
  ok('one text gets no such note, and neither do two texts half an hour apart',run(`(()=>{reset();S.msgCount=120;her('hey');him('what are you doing');const a=runNote();reset();S.msgCount=120;her('hey');him('got the truck fixed');mins(45);him('you up');return a+'|'+runNote()+'|'+hisRun().length})()`)==='||1');
  ok('the run is his texts since her last one, an app note in between does not split it, and every text in it is counted (second pass: it used to stop at six)',run(`(()=>{reset();her('ok');him('one');S.history.push({role:'assistant',content:'[changed into a hoodie]',t:NOW_,note:true});him('two');const a=hisRunText().join('/');reset();her('ok');for(let i=0;i<9;i++)him('t'+i);return a+'|'+hisRun().length+'|'+/HE SENT 9 TEXTS IN A ROW/.test(runNote())})()`)==='one/two|9|true');
  ok('two statements and no question: the note does not promise an answer to a question nobody asked',run(`(()=>{reset();S.msgCount=120;her('hey');him('work was long');him('im so tired');return /HE SENT 2 TEXTS IN A ROW/.test(runNote())&&!/question in there/.test(runNote())})()`)===true);
  ok('her own history is looked up for the whole run: a closing "lol" no longer throws away what the texts before it were about',run(`(()=>{reset();S.msgCount=120;her('what did you play');him('you ever play apex');him('i mained wraith');him('lol');return canonPick().map(x=>x.id).join()})()`)==='gfav,apex');
  ok('a lone low-effort text still brings nothing, and a run of them brings nothing either',run(`(()=>{reset();him('do you still play apex');her('not really');him('lol');const a=canonPick().length;him('yeah');return a+'|'+canonPick().length})()`)==='0|0');
  ok('a correction that arrives as a second text is still read as a correction (the 308 case)',/He is correcting you: he is telling you what he actually asked or meant/.test(run(`(()=>{reset();S.msgCount=120;her('i mean do YOU have money like that');him('Do you have money like that?\u{1F440} yes I do! I said I didn');him('I asked if YOU had money like that');return sysDynamic()})()`)));
  const cues=run(`(()=>{const g=(a,b)=>{reset();S.msgCount=120;her('you should try the one on 3rd street');him(a);him(b);return sysDynamic()};return [/He thanked you\\. Let the kindness stand/.test(g('that actually helped a lot','thanks')),/Let him go with a natural goodbye/.test(g('ok im heading to bed','gn')),/He may have missed what you meant\\. Clarify plainly/.test(g('the one with the red sign','huh'))].join('|')})()`);
  ok('"thanks", "gn" and "huh" sent as their own text after another one are read for what they are',cues==='true|true|true',cues);
  ok('a private moment keeps its own rules: no note there',run(`(()=>{reset();her('hey');him('one');him('two');const P=privateNow;privateNow=()=>true;const a=runNote();privateNow=P;return a})()`)==='');
  ok('a newer text still cancels the draft in hand: the reply loop starts over when he adds something, and a finished draft for an older turn is dropped',/if\(pendingReply\)continue;/.test(fnSrc(html,'replyCycle'))&&/const sourceTurn=lastTurn\(\),epoch=lifeEpoch,obsolete=/.test(fnSrc(html,'deliver'))&&(fnSrc(html,'deliver').match(/if\(obsolete\(\)\)\{typ\(0\);return\}/g)||[]).length>=2);
});

// ---- 2. Late replies: the real reason or none ----
guard('late replies',()=>{
  // Second pass: the reason has to be on record. Her shift comes from her roster, an activity from the log the app keeps, and
  // what a schedule rebuilt afterwards says she was "probably doing" is not used.
  run(`function shiftAt(sh,f){const w0=workShift;workShift=()=>sh;try{return f()}finally{workShift=w0}}`);
  const why=(o,w,pre)=>run(`(()=>{reset();S.acts=[];S.doing=null;${pre||''};return sched(${JSON.stringify(o)},()=>lateWhy(Date.now()-50*6e4,50*6e4,${w||1}))})()`);
  ok('on shift when he texted (her roster for that day): that is the reason, and no other story',/The reason is on record: you were on shift at H-E-B when he texted\. If you say why, that is the reason, in a few words\. No other story\./.test(run(`(()=>{reset();S.acts=[];S.doing=null;return shiftAt({start:8,end:16},()=>lateWhy(Date.now()-50*6e4,50*6e4,1))})()`)));
  ok('a logged activity that keeps a phone out of her hand is named as it was: a game from the log, a shower still going on',/you were playing Terraria when he texted/.test(why({},1,`S.acts=[{id:'a1',what:'Playing Terraria',started:Date.now()-70*6e4,ended:Date.now()-20*6e4}]`))&&/you were taking a shower when he texted/.test(why({},1,`S.doing={id:'a2',what:'Taking a shower',at:Date.now()-55*6e4,state:'active',mins:20,due:Date.now()-35*6e4}`)));
  ok('asleep: she just saw it, no big apology',/You were asleep when he texted and just saw it\. No big apology needed/.test(why({mode:'sleep',what:'Sleeping'})));
  const none=why({what:'At home'});
  ok('nothing on record kept her: she is told not to name a reason or claim she already answered',/What you were doing when he texted is not on record, so do not name a reason: no excuse, and no claim that you already answered\. Just answer him\./.test(none)&&!/forgot|caught up in life|lost track/.test(none));
  ok('two texts from him while she was away are just how he texts, not him chasing her',/He sent 3 texts in that time\. Read them together: more than one text is just how he texts, not him chasing you\./.test(why({what:'At home'},3))&&!/He sent/.test(none));
  ok('the made-up excuses are gone from the app: no "make up your own reason", no "i swear i sent that", no "completely forgot", no "double-texted you because you disappeared"',!/Make up your own reason|i swear i sent that|never hit send|double-texted you because you disappeared/.test(code)&&!/completely forgot|caught up in life/.test(fnSrc(html,'replyCycle'))&&/if\(sheWasGone&&!gateNote\)gateNote\+=lateWhy\(firstWaiting,goneFor,waiting\);/.test(fnSrc(html,'replyCycle')));
  ok('when he needs her the story is still skipped altogether: one short sorry, then it is about him',/You are only seeing this now, '\+ago\(goneFor\)\+' late\. One short sorry for that, then it is all about him\./.test(fnSrc(html,'replyCycle')));
  const mad=run(`(()=>{reset();S.waitedFor='';S.history=[{role:'user',content:'k',t:Date.now()-41e5},{role:'assistant',content:'Ok',t:Date.now()-4e6},{role:'user',content:'wyd',t:Date.now()}];recordFeeling({f:'hurt',n:9,why:'he forgot our plans',cause:'him',at:Date.now()});const upset=emoNeg()&&feelingStrength()>=7;const idle=makesHimWait();const busy=sched({what:'Playing Terraria'},()=>!!makesHimWait());delete S.emo;return upset+'|'+idle+'|'+busy})()`);
  ok('being upset with him no longer makes her sit on his text: no wait when nothing has her busy, and a game or a shower still does',mad==='true|null|true'&&!/waitedMad/.test(code)&&!/emoNeg\(\)\?3\+Math\.random\(\)\*2/.test(code),mad);
});

// ---- 3. Sleeping and waking across midnight (her real schedule, a whole year) ----
guard('sleep and wake',()=>{
  const yr=run(`(()=>{reset();S.nights={};_late={};let asleep=0,past=0,early=0,lateNights=0;const keep=NOW_;
    for(let d=0;d<365;d++){
      for(const [h,m] of [[0,10],[1,30],[3,45],[5,0],[6,59]]){const t=new Date(2027,0,1+d,h,m);NOW_=+t;_bsCache={v:null,at:0};if(realScheduleAt().mode!=='sleep')continue;asleep++;if(+new Date().setHours(7,0,0,0)<=Date.now())past++}
      for(const [h,m] of [[21,0],[22,30],[23,59],[7,5],[9,0]]){NOW_=+new Date(2027,0,1+d,h,m);_bsCache={v:null,at:0};if(realScheduleAt().mode==='sleep')early++}
      if(lateNight(new Date(2027,0,1+d,21)))lateNights++}
    NOW_=keep;_bsCache={v:null,at:0};return JSON.stringify({asleep,past,early,lateNights})})()`),y=JSON.parse(yr);
  ok('every time she is asleep, the wake time the app sets (7:00) is still ahead, on all 365 nights, late nights included: no wake time lands in the past',y.asleep>1200&&y.past===0&&y.lateNights>20,yr);
  ok('she is never counted as asleep before midnight or after seven, so a text at 11:59pm or 7:05am is answered, not parked until a 7:00 that has gone by',y.early===0,yr);
});

// ---- 4. A fact that is no longer true ----
guard('corrections',()=>{
  // Second pass: what is marked outdated says whose fact it is, and only that person's fact is retired (tests/overhaul2.js has the rest).
  const r=run(`(()=>{reset();S.msgCount=120;S.facts={him:['drives a 2015 Freightliner','his mom works at Walmart','likes Terraria'],her:['Her favorite soda is Dr Thunder'],dates:[]};
    him('traded in the freightliner for a 2024 peterbilt');her('finally. also dr thunder is dead to me, big red now');/* third pass: a fact is only retired on a text of that person's about it */
    const gone=goneList([{who:'him',fact:'He drives a 2015 Freightliner.'},{who:'him',fact:'works at Walmart'},{who:'her',fact:'her favorite soda is dr thunder'}]);
    for(const k of ['him','her'])S.facts[k]=factsRetire(k,S.facts[k],gone,S.history);
    S.facts.him.push('drives a 2024 Peterbilt');him('you remember what i drive');const p=sysDynamic();
    return JSON.stringify({him:S.facts.him,her:S.facts.her,was:S.facts.was.map(w=>w.side+':'+w.f),gone:/NO LONGER TRUE \\(these were updated in your chats\\. The old version is history: never bring it back as if it were current[^\\n]*\\): drives a 2015 Freightliner; Her favorite soda is Dr Thunder\\n/.test(p),now:/WHAT YOU KNOW ABOUT HIM[^\\n]*drives a 2024 Peterbilt/.test(p),old:/WHAT YOU KNOW ABOUT HIM[^\\n]*2015 Freightliner/.test(p)})})()`),o=JSON.parse(r);
  ok('a fact marked as no longer true is retired even when the wording is not a letter-for-letter copy, and a fact about someone else is left alone',o.him.join('|')==='his mom works at Walmart|likes Terraria|drives a 2024 Peterbilt'&&o.her.length===0,r);
  ok('the retired fact is kept as history, and she is told it is no longer true while the new one is what she knows',o.was.join('|')==='him:drives a 2015 Freightliner|her:Her favorite soda is Dr Thunder'&&o.gone&&o.now&&!o.old,r);
  ok('after two weeks the reminder stops for a text about something else, the history itself stays, and the reminder is back the moment he is on that subject',run(`(()=>{reset();S.msgCount=120;S.facts={him:['a','b'],her:[],dates:[],was:[{f:'drives a 2015 Freightliner',side:'him',at:Date.now()-15*864e5}]};him('hey');const a=/NO LONGER TRUE/.test(sysDynamic());her('hey');him('guess what the freightliner did today');return a+'|'+S.facts.was.length+'|'+/NO LONGER TRUE[^\\n]*drives a 2015 Freightliner/.test(sysDynamic())})()`)==='false|1|true');
  ok('a save from before this version (no history list yet) reads fine, and nothing is retired when nothing is marked',run(`(()=>{reset();S.msgCount=120;S.facts={him:['likes Terraria'],her:[],dates:[]};const k=factsRetire('him',S.facts.him,goneList([]));him('hey');const p=sysDynamic();return k.join()+'|'+('was' in S.facts)+'|'+/NO LONGER TRUE/.test(p)})()`)==='likes Terraria|false|false');
  ok('learning from the chat goes through that step: what the model marks as outdated is retired, never just filtered out',/const gone=goneList\(j\.outdated\),stamp=Date\.now\(\),backs=\[\],before=\{\},dropped=\[\];for\(const k of \['him','her'\]\)\{S\.facts\[k\]=factsRetire\(k,S\.facts\[k\],gone,source\);/.test(fnSrc(html,'extractFacts'))&&!/filter\(f=>!gone\.includes/.test(fnSrc(html,'extractFacts')));
  ok('which note wins when two disagree is said once, and only when she has notes that could (second pass: and not on a bare "hey", see overhaul2)',run(`(()=>{reset();S.msgCount=120;him('what do i drive again');const a=/IF TWO NOTES DISAGREE/.test(sysDynamic());S.memory='He drives a truck.';const p=sysDynamic();return a+'|'+(p.match(/IF TWO NOTES DISAGREE: what he tells you in this chat about himself wins, then YOUR FIXED BACKGROUND and your own history, then the lists of facts, and a summary or diary line comes last\\. A detail none of them settles stays unsettled: say you are not sure\\./g)||[]).length})()`)==='false|1');
  ok('nothing she remembers and he asks about it: she is still told not to make it up',/nothing in your memory clearly matches\. Unless it is in this chat, do not make it up\. Say you do not remember exactly and ask him\./.test(fnSrc(html,'recallNote')));
});

// ---- 5. Words that open text after text ----
guard('openers',()=>{
  const tic=list=>run(`(()=>{reset();S.msgCount=120;${list.map(([r,t])=>(r==='h'?'him':'her')+'('+JSON.stringify(t)+');').join('')}return sysDynamic()})()`);
  ok('three of her recent texts opening with the same filler word: she is told to start with the point',/Several of your recent texts opened with "wait"\. Start this one with the point itself\./.test(tic([['h','hey'],['s','wait what happened to the truck'],['h','it broke down'],['s','wait i thought you fixed it'],['h','nope'],['s','wait so you are stuck'],['h','yeah it sucks']])));
  ok('a laugh or a "yeah" is how people text and is never flagged, and a filler word that is the whole text does not count',!/Several of your recent texts opened/.test(tic([['h','hey'],['s','lol what happened'],['h','the truck'],['s','lol i knew it'],['h','nope'],['s','lol you are stuck'],['s','wait'],['s','wait'],['s','wait'],['h','yeah it sucks']])));
  ok('her built-in list of everyday words no longer hands her "wait" and "honestly" as examples',/the same ones everybody repeats \("lol", "yeah", "ok", "true"\)\./.test(run('sysPersonality()'))&&run('sysPersonality().length')<21000);
});

// ---- 6. Looking at the prompt changes nothing ----
guard('read only',()=>{
  const r=run(`(()=>{reset();S.msgCount=120;S.memory='He drives a truck.';S.facts={him:['drives a truck'],her:[],dates:[]};her('how was your day');him('finally got the truck fixed');him('took them long enough lmao');him('anyway what are you doing');
    const a=JSON.stringify(S);const b=sbxWith(()=>({stat:sysPersonality(),dyn:sysDynamic(),turns:timedHistory()}));const c=JSON.stringify(S);
    sysPersonality();const d1=sysDynamic();const mid=JSON.stringify(S);const d2=sysDynamic();const end=JSON.stringify(S);
    return [a===c,b.dyn.length>3000,d1===d2,mid===end].join('|')})()`);
  ok('the preview in the character panel builds everything she is told and leaves her saved state exactly as it was',r.split('|')[0]==='true'&&r.split('|')[1]==='true',r);
  ok('building it twice for the same moment gives the same text and changes nothing the second time',r.split('|')[2]==='true'&&r.split('|')[3]==='true',r);
});

// ---- 7. Channels, saves and the protected parts ----
guard('the rest',()=>{
  ok('an Instagram DM is answered from its own turns: the run of texts in the main chat does not leak into it',run(`(()=>{reset();her('hey');him('one in the main chat');him('two in the main chat');const dm=[{role:'user',content:'what color is your blanket',t:NOW_}];return hisRunText(dm).join('|')+'#'+canonPick(dm).map(x=>x.id).join()})()`).startsWith('what color is your blanket#'));
  ok('with notifications on the app still never texts first itself, so a first text cannot come from both places',/if\(S\.serverUrl&&S\.pushToken\)/.test(fnSrc(html,'maybeInitiate').slice(0,400)));
  ok('a returning save keeps every text, fact and setting, and gains nothing it did not have until something is retired',run(`(()=>{reset();S.msgCount=300;S.facts={him:['drives a truck'],her:['hates cilantro'],dates:['2026-12-01: first talked']};S.charEdit={texting:'She texts in lowercase.'};S.history=[{role:'user',content:'you up',t:NOW_-36e5},{role:'assistant',content:'barely',t:NOW_-35e5}];const keep=JSON.stringify([S.history,S.facts,S.charEdit]);sysPersonality();sysDynamic();return JSON.stringify([S.history,S.facts,S.charEdit])===keep})()`)===true);
  const V=+(html.match(/const APP_VERSION='(\d+)'/)||[])[1],PV=+(prev.match(/const APP_VERSION='(\d+)'/)||[])[1];
  ok('the page before this one is the version before this one',V===314&&PV===311,[V,PV]);/* 314: 312 and 313 were never released, so the page to go back to is the live 311 page */
  ok('one new request and only one, the voice step of 314 (one more fetch, one more mention of the text service); picture services and helper calls are asked exactly as often as the version before',[[/fetch\(/g,1],[/openrouter\.ai/g,1],[/api\.venice\.ai/g,0],[/replicate/gi,0],[/orChat\(/g,0]].every(([re,d])=>(html.match(re)||[]).length===(prev.match(re)||[]).length+d),[/fetch\(/g,/openrouter\.ai/g,/api\.venice\.ai/g,/replicate/gi,/orChat\(/g].map(re=>(html.match(re)||[]).length-(prev.match(re)||[]).length));
});
finishedRun=true;console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
