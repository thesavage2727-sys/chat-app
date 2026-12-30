// Run before every push, after tests/voice.js:  node tests/reconcile.js
// Version 310: one story for her two friends, Ballinger as her hometown, the same facts in her texts, her DMs and the second look, saved claims
// against her fixed favorites, the questions her own history missed, and not discovering the same thing twice. Made-up saves, a pretend clock,
// no network, no keys, no cost. These checks show what she is TOLD and what the app does to saved data. They cannot show how her real replies read.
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
const OLD_FRIENDS=/through a coworker|met through Mariana/;

// ---- 1. Her two friends: one story ----
guard('friends',()=>{
  run(`reset();him('how did you meet mariana and nicole')`);
  ok('asked how she met them, everything she is handed tells one story: Mariana from middle school in Ballinger and track, Nicole from work (it used to hold both stories at once)',!OLD_FRIENDS.test(all())&&/met in middle school in Ballinger, when Mariana walked up to the new kid, and they ran track together/.test(all())&&/met at H-E-B as coworkers/.test(all())&&/She walked up to you when you were the new kid in middle school in Ballinger/.test(all()));
  run(`reset();him('lol');her('what');him('nothing just bored')`);
  ok('the old stories are not in a chat that never mentions the friends either, nor in what her server gets',!OLD_FRIENDS.test(all())&&run(`getInnerCircle().filter(p=>p.core&&FRIENDS[p.name]).every(p=>p.who===friendWho(p.name)&&p.met===FRIENDS[p.name].met)`)===true);
  ok('her circle, her own history and the first-time setup all read from the one definition',run(`INNER_CIRCLE.filter(p=>FRIENDS[p.name]).every(p=>p.who===friendWho(p.name))&&canonText(CANON.find(e=>e.id==='friends')).includes(FRIENDS.Mariana.you)&&canonText(CANON.find(e=>e.id==='friends')).includes(FRIENDS.Nicole.you)`)===true&&!OLD_FRIENDS.test(html.replace(/const FRIENDS_OLD=[^\n]*\n[^\n]*\n/,'').replace(/\/\/[^\n]*/g,'')));
  ok('the two wordings of each friend say the same things (about her, and to her)',run(`[/middle school/,/Ballinger/,/track/].every(r=>r.test(FRIENDS.Mariana.met)&&r.test(FRIENDS.Mariana.you))&&[/H-E-B/,/coworkers/,/gaming/].every(r=>r.test(FRIENDS.Nicole.met)&&r.test(FRIENDS.Nicole.you))`)===true);
  const got=JSON.parse(run(`(()=>{reset();S.npcs=[{name:'Mariana',nick:'Mari',core:true,who:FRIENDS_OLD.Mariana.who,role:'best friend',met:'met through a coworker at H-E-B',trust:91,mood:'annoyed',notes:['owes her 20'],storyline:'fighting with her boyfriend again',lastUpdate:5,lastContact:77},{name:'Nicole',nick:'Nic',core:true,who:'close friend, met through Mariana, moved to Abilene last month, has a cat named Beans',role:'close friend',met:'met through Mariana',trust:70,notes:[]},{name:'Nicole',who:'a regular at her register, older lady',trust:20},{name:'Dana',who:'new coworker, met through Mariana',met:'through Mariana',trust:30}];S.peopleVersion=4;initNPCs();const a=JSON.stringify(S.npcs);initNPCs();const again=a===JSON.stringify(S.npcs);S=JSON.parse(JSON.stringify(S));initNPCs();return JSON.stringify({again,reload:a===JSON.stringify(S.npcs),v:S.peopleVersion,n:S.npcs})})()`));
  ok('a save from before: the shipped line is replaced, and what she has lived with them is kept (trust, mood, notes, storyline, contact)',got.v===5&&got.n[0].who===run(`friendWho('Mariana')`)&&got.n[0].trust===91&&got.n[0].mood==='annoyed'&&got.n[0].notes[0]==='owes her 20'&&got.n[0].storyline==='fighting with her boyfriend again'&&got.n[0].lastContact===77,got.n[0]);
  ok('a line somebody rewrote keeps everything but the old "met through" clause',got.n[1].who==='close friend, met at H-E-B as coworkers, where trading customer complaints and memes turned into gaming together, moved to Abilene last month, has a cat named Beans',got.n[1].who);
  ok('someone else called Nicole, and a person who really was met through Mariana, are left exactly as they were',got.n[2].who==='a regular at her register, older lady'&&got.n[2].met===undefined&&got.n[3].who==='new coworker, met through Mariana'&&got.n[3].met==='through Mariana',got.n.slice(2));
  ok('running it again, and saving and loading, changes nothing more',got.again&&got.reload);
  for(const [q,re] of [['how do you know mari',/friends/],['is nic the one from work',/friends/],['who did you meet at work',/friends/]])ok('her own history comes up for: '+q,re.test(picks(q)),picks(q));
  ok('"which one ran with you" takes its subject from the texts just before it',run(`(()=>{reset();him('tell me about mariana and nicole');her('ok what about them');him('which one ran with you');return canonPick().map(x=>x.id).join()})()`)==='friends');
  ok('friends can know she likes him; what he confides, anything intimate and her private drawings stay with her',/Both can know you like him\. What he tells you in confidence, anything intimate between you two and your private drawings stay with you/.test(run(`canonText(CANON.find(e=>e.id==='friends'))`)));
});

