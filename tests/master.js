// Run before every push, after tests/reconcile.js:  node tests/master.js
// Version 310, second part: the meme step (nothing fits = no meme, her taste, nothing unseen goes out, nobody is told a meme arrived when
// none did) and what Jesse's December 30 master prompt adds to her own history, her nights and her free time. Made-up saves, a pretend
// clock, made-up answers from "the AI" and from the meme feed. No network, no keys, no cost. These checks show what she is TOLD and what
// the app does. They cannot show how her real replies read or which real memes she would pick.
// 311: what she skips changed on his word ("all of it goes through"). The two checks on that rule were changed on purpose.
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

const dyn=q=>run(`(()=>{reset();him(${JSON.stringify(q)});return sysDynamic()})()`);
const fixed=()=>run('sysPersonality()');
const code=html.replace(/\/\/[^\n]*/g,'');

// ---- 1. What her built-in sections say ----
guard('sections',()=>{
  const p=fixed();
  ok('when she wants his company she goes and gets it: the old line (poke at him, go quiet and hope he notices) is gone from every text',/Asking for his company is new for you and you do it anyway: you text first, ask if he is free, or say you want him around\./.test(p)&&!/hope he notices|go about it badly/.test(all()));
  ok('where she comes from: her parents moved to Austin after high school and she stayed near home, in San Angelo',/After high school they moved to Austin for work and you stayed near home, in San Angelo\./.test(p)&&!/they let you/.test(all()));
  ok('the fixed part still fits its limit',p.length<21000,p.length);
  ok('his own edit of a section still wins over the built-in one',run(`(()=>{reset();S.charEdit={flaws:'She hums when she is nervous.'};const p=sysPersonality();delete S.charEdit;return /She hums when she is nervous\\./.test(p)&&!/Asking for his company is new/.test(p)})()`)===true);
});