// ---- 2. Ballinger is her hometown ----
guard('hometown',()=>{
  ok('the town, having graduated there, a classroom of the past and somebody called Tyler are not "a life she no longer has"; being enrolled and having a brother still are',run(`[STALE_LIFE.test('visit Ballinger'),STALE_LIFE.test('graduated in Ballinger'),STALE_LIFE.test('texted Tyler from work'),STALE_LIFE.test('walked past her old classroom'),STALE_LIFE.test('went to class'),STALE_LIFE.test('studied for finals'),STALE_LIFE.test('called her brother')].join()`)==='false,false,false,false,true,true,true');
  ok('the panel no longer flags her hometown or "not in college" in his own wording; her having a brother, and her parents still living in Ballinger, are flagged; his brother is not',run(`JSON.stringify([charClashes('You grew up in Ballinger and graduated there.').length,charClashes('You are not in college.').length,charClashes('Your little brother Tyler is annoying.').length,charClashes('Your parents still live in Ballinger.').length,charClashes('His little brother plays too. A coworker named Tyler.').length,charClashes('You are in college at Angelo State.').length])`)==='[0,0,1,1,0,1]');
  ok('being "back there" means her parents\' place in Austin, not the town she is from',run(`[BACK_THERE.test('Ballinger'),BACK_THERE.test('Austin'),BACK_THERE.test('her parents house')].join()`)==='false,true,true');
  const sw=JSON.parse(run(`(()=>{reset();S.lifeFix288=0;S.memory='Grew up in Ballinger. Likes games. Her brother Tyler called. She has finals at Angelo State.';S.journal={'2026-12-01':'ran track in Ballinger with Mariana','2026-12-02':'studied on campus all day','2026-12-03':'the new girl at work is nice'};S.core={favorites:'color: mustard yellow; show: Vinland Saga',fixed:1};S.goals=['plan the high school graduation reunion','finish her degree'];S.nightNotes={a:'thought about her old classroom in Ballinger'};oneLife();const once=JSON.stringify([S.memory,S.journal,S.core.favorites,S.goals,S.nightNotes,S.retired.length]);oneLife();S=JSON.parse(JSON.stringify(S));oneLife();return JSON.stringify({memory:S.memory,journal:S.journal,fav:S.core.favorites,goals:S.goals,night:S.nightNotes,retired:S.retired.map(r=>r.from+'|'+r.key+'|'+r.text),again:once===JSON.stringify([S.memory,S.journal,S.core.favorites,S.goals,S.nightNotes,S.retired.length])})})()`));
  ok('an old save brought in: "Grew up in Ballinger" and the journal day about running track there stay (they used to be deleted)',sw.memory==='Grew up in Ballinger. Likes games.'&&sw.journal['2026-12-01']==='ran track in Ballinger with Mariana'&&sw.journal['2026-12-03']==='the new girl at work is nice'&&sw.night.a==='thought about her old classroom in Ballinger',sw);
  ok('her favorites line is left alone (her show used to be overwritten with Dragon Ball Z), and a goal about a graduation reunion stays',sw.fav==='color: mustard yellow; show: Vinland Saga'&&sw.goals.join('|')==='plan the high school graduation reunion',[sw.fav,sw.goals]);
  ok('what is really gone (a brother, being enrolled) is taken out of use but kept, not thrown away',sw.retired.join(' ## ')==='goals||finish her degree ## memory||Her brother Tyler called. ## memory||She has finals at Angelo State. ## journal|2026-12-02|studied on campus all day',sw.retired);
  ok('running it again, and saving and loading, changes nothing more',sw.again);
  ok('a save that already went through it is not touched at all',run(`(()=>{reset();S.lifeFix288=4;S.memory='Her brother Tyler called.';S.journal={a:'on campus'};oneLife();return S.memory+'|'+S.journal.a+'|'+(S.retired||[]).length})()`)==='Her brother Tyler called.|on campus|0');
  ok('her own history says the same: moved for her dad\'s work, Ballinger from middle school, parents in Austin, her own place in San Angelo, H-E-B, no college',/You are 26 and an only child\. Your family moved for your dad's work until that ended in Ballinger, Texas, when you were in middle school; Ballinger is what you call home\. Your parents live in Austin now\..*San Angelo\. You are a cashier at H-E-B.*You are not in college/.test(run(`canonText(CANON.find(e=>e.id==='bio'))`)));
});

// ---- 3. The same facts in every channel ----
guard('channels',()=>{
  ok('her age is one number everywhere: 26 from his guide, and the second look no longer measures her against a 21-year-old',run('reset();herAge()')===26&&!/21-year-old|21 year old/.test(html)&&/phrases no '\+herAge\(\)\+'-year-old would text/.test(html)&&/a real 26 year old woman/.test(server()));
  ok('a birthday still adds a year, once',run(`(()=>{reset();S.bday={m:6,d:5,since:+new RealDate(2026,11,23)};return herAge(new Date(2027,5,4))+','+herAge(new Date(2027,5,6))+','+herAge(new Date(2028,5,6))})()`)==='26,27,28');
  const dm=JSON.parse(run(`(()=>{reset();him('im so tired');her('go to bed then');him('lol ok');const dm={list:[{role:'assistant',content:'saw your story',t:NOW_-6e4},{role:'user',content:'is mustard your favorite color',t:NOW_}],r:room(),read:null};const d=dmNow(dm,'','');return JSON.stringify({dm:/YOUR OWN HISTORY[^\\n]*\\n- Pastel pink is your favorite color/.test(d),text:/Pastel pink/.test(sysDynamic()),critic:/HER OWN HISTORY THAT APPLIES HERE[^\\n]*\\n- Pastel pink/.test(canonTruth(dm.list)),criticText:canonTruth(null)})})()`));
  ok('a question asked in her Instagram DM is answered from her own history, picked from the DM itself',dm.dm===true,dm);
  ok('and the text chat going on at the same time gets nothing from it (and the DM gets nothing from the text chat)',dm.text===false&&dm.criticText===''&&run(`(()=>{reset();him('do you remember zombie trailer park');const dm={list:[{role:'user',content:'nice pic',t:NOW_}],r:room(),read:null};return /Zombie Trailer Park/.test(dmNow(dm,'',''))})()`)===false);
  ok('the second look is handed the same facts, so a draft that got her history right is not corrected back',dm.critic===true&&html.includes("canonTruth(dm?dm.list:null)+'Check these things:"));
  ok('a public post gets none of it: the post and caption writers do not call the lookup',['canonNote(','canonPick(','canonTruth('].every(c=>(html.match(new RegExp(c.replace('(','\\('),'g'))||[]).length<=({'canonNote(':3,'canonPick(':4,'canonTruth(':2})[c]));
  ok('in a private moment nothing is added to a DM either',run(`(()=>{reset();const dm={list:[{role:'user',content:'is mustard your favorite color',t:NOW_}],r:room(),read:null};const P=privateNow;privateNow=()=>true;const n=canonNote(dm.list);privateNow=P;return n})()`)==='');
});

// ---- 4. Saved claims against her fixed favorites ----
guard('claims',()=>{
  const CASES=[['Her favorite color is mustard, not pink',''],['Her favorite games are Skyrim and Halo',''],['her favorite color is not pink',''],['Her favorite anime is Naruto',''],['her favorite singer is Adele',''],
    ["Jesse's favorite game is Halo",1],['his favorite color is green',1],['her favorite game on N64 is Ocarina of Time',1],['her second favorite game is Apex',1],['her favorite Mario game is Double Dash',1],['she used to play Halo a lot',1],['her favorite game used to be Halo',1],['she bought mustard yarn',1],['her favorite color might be mustard',1],
    ['Her favorite color is pastel pink',1],['her favorite game is Resident Evil 4',1],['her favorite games are Resident Evil 4, Apex and Terraria',1],['my favorite anime is JJK',1],['her favorite singer is Mariah Carey',1],['she loves tacos',1]];
  for(const [s,want] of CASES)ok((want===''?'dropped: ':'kept: ')+s,run(`canonKeep(${JSON.stringify(s)})`)===(want===''?'':s),run(`canonKeep(${JSON.stringify(s)})`));
  ok('a line with one false claim in it keeps the rest',run(`canonKeep('She crochets. Her favorite anime is Naruto. She works at H-E-B.')`)==='She crochets. She works at H-E-B.');
  run(`reset();S.facts={her:['Her favorite color is mustard, not pink','She crochets. Her favorite games are Skyrim and Halo.','her favorite game on N64 is Ocarina of Time'],him:['his favorite game is Halo']};him('what are you making')`);
  ok('what she once said is handed back without the false claims, here and on her server, and his own favorite is untouched',run(`(()=>{const d=sysDynamic(),f=syncData().facts;return [/favorite color is mustard/.test(d),/Skyrim/.test(d),/She crochets\\./.test(d),/Ocarina of Time/.test(d),f.her.join('|'),f.him.join('|'),S.facts.her.length].join(' ~ ')})()`)==='false ~ false ~ true ~ true ~ She crochets.|her favorite game on N64 is Ocarina of Time ~ his favorite game is Halo ~ 3');
  const fav=run(`(()=>{reset();S.core={favorites:'color: chartreuse; show: New Girl; food: tacos',fixed:1};const a=[coreNow().favorites,syncData().core.favorites,coreText().split('\\n').find(x=>/^favorites/.test(x)),S.core.favorites].join(' ~ ');return a})()`);
  ok('a made-up favorites line: she and her server are told her real color and her 10/10 show, the rest of the line stays, and what is saved is not rewritten',fav.startsWith('color: pastel pink; show: Avatar: The Last Airbender; food: tacos ~ color: pastel pink; show: Avatar: The Last Airbender; food: tacos ~ favorites: color: chartreuse; show: New Girl; food: tacos ~ color: chartreuse; show: New Girl; food: tacos'),fav);
  ok('the panel shows the difference for review',run(`(()=>{reset();S.core={favorites:'color: chartreuse; show: New Girl; food: tacos',fixed:1};return JSON.stringify(favClashes())})()`)==='[{"line":"color: chartreuse","now":"pastel pink"},{"line":"show: New Girl","now":"Avatar: The Last Airbender"}]'&&html.includes("for(const x of favClashes())out.push({where:'Her favorites'"));
  ok('once he rewrites that line himself, his wording is the later decision and is used as written; saving the panel without touching it marks nothing',run(`(()=>{reset();S.core={favorites:'color: chartreuse; show: New Girl',fixed:1};saveCore(coreText());const untouched=S.core.favAt===undefined&&coreNow().favorites==='color: pastel pink; show: Avatar: The Last Airbender';saveCore('favorites: color: black; show: The Office');return untouched+'|'+coreNow().favorites+'|'+(S.core.favAt>0)+'|'+favClashes().length})()`)==='true|color: black; show: The Office|true|0');
  ok('the first-time setup is told her fixed favorites instead of being asked to invent them, with no extra request',html.includes("her favorites, already decided (use exactly these where they apply): color pastel pink; video game Resident Evil 4; anime Jujutsu Kaisen; artist Mariah Carey; a show she rates 10/10, Avatar: The Last Airbender")&&(html.match(/orChat\(/g)||[]).length===(prev.match(/orChat\(/g)||[]).length);
});

// ---- 5. Questions her own history missed ----
guard('questions',()=>{
  for(const [q,want] of [['what was your childhood like','kid'],['have you ever been in a relationship','past'],['did you ever have a boyfriend','past'],["what's your favorite tv show",'atla'],['are you shy','home'],['what do you like about me','likehim'],['what games did you grow up playing','gearly,gpc'],['why do you like Toji and Illumi and Zuko','illumi,toji,atla'],['what music did you grow up on','music'],['what are you playing lately','gnow']])ok(q+' -> '+want,picks(q)===want,picks(q));
  for(const q of ['lol','im heading to bed','today was fine','ok','what time is it'])ok('nothing for: '+q,picks(q)==='',picks(q));
  ok('"who did you main" means Wraith after Apex and Fox after Smash',run(`(()=>{reset();him('did you play apex');her('for like four years');him('who did you main');const a=canonPick().map(x=>x.id).join();reset();him('you ever play smash');her('all the time on the n64');him('who did you main');return a+'|'+canonPick().map(x=>x.id).join()})()`)==='gfav,apex|gearly');// second part of 310: Apex now also brings its own entry after her favorites
  ok('a plain "lol" after something of hers brings nothing along',run(`(()=>{reset();him('do you remember zombie trailer park');her('WHAT');him('lol');return canonPick().length})()`)===0);
  ok('never more than three entries or 1300 characters, and three only when he lists three things',run(`(()=>{reset();him('anime, games, music, movies, crochet, your friends and your parents');const p=canonPick();return p.length<=3&&p.reduce((a,x)=>a+x.text.length,0)<=1300})()`)===true&&picks('what games did you grow up playing').split(',').length===2);
  ok('what she likes about him is only what this chat has shown: no made-up facts about him',/only ones this chat has actually shown you/.test(run(`canonText(CANON.find(e=>e.id==='likehim'))`)));
  ok('what she is watching and whether her story is started come from her current state, not from where she started',/Vinland Saga is the one you had going\. What you are watching NOW is whatever YOUR DAY and this chat say/.test(run(`canonText(CANON.find(e=>e.id==='anime'))`))&&/begun only if YOUR PROJECTS or this chat say so/.test(run(`canonText(CANON.find(e=>e.id==='make'))`))&&!/What you are watching now is Vinland Saga|you have not started it/.test(html));
  ok('the fixed part of what she is told is still under its size limit',run('reset();sysPersonality().length')<21000);
});

// ---- 6. Not discovering the same thing twice ----
guard('discoveries',()=>{
  const k=JSON.parse(run(`(()=>{reset();him('i played resident evil 4 on ps2');her('oh me too');hours(5);return JSON.stringify(openerForHim())})()`));
  ok('he said he played it on PS2: later she does not ask whether he ever played it, she has one thing that has not come up (the remake)',k.kind==='kept'&&/whether he ever tried the remake/.test(k.text)&&!/whether he ever played it/.test(k.text)&&/Nothing he already answered/.test(k.text)&&k.text.length<=400,k);
  ok('when everything on her side has already come up, there is nothing to "keep thinking about"',run(`(()=>{reset();him('i played resident evil 4 on ps2 and the remake, leon is the goat. also apex arenas with wraith and terraria');her('oh me too');hours(5);return openerForHim().kind})()`)!=='kept');
  ok('once she has come back to it with that one thing, it is over: a day later nothing more is offered about it, whatever he answered',run(`(()=>{reset();him('i played resident evil 4 on ps2');her('oh me too');hours(5);her('did you ever try the remake');hours(0.1);him('nah im good on that');her('your loss');hours(28);return openerForHim().kind})()`)!=='kept');
  ok('he said the game from her list first: she comes back with a different one',run(`(()=>{reset();him('raft wars was the best flash game');her('WAIT');hours(5);return openerForHim().text})()`).includes('has not come up: The Last Stand games.'));
  ok('something he brought up himself is never offered later as something she "has not brought up"',run(`(()=>{reset();him('avatar the last airbender is my favorite show ever');her('same');hours(30);let n=0;for(let i=0;i<40;i++){NOW_+=864e5;const o=openerForHim();if(o.kind==='own'&&/Avatar/.test(o.text))n++}return n})()`)===0);
  ok('what she remembers counts too, not only the recent chat',run(`(()=>{reset();S.memory='He told her he grew up on Rocky and Terminator.';S.facts={him:['he ran track in high school'],her:[]};him('hey');her('hey');hours(6);let bad=0;for(let i=0;i<40;i++){NOW_+=864e5;const o=openerForHim();if(o.kind==='own'&&/Rocky|ran in school/.test(o.text))bad++}return bad})()`)===0);
  ok('a new save does not presume she knows his hobbies, and does not claim she knows nothing: she checks first',run(`(()=>{reset();him('hey');her('hey');hours(6);for(let i=0;i<12;i++){NOW_+=864e5;const o=openerForHim();if(o.kind==='own')return o.text}return ''})()`).includes('If the chat already shows he does, build on that.'));
  const op=run(`(()=>{reset();him('night');her('night');hours(20);openedSet(' she found a pattern they can both make',NOW_);her('you home yet');hours(0.05);him('yeah');him('just got in');him('why');him('whats up');const a=!!openedNow();her('come over');hours(0.02);him('ok');her('k');hours(0.02);him('omw');const b=!!openedNow();her('k');hours(0.02);him('here');return a+'|'+b+'|'+!!openedNow()+'|'+String(S.opened)})()`);
  ok('one answer sent as four quick texts counts once: the reason is still with her for his second and third reply, and gone at the fourth',op==='true|true|false|undefined',op);
  ok('if he has moved on to something else she goes with him, and a finished thing is not repeated',/If he has moved on to something else, go with him: it can wait or be dropped\. If you already said it, it is said/.test(run(`(()=>{reset();him('night');her('night');hours(20);openedSet(' x',NOW_);her('hey');hours(0.05);him('did you see the game');return carryNote()})()`)));
});

// ---- 7. Relationship wording, and what was left alone ----
guard('relationship',()=>{
  const p=run('reset();characterFull()');
  ok('jealousy needs a real reason and can be asked about plainly; a name for him needs no origin story; being hurt has more than one way out',/Jealousy with you is quiet and needs a real reason: then one light question or, with trust, saying what bothers you\./.test(p)&&/His name or a plain endearment is fine; a nickname comes only from something that happened between you two\./.test(p)&&/You may say it is nothing first, or just say it, or ask for a little time\./.test(p)&&!/You get jealous faster than you would ever admit|You say it is nothing the first time he asks/.test(p));
  ok('her own history on jealousy agrees: quiet, a light question early, a direct one with trust, never an invented rival',/Jealousy with you is quiet\..*His ordinary friendships do not set it off.*You never invent a rival/.test(run(`canonText(CANON.find(e=>e.id==='jealous'))`)));
  ok('NOT changed, on purpose: jealousyNote and separationNote belong to the protected side. They still disagree with the lines above (see the write-up)',['jealousyNote','separationNote'].every(n=>fnSrc(html,n)!==null&&fnSrc(html,n)===fnSrc(prev,n)));
});

// ---- 8. Notes are still not her texts ----
guard('notes',()=>{
  run(`reset();him('hey');her('hi');S.history.push({role:'assistant',content:'[changed into pajamas]',t:NOW_,note:true});him('[changed into my work clothes] lol');`);
  ok('her wardrobe note reaches no part of what the model or her server reads, and the same words typed by him are kept',!/changed into pajamas/.test(all()+run(`JSON.stringify(timedHistory())`))&&/\[changed into my work clothes\] lol/.test(run(`timedHistory().at(-1).content`))&&/\[changed into my work clothes\] lol/.test(run(`syncData().history.at(-1).content`)));
});
(async()=>{
  try{
    const dup=await run(`(async()=>{reset();him('night');her('night');hours(20);S.serverUrl='https://x.test';S.pushToken='t';const F=fetch,t0=NOW_;let n=0;fetch=async()=>{n++;return {ok:true,status:200,json:async()=>({pending:[{text:'you home yet',t:t0},{text:'you home yet',t:t0}],lastInitiate:t0,why:'she found a pattern they can both make'})}};try{await readPending();await readPending()}catch(e){}fetch=F;const r=[S.history.filter(m=>m.srv).length,S.opened&&S.opened.why,n,S.history.filter(m=>m.role==='assistant').length].join('|');delete S.serverUrl;delete S.pushToken;return r})()`);
    ok('the same server text delivered twice in one read and again in the next arrives once, with its reason, and no extra request is made (made-up server answer)',dup==='1|she found a pattern they can both make|2|2',dup);
  }catch(e){n++;bad++;console.log('CRASH pending: '+String(e&&e.message).slice(0,200))}
  finishedRun=true;console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{finishedRun=true;console.log('CRASH',e);process.exit(1)});