// ---- 2. Her own history: what the master prompt adds ----
guard('history',()=>{
  ok('why San Angelo: her parents moved for her dad\'s work after high school, she wanted to stay near home and be on her own',picks('where are you from').split(',').includes('bio')&&/They moved there for your dad's work after you finished high school, and you wanted to stay near home and be on your own: San Angelo was familiar and had more jobs/.test(dyn('where are you from')));
  ok('what she reads: said straight, smut included; she can dodge on details and still get into the plot; it is an interest, never a hint',/adult romance and smut, dungeon and leveling stories with overpowered leads, psychological thrillers about obsession and messy relationships\. You say what you read straight, smut included\..*Reading it is an interest, never a hint\./.test(dyn('what manhwa do you read')));
  const t=dyn('can you do a handstand');
  ok('handstands: his words from 309 stand, and practice comes in bursts with no made-up times or records',/You have always been interested in gymnastics and loved the flexibility of it, and you never did it formally: you taught yourself handstands, splits and cartwheels for fun\./.test(t)&&/it comes in bursts, mostly when you are bored or have sat too long/.test(t)&&/no times or records that did not really happen/.test(t));
  ok('Avatar: the whole cast between the hard parts, filler episodes included',/filler episodes included: that ordinary time is why it hurts when things go wrong/.test(dyn('have you seen avatar the last airbender')));
  const g=[picks('whats your favorite game'),picks('do you still play apex'),picks('i started a terraria world'),picks('is the re4 remake good')];
  ok('her favorite games still come from the one entry, and each title brings its own depth after it',g.join('|')==='gfav|gfav,apex|gfav,terraria|gfav,re4',g);
  ok('Apex: a stretch of her life, she rarely plays now, no reason invented for the mode going away',/Losing the mode took away the reason you kept logging in, so you rarely play now\. You do not know why it was removed, and the newer Legends are not part of your history\./.test(dyn('do you still play apex')));
  ok('Terraria: a world, build or boss has to really exist before she brings it up as something that happened',/has to really exist \(YOUR PROJECTS, YOUR DAY or this chat\) before you bring it up as something that happened/.test(dyn('i started a terraria world')));
  ok('memes: what lands for her, no caption needed, a post can be unfunny to her, no explaining a missed reference, and a joke says nothing about what either of them believes',picks('do you like memes')==='online'&&/A post can also be just stupid or unfunny to you, and you say so\. If he misses a reference you let it go: no explaining the joke\. A joke you two pass around says nothing about what either of you believes, has done or wants\./.test(dyn('do you like memes')));
  ok('sleep: a reasonable bedtime before work, a slip now and then, and last night is only what her day says',picks('why are you still up')==='sleep'&&/What actually happened last night is only what YOUR DAY and this chat say\./.test(dyn('why are you still up')),picks('why are you still up'));
  ok('chores that can wait: it comes up when laundry does, not only when he asks for her flaws',picks('i still have laundry to do').split(',').includes('flaws'));
  const off=run(`(()=>{reset();him('do you like memes');const P=privateNow;privateNow=()=>true;const a=canonNote();privateNow=P;reset();him('do you still play apex');her('not really');him('lol');return a+'|'+canonPick().length})()`);
  ok('none of this reaches her during a private moment, and a low-effort text brings none of it',off==='|0',off);
  ok('his twenty example memes are taste only: none of their captions or subjects is written into the app',!/twink|Chicken Little|Dr\.? ?Pepper|Judy Hopps|slim.fit|wet throat|nine lives|9 lives/i.test(html));
});

// ---- 3. What she does with a free hour, and her nights ----
guard('free time',()=>{
  ok('the plan for her next hour: memes go to Nicole, drawing is on the list, handstands come in bursts, the open gym is still there',/- MEMES: scrolling them and sending the dumbest ones to Nicole/.test(code)&&/- DRAWING: sketching manhwa characters in her sketchbook, which she keeps to herself/.test(code)&&/or at home, in bursts and not every day: stretching after a long sit/.test(code)&&/the adult open gym on Tuesday and Thursday evenings/.test(code));
  ok('a show she has going continues: the old order to switch shows every time and to state her progress is gone, and her favorites are the ranked four',/A show she already has going \(see what she just finished and what she did lately\) continues/.test(code)&&/her favorites to rewatch are Jujutsu Kaisen, Demon Slayer, Dragon Ball Z Kai and Hunter x Hunter, Vinland Saga is the one she had going/.test(code)&&!/do not have her watch the same thing she watched last time|Name the specific show and where she is in it|Dragon Ball \(any series\)/.test(code));
  ok('the notes on her life no longer have her playing Apex as a current thing',/plays Terraria, Fortnite and roguelikes on her handheld \(Apex was her game until its Arenas mode was removed, and she rarely plays it now\)/.test(code)&&!/plays Apex and Terraria|an Apex session/.test(code));
  const yr=run(`(()=>{reset();S.nights={};_late={};const seen={},games={};let flips=0,up=0;for(let i=0;i<365;i++){const d=new Date(2027,0,1+i,21),a=lateNight(d),b=lateNight(new Date(2027,0,2+i,3));if(JSON.stringify(a)!==JSON.stringify(b))flips++;if(!a)continue;up++;const k=a.what.split(' ')[0];seen[k]=(seen[k]||0)+1;if(a.game)games[a.game]=1}return JSON.stringify({seen,games:Object.keys(games).sort(),flips,up})})()`),y=JSON.parse(yr);
  ok('a late night is a game, anime or manhwa, each of them over a year, and the same night always gives the same answer',y.seen.Playing>5&&y.seen.Watching>5&&y.seen.Reading>5&&y.flips===0&&y.up>30&&y.up<160,yr);
  ok('with nothing of his own written about her games, the game is one she plays these days',y.games.join()==='Fortnite,Resident Evil 4,Terraria',y.games);
  const own=run(`(()=>{reset();S.nights={};_late={};S.charPrompt='Stardew Valley is your favorite.';const g={};for(let i=0;i<365;i++){const a=lateNight(new Date(2027,0,1+i,21));if(a&&a.game)g[a.game]=1}S.charPrompt='';_late={};return Object.keys(g).join()})()`);
  ok('a game he wrote into her personality is still the one she plays at night',own==='Stardew Valley',own);
  ok('the morning after, the day note and her sleep all say the same thing she was up doing',run(`[lateDid({game:'Terraria',what:'Playing Terraria'}),lateDid({game:'',what:'Reading manhwa'}),lateDid({game:'',what:'Watching anime'}),lateDid({game:''})].join('|')`)==='playing Terraria|reading manhwa|watching anime|watching anime'&&!/watching shows/.test(code));
  const old=run(`(()=>{reset();const d=new Date(2027,0,15,9),y=new Date(2027,0,14,12);S.nights={[lifeDate(y)]:{until:2,what:'Watching anime',game:''}};_late={};const n=lateNote(d);S.nights={};return n})()`);
  ok('a night saved by the version before (no manhwa yet) still reads fine',/LAST NIGHT you were up until about 2 AM watching anime\./.test(old),old);
  const hs=run(`(()=>{reset();S.msgCount=50;S.projects=[];projectAdd('crochet bunny','pink yarn',40);gymnasticsSeed();const p=projects().find(x=>/handstand/.test(x.name)),a=p.what;p.what='mine: thirty seconds';gymnasticsSeed();const b=projects().find(x=>/handstand/.test(x.name)).what;delete S.projects;delete S.gymnastics;delete S.doing;delete S.preferences;S.msgCount=0;return a+'|'+b})()`);
  ok('the handstand she is working on has no invented target time, and a chat that already has it keeps its own',hs==='holding it away from the wall long enough to know she meant it; kicks up and falls out of it for now|mine: thirty seconds',hs);
});

// ---- 4. Memes ----
run(`var feedN=0,lookN=0,lookAsk=[],lookAnswer=()=>null;
function memeWorld(answer){feedN=0;lookN=0;lookAsk=[];lookAnswer=answer;reset();S.apiKey='test';S.memesSent=[];
  fetch=async(u,o)=>{u=String(u);
    if(u.includes('meme-api.com')){feedN++;return {json:async()=>({memes:Array.from({length:12},(x,i)=>({url:'https://i.test/'+feedN+'-'+i+'.jpg',title:'meme '+feedN+'-'+i,ups:900,nsfw:false,spoiler:false}))})}}
    if(u.includes('openrouter.ai')){lookN++;const body=JSON.parse(o.body);lookAsk.push(body.messages[0].content[0].text);const a=lookAnswer(lookN);if(a===null)throw Error('down');return {json:async()=>({choices:[{message:{content:JSON.stringify(a)}}]})}}
    throw Error('offline')}}
function notes(){return S.history.filter(m=>m.note).map(m=>m.content).join()}`);
(async()=>{
  const A=async c=>{try{return await run('(async()=>{'+c+'})()')}catch(e){return 'CRASH '+String(e&&e.message).slice(0,160)}};
  let r;
  r=await A(`memeWorld(()=>({pick:0,shows:'',say:''}));him('work was so dumb today');const m=await getMeme('this is you',true);return JSON.stringify([m.none,m.looked,!!m.url,feedN,lookN])`);
  ok('nothing fits: no meme. Two looks at most (never more paid looks than before), and no "funniest one that is fine to send" on the last',r==='[true,true,false,2,2]'&&!/take the funniest|funniest one that is fine/.test(code),r);
  r=await A(`memeWorld(()=>null);him('work was so dumb today');const m=await getMeme('this is you',true);return JSON.stringify([m.none,m.looked,!!m.url,feedN,S.memesSent.length])`);
  ok('she could not look at them: nothing goes out unseen (before, a popular one was sent without being looked at)',r==='[true,false,false,1,0]'&&!/spare/.test(fnSrc(html,'getMeme')),r);
  r=await A(`memeWorld(n=>({pick:2,shows:'a cat at a desk',say:''}));him('work was so dumb today');const m=await getMeme('',false);return JSON.stringify([/^https:\\/\\/i\\.test\\/1-\\d+\\.jpg$/.test(m.url),m.shows,lookN,S.memesSent.length])`);
  ok('one fits: that one goes out after a single look, and the ones she looked at are not shown to her again',r==='[true,"a cat at a desk",1,4]',r);
  r=await A(`memeWorld(()=>({pick:0,shows:'',say:''}));him('work was so dumb today');await getMeme('this is you',true);return lookAsk[0]`);
  ok('what she is asked: what lands for her, that dark, crude, sexual and political jokes are fine to send (his decision, 311), the one exception when he is in a bad place, and that no meme beats a weak one',/What lands for you: absurd or deliberately dumb in a very specific way/.test(r)&&/dark, crude or sexual jokes, the inappropriate-friend kind, relationship jokes/.test(r)&&/Skip any you cannot read clearly\. Dark, crude, sexual and political jokes are all fine to send\. One exception: if anything in the chat suggests he is really in a bad place right now, nothing about suicide or self-harm\. If none fits, pick 0: no meme beats a weak one\./.test(r)&&!/politics, real tragedies or sex/.test(r)&&/With pick 0: empty if your text still makes sense with no meme, otherwise the short plain text you would send instead, with no mention of a meme or a picture/.test(r)&&/!x\.nsfw&&!x\.spoiler/.test(fnSrc(html,'getMeme')),String(r).slice(-520));
  ok('what still keeps a meme out: a post the feed marks NSFW or spoiler, and any real talk (no meme step at all)',/!x\.nsfw&&!x\.spoiler/.test(fnSrc(html,'getMeme'))&&/needsHer\(\)\|\|room\(\)\.limited/.test(fnSrc(html,'resolveMedia')));

  r=await A(`memeWorld(()=>({pick:0,shows:'',say:'lmao who does that'}));him('a guy paid in nickels today');const out=await resolveMedia('[MEME]');return JSON.stringify([out.trim(),notes()])`);
  ok('a meme on its own and nothing fits: she sends the plain thing she would say instead, and no picture is claimed',r==='["lmao who does that",""]',r);
  r=await A(`memeWorld(()=>({pick:0,shows:'',say:''}));him('a guy paid in nickels today');const out=await resolveMedia('[MEME]');return JSON.stringify([out.trim(),notes()])`);
  ok('a meme on its own, nothing fits and nothing to say instead: nothing is sent',r==='["",""]',r);
  r=await A(`memeWorld(()=>({pick:0,shows:'',say:'that is so dumb lol'}));him('a guy paid in nickels today');const out=await resolveMedia('this is literally you [MEME]');return JSON.stringify([out.trim(),notes()])`);
  ok('a short line that pointed at the meme, and nothing fits: the line gives way to one that works with no meme',r==='["that is so dumb lol",""]',r);
  r=await A(`memeWorld(()=>({pick:0,shows:'',say:''}));him('a guy paid in nickels today');const out=await resolveMedia('nooo not the nickels [MEME]');return JSON.stringify([out.trim(),notes()])`);
  ok('a short line that stands on its own, and nothing fits: her line stays as she wrote it',r==='["nooo not the nickels",""]',r);
  r=await A(`memeWorld(()=>null);him('a guy paid in nickels today');const out=await resolveMedia('look at this one [MEME]');const told=timedHistory().map(m=>m.role+': '+(typeof m.content==='string'?m.content:'')).join(' / ');return JSON.stringify([out.trim(),notes(),lastTurn().role,/her meme did not send/.test(told),S.history.some(m=>m.note&&outfitNote(m))])`);
  ok('she could not look and her line stays: the app notes that the meme did not send, as a note and never as her words, and she is told so',r==='["look at this one","[her meme did not send]","user",true,false]',r);
  r=await A(`memeWorld(()=>({pick:1,shows:'a raccoon in a hoodie',say:'me after one shift'}));him('a guy paid in nickels today');const out=await resolveMedia('lol [MEME]');return JSON.stringify([/^me after one shift\\s*\\n\\[MEMEIMG: https:\\/\\/i\\.test\\/1-\\d+\\.jpg \\| meme 1-\\d+\\. It shows: a raccoon in a hoodie\\]$/.test(out.trim()),notes()])`);
  ok('one fits: the meme goes out as before, with what it shows, and a short line of hers is swapped for one that goes with it',r==='[true,""]',r);
  r=await A(`memeWorld(()=>({pick:1,shows:'x',say:''}));him('i am really not ok tonight, can we talk');const N=needsHer;needsHer=()=>true;const out=await resolveMedia('i am here [MEME]');needsHer=N;return JSON.stringify([out,feedN,lookN])`);
  ok('a real talk still gets no meme at all, and nothing is fetched or looked at',r==='["i am here",0,0]',r);
  ok('the meme step asks the same two services once each per look, and the page has exactly one more request than the version before: the voice step of 314',(html.match(/fetch\(/g)||[]).length===(prev.match(/fetch\(/g)||[]).length+1&&(fnSrc(html,'voice314')||html.slice(html.indexOf('async function voice314('),html.indexOf('async function voice314(')+3000)).match(/fetch\(/g).length===1&&(fnSrc(html,'getMeme').match(/fetch\(/g)||[]).length===1&&(fnSrc(html,'pickMeme').match(/fetch\(/g)||[]).length===1);

  // ---- 5. A fresh save and a returning save ----
  r=await A(`reset();him('hey');const a=sysPersonality().length>5000&&sysDynamic().length>500&&typeof syncData().charPrompt==='string';return a+'|'+APP_VERSION`);
  ok('a clean save starts and she can be told who she is, in the app and for her server',r==='true|'+(html.match(/const APP_VERSION='(\d+)'/)||[])[1],r);
  r=await A(`reset();S.peopleVersion=4;S.npcs=[{name:'Mariana',role:'best friend',who:'best friend, met through a coworker'},{name:'Tyler',role:'coworker',who:'works the next register'}];S.charEdit={texting:'She texts in lowercase and hates voice notes.'};S.nights={'2026-12-22':{until:1.5,what:'Watching anime',game:''}};S.memesSent=['https://i.test/old.jpg'];S.history=[{role:'user',content:'you up',t:NOW_-36e5},{role:'assistant',content:'[changed into a puffer jacket over a black hoodie and jeans]',t:NOW_-35e5,note:true},{role:'assistant',content:'barely',t:NOW_-34e5}];S.msgCount=40;const keep=JSON.stringify(S.history);const p=sysPersonality(),d=sysDynamic();return [/She texts in lowercase and hates voice notes\\./.test(p),JSON.stringify(S.history)===keep,S.memesSent.length,S.nights['2026-12-22'].what,S.npcs.some(x=>x.name==='Tyler')].join('|')`);
  ok('a returning save keeps what is his: his edited section, every text, her saved nights, the people he added, the memes already sent',r==='true|true|1|Watching anime|true',r);

  finishedRun=true;console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{finishedRun=true;console.log('CRASH',e);process.exit(1)});
