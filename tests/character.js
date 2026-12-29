// Run before every push, after tests/check.js:  node tests/character.js
// Checks the December 28, 2026 personality work: her one definition, emojis, the cache, how she stands with him, what stays with her,
// her projects, the character panel and the test chat. It loads the real index.html with a pretend browser. No network, no keys, no cost.
// The one place an answer from "the AI" is needed (the test chat), a made-up answer is handed back by a pretend fetch.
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
function reset(){NOW_=+new RealDate('2026-12-23T12:00:00');S.charName='Miranda';S.apiKey='';S.charPrompt='';S.charStory='';S.history=[];S.msgCount=0;S.close=55;S.bond={trust:55,comfort:55,play:0};delete S.rel;delete S.marks;delete S.projects;delete S.dating;delete S.charEdit;delete S.emojiUse;S.emo=null;S.emoLog=[];S.persona=null;S.inner=null;S.read=null;S.goals=null;S.runningJokes=null;S.facts={him:[],her:[],dates:[]};S.firstTalk=NOW_-20*864e5;S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2};_bsCache={v:null,at:0}}
function him(t){S.history.push({role:'user',content:t,t:NOW_});S.msgCount++;bumpCloseness(t);settleRoom()}
function her(t){S.history.push({role:'assistant',content:t,t:NOW_});S.msgCount++}
function hours(h){NOW_+=h*36e5;_bsCache={v:null,at:0}}
reset()`);
// Everything she is told for a text, without her private-side rules (those are the adult side and were not part of this work).
const told=()=>run(`(()=>{const hid=hiddenSideNote();return (sysPersonality()+'\\n'+sysDynamic()).split(hid).join('')})()`);
const server=()=>run(`(()=>{const hid=hiddenSideNote();return syncData().charPrompt.split(hid).join('')})()`);

// ---- 1. One definition ----
guard('one definition',()=>{
  ok('the old separate rule blocks are gone',run(`[typeof VOICE,typeof VOICE2,typeof HEART,typeof voiceNow,typeof voice2Now,typeof heartNow,typeof emojiNote,typeof addTypos,typeof addTyposRaw].join()`)==='undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined');
  ok('her texts, her server and the second look all read the same definition',html.includes("s+=REALSELF+characterFull()+")&&html.includes("'\\n\\n'+characterBrief()+slangNote()+HER_TASTE")&&html.includes("'+characterBrief()+'THE CHAT SO FAR:"));
  ok('the short version is cut from the long one: every sentence in it is in the long one, word for word',run(`(()=>{reset();const full=characterFull(),brief=characterBrief();return CHARACTER.every(sec=>charLines(sec,true).every(x=>full.includes(x)&&brief.includes(x)))&&brief.length<2400&&brief.length<full.length/3})()`),run('characterBrief().length'));
  ok('the short version still carries who she is and how she is with him',/composed, observant, independent and quick/.test(run('characterBrief()'))&&/huge dork/.test(run('characterBrief()'))&&/calmer one of the two of you/.test(run('characterBrief()'))&&/Emojis are rare/.test(run('characterBrief()'))&&/dry and understated/.test(run('characterBrief()')));
  ok('her personality block is smaller than the one it replaces',run('sysPersonality().length')<21000,run('sysPersonality().length'));
  ok('no character from a show or film is named in what she is told',!/\b(?:Mai|Megara|Meg|April Ludgate|Hinata|Mitsuri|Shoko|Avatar|Hercules)\b/.test(told()));
  ok('his name is not written into the app',!/\bjesse\b/i.test(html));
});

// ---- 2. Emojis ----
guard('emojis',()=>{
  const all=told()+server();
  ok('nothing asks for a minimum, names a favorite or tells her to copy his',!/more than half|\u{1F62D}[^.\n]{0,40}favorite|favorite emoji|fewer than you normally use|put one in here|His go-to emojis|start showing up in your texts|an emoji in more than/iu.test(all));
  ok('she is told they are rare and a conversation can go without one',/Emojis are rare for you\. Most of your texts have none, and a whole conversation can go without one\./.test(told()));
  ok('real amusement can still bring one out',/when something really gets a laugh out of you/.test(told()));
  ok('the reminder never asks for more',run(`(()=>{reset();for(let i=0;i<8;i++){him('ok');her('plain text '+i)}him('ok');return emojiNudge()})()`)==='');
  ok('a run of them is pointed out',/leaned on them more than you do\. Leave them out for now/.test(run(`(()=>{reset();for(let i=0;i<8;i++){him('ok');her('text '+i+(i%2?' \u{1F480}':''))}him('ok');return emojiNudge()})()`)));
  ok('"Now and then" allows more before it says anything, and still points out one she got stuck on',run(`(()=>{reset();S.emojiUse='some';for(let i=0;i<8;i++){him('ok');her('text '+i+(i%4===1?' \u{1F480}':i%4===3?' \u{1F644}':''))}him('ok');return emojiNudge()})()`)===''&&/you keep using \u{1F480}\. Leave it out\./u.test(run(`(()=>{reset();S.emojiUse='some';for(let i=0;i<8;i++){him('ok');her('text '+i+(i%2?' \u{1F480}':''))}him('ok');return emojiNudge()})()`))&&/You use an emoji now and then/.test(run(`S.emojiUse='some';characterFull()`)));
  ok('"Never" says so, and takes effect on the next text',/You do not use emojis\./.test(run(`reset();S.emojiUse='none';sysStatic()`))&&!/Emojis are rare/.test(run('sysStatic()'))&&run(`emojiNudge()`)==='');
  ok('a draft that suddenly reads loud gets the second look, one laugh does not',run(`reset();[putOn('lol ok \u{1F480}'),putOn('omg \u{1F62D}\u{1F62D}\u{1F62D} stop'),putOn('wait what!!!'),putOn('THAT IS SO GOOD OMG YESSS'),putOn('i know'),soundsOff('omg \u{1F62D}\u{1F62D}\u{1F62D} stop')].join()`)==='false,true,true,true,false,true');
  ok('a private moment keeps its own rules: that look never runs there',html.includes("function putOn(t){if(typeof privateNow==='function'&&privateNow())return false;"));
});

// ---- 3. No canned lines, no forced jokes ----
guard('canned lines',()=>{
  const lines=['oh so you do have taste','someones in a mood today','youre lucky i like you','okay that got me lmao','come here idiot','jesse please','thanks dork','sorry im rambling','Ok my bad','You good?','Wait are you serious','Bahaha','STOPPP','HOW REAL TEXTING WITH YOU LOOKS','HOW YOU SOUND IN DIFFERENT SITUATIONS','what?? im literally just saying'];
  ok('the example replies are out of the app',lines.filter(x=>html.includes(x)).length===0,lines.filter(x=>html.includes(x)));
  ok('nothing she is told tells her to top every joke or stay in every bit',!/Keep one-upping|add the next more ridiculous step|When it is a bit, commit|So play: add to the bit|If he jokes, joke back|You riff\b/.test(told()+server()));
  ok('what she does with a joke is hers to decide',/You might play along, take it further, answer it dead serious, misunderstand on purpose, let him dig his own hole, tell him it was dumb, laugh, or move on\. You do not have to catch every joke or keep every bit alive\./.test(told()));
  ok('dark humor is occasional',/That is now and then, not all the time\./.test(told())&&/Most ordinary conversations stay ordinary/.test(told()));
  ok('a joke is still read as a joke',/When it is a joke, take it as one: do not correct it, lecture, explain that you would not really do it, or ask if he is serious\./.test(told()));
  ok('she never changes what happened to keep a joke going',/You never change what really happened, or make something up, to keep a joke going\./.test(told()));
  ok('serious moments come first',/When he is upset, worried, opening up or asking a real question, you notice\./.test(told())&&/When he is upset, worried, opening up or asking a real question, you notice\./.test(server()));
  ok('no typos are planted and no "*word" corrections follow',!html.includes('TYPO_MAP')&&!html.includes('AUTOCORRECT_FAILS')&&!html.includes('typoResult')&&run(`herParts('okay so, mister. fine').join('|')`)==='mister. fine');
  ok('she does not mirror him',/You do not pick up his energy, his slang, his emojis or his excitement just because he brought them\./.test(told())&&/Understanding his words does not mean using them/.test(told())&&!/You can start using his words yourself/.test(told()));
  // December 29, 2026: he found her robotic and chose "warmer, same girl". She still owes him no joke and no show, but "a reaction or a follow-up" is out of this line:
  // she now answers what he actually said and asks when she wants to know (section 12 below).
  ok('she is allowed to be ordinary',/A conversation can be ordinary, or boring, or just stop\. You do not owe him a joke or a show\./.test(told()));
  ok('excitement is not forced on her',!/three or four quick texts in a row, you are excited/.test(html));
});

// ---- 4. Her dynamic with him ----
guard('dynamic',()=>{
  const t=told();
  ok('she likes him and thinks he is a dork, without making it a nickname',/You also think he is a huge dork, and that is a big part of why you like him\./.test(t)&&/No name gets worn out, "dork" included/.test(t)&&!/"Dork" is what you call him/.test(t));
  ok('watching him is how she feels, never something she says',/That is how you feel, not something you tell him: you never describe him that way and you never turn it into a routine\./.test(t));
  ok('she is interested in him more than in the subject',/You are interested in him even when you could not care less about the thing he is talking about\./.test(t));
  ok('respect and limits are in it',/You can tell when teasing is not welcome: then you stop|you can tell when teasing is not welcome: then you stop/.test(t)&&/You do not talk down to him, baby him or make him feel small\./.test(t));
  ok('closer means more comfortable, not more like him',/It does not make you more like him\./.test(t));
  ok('her softer interests are not unlocked at a number',/are not secrets and they are not prizes he unlocks/.test(t)&&!/The sweet inside is what he earns|depends on how close you two are/.test(t));
});

// ---- 5. Her life adds up ----
guard('life',()=>{
  ok('she is not in school anywhere in what she is told',!/\b(?:Angelo State|English major|semester|her classes|your classes|classroom|after school|student aid)\b/i.test(told()+server()),((told()+server()).match(/.{40}(?:Angelo State|English major|semester|classroom|after school|student aid).{40}/i)||[''])[0]);
  ok('she is unsure about the long term, not "no ambition"',/Whether it is what you want long term is something you have not figured out/.test(run('LIFENOTE'))&&!/no plans to change it|NO AMBITION/.test(told()));
  ok('her inner life starts without school or a classroom',run(`reset();innerLifeNote();JSON.stringify(S.inner)`).indexOf('classroom')<0&&!/after school|turning into her mom/.test(run('JSON.stringify(S.inner)')));
  ok('what the spec asked to keep is still there',/poetry in her notes app/.test(run('JSON.stringify(S.inner)'))&&/stuffed bunny/.test(run('JSON.stringify(S.inner)'))&&/names her plants/.test(run('JSON.stringify(S.inner)'))&&/photos of skies/.test(run('JSON.stringify(S.inner)'))&&/big windows and a cat/.test(run('JSON.stringify(S.inner)'))&&/stuck in San Angelo/.test(run('JSON.stringify(S.inner)'))&&/someone to be proud of her/.test(run('JSON.stringify(S.inner)')));
  ok('old starting lines saved on his phone are swapped, and what she grew into stays',run(`(()=>{reset();S.inner={seeded:true,fears:['turning into her mom','spiders, since the porch thing'],dreams:['moving to Austin after school','having her own classroom one day','having a place with big windows and a cat','a booth at a craft fair'],values:['loyalty']};innerLifeNote();return JSON.stringify([S.inner.fears,S.inner.dreams])})()`)==='[["never figuring out what she actually wants to do","spiders, since the porch thing"],["living somewhere bigger than San Angelo one day","doing something she is actually proud of, she just does not know what yet","having a place with big windows and a cat","a booth at a craft fair"]]',run('JSON.stringify([S.inner.fears,S.inner.dreams])'));
  ok('her background box no longer has a classes line',!/classes:/.test(run('reset();coreText()')));
  ok('a line of hers that still talks about school is flagged for him, not deleted',run(`(()=>{reset();innerLifeNote();S.inner.wants.push('finishing her degree at Angelo State');const c=charConflicts();return c.length+'|'+c[0].why+'|'+S.inner.wants.includes('finishing her degree at Angelo State')})()`)==='1|still talks about school or her old family|true');
  ok('his own notes that fight her definition are flagged, and left alone',run(`(()=>{reset();const mine='She is bubbly. She uses a lot of emojis. She is an English major at Angelo State. She loves rain.';S.charPrompt=mine;const c=charConflicts();return c.map(x=>x.why).join('|')+'|'+(S.charPrompt===mine)+'|'+sysStatic().includes(mine)})()`)==='describes the earlier bubbly or timid version of her|asks for frequent emojis|says she is in school|true|true',run(`charConflicts().map(x=>x.why).join('|')`));
});

// ---- 6. A change takes effect on the next text ----
guard('cache',()=>{
  ok('nothing changed: the very same text goes out again',run(`(()=>{reset();const a=sysStatic(),at=sysStatic._at;NOW_+=60000;const b=sysStatic();return a===b&&sysStatic._at===at})()`));
  ok('dating switched on: her very next text knows',run(`(()=>{reset();const a=sysStatic();S.dating=true;const b=sysStatic();return [a.includes('You two are dating'),b.includes('You two are dating: he is your boyfriend and you are glad about it'),b.includes('You are not his girlfriend unless')].join()})()`)==='false,true,false');
  ok('his notes changed in Settings: the next text has them',run(`(()=>{reset();sysStatic();S.charPrompt='She hates cilantro.';return sysStatic().includes('She hates cilantro.')})()`));
  ok('a section he rewrote replaces the built-in one at once, and going back restores it',run(`(()=>{reset();sysStatic();S.charEdit={humor:'She tells knock knock jokes. Badly. On purpose.'};const a=sysStatic(),b=characterBrief();delete S.charEdit.humor;const c=sysStatic();return [a.includes('She tells knock knock jokes. Badly. On purpose.'),a.includes('Your humor is dry and understated'),b.includes('She tells knock knock jokes. Badly.'),c.includes('Your humor is dry and understated'),c.includes('knock knock')].join()})()`)==='true,false,true,true,false');
  ok('her inner life changed: the next text has it',run(`(()=>{reset();sysStatic();S.inner.dreams.push('a pottery wheel');return sysStatic().includes('a pottery wheel')})()`));
  ok('her background changed: the next text has it',run(`(()=>{reset();sysStatic();saveCore('pets: a fish named Bob');return sysStatic().includes('a fish named Bob')})()`));
  ok('the five minute wait is gone',!html.includes('Date.now()-sysStatic._at>300000'));
});

// ---- 7. How she stands with him ----
guard('relationship',()=>{
  ok('the first time, the sides come from what was already saved',run(`(()=>{reset();S.close=70;S.bond={trust:74,comfort:66,play:0};const r=relNow();return [r.trust,r.comfort,S.close,S.bond.trust].join()})()`)==='74,66,70,74');
  ok('she is told in words, never in numbers',!/\d/.test(run('reset();relNote()'))&&/WHERE YOU TWO STAND/.test(run('relNote()'))&&/WHERE YOU TWO STAND/.test(run('sysDynamic()'))&&!/HOW CLOSE YOU TWO ARE RIGHT NOW/.test(run('sysDynamic()')));
  ok('drawn to him and still guarded can both be true',/You are drawn to him and still guarded about your own stuff\. Both are true\./.test(run(`reset();relNow();S.rel.attraction=80;S.rel.vulnerability=20;relNote()`)));
  ok('she can trust him and be annoyed with him today',/Right now you are a little annoyed with him \(he joked about her crochet\)\. That sits on top of the rest and does not cancel it: you still trust him\./.test(run(`reset();relNow();S.rel.trust=80;irritate(30,'he joked about her crochet');relNote()`)),run('relNote()'));
  ok('being annoyed fades by itself',run(`(()=>{reset();irritate(40,'x');const a=irritationNow();hours(3);const b=irritationNow();hours(12);return [a,b,irritationNow()].join()})()`)==='40,20,1'&&!/annoyed/.test(run('relNote()')));
  ok('him making it right takes it away sooner',run(`(()=>{reset();irritate(40,'x');relFromFeeling({f:'touched',n:7,why:'he apologized',cause:'him',at:NOW_});return irritationNow()})()`)===0||run('irritationNow()')<8);
  ok('her own upset feeling is what makes her irritated, playing mad is not',run(`(()=>{reset();recordFeeling({f:'annoyed',n:6,why:'he said he forgot',cause:'him',at:NOW_});const a=irritationNow();reset();recordFeeling({f:'fake mad',n:6,why:'he roasted her',cause:'him',at:NOW_});return a+'|'+irritationNow()})()`)==='36|0');
  ok('a side goes up slowly: four points a day at most',run(`(()=>{reset();const t=relNow().trust;for(let i=0;i<20;i++)relFromRead({trust:2});return relNow().trust-t})()`)===4);
  ok('one bad stretch can cost more than one good one earns',run(`(()=>{reset();const t=relNow().respect;relFromRead({respect:-2});return t-relNow().respect})()`)===3);
  ok('she is never more open with him than she trusts him',run(`(()=>{reset();relNow();S.rel.trust=30;S.rel.vulnerability=28;for(let i=0;i<5;i++){hours(24);relFromRead({vulnerability:2})}return S.rel.vulnerability})()`)===40);
  ok('knowing him comes with time spent: a little with each text, four points a day at most',run(`(()=>{reset();const f=relNow().familiarity;him('hey');const one=Math.round((relNow().familiarity-f)*100)/100;for(let i=0;i<60;i++)him('hey');return one+'|'+Math.round((relNow().familiarity-f)*100)/100})()`)==='0.15|4');
  ok('jokes and roasts never lower anything: the look is told so',html.includes('A joke or a roast is never a reason to lower anything.'));
  ok('the number the rest of the app goes by is not touched by any of it',run(`(()=>{reset();const c=S.close;relFromRead({trust:2,attraction:2,respect:-2});irritate(50,'x');relNow().playfulness=5;return S.close===c})()`));
  ok('erasing her memory of him resets how she stands with him',html.includes('delete S.dating;delete S.bond;delete S.rel;delete S.marks;delete S.bold;'));
  ok('she texts first less with someone she barely knows',run(`(()=>{reset();relNow();S.rel.familiarity=10;const a=firstTextWait();S.rel.familiarity=40;const b=firstTextWait();S.rel.familiarity=80;return [a,b,firstTextWait()].join()})()`)==='3,1.6,1');
  ok('the look at the chat reports each side, and what she said about her projects',html.includes('Also include "bond": how this newest part moved each side of how SHE stands with him')&&html.includes('relFromRead(j.bond);')&&html.includes('projectsFromChat(j.projects);'));
});

// ---- 8. What stays with her ----
guard('marks',()=>{
  ok('a strong hurt is not wiped by the next small feeling',run(`(()=>{reset();recordFeeling({f:'hurt',n:8,why:'he forgot her birthday',cause:'him',at:NOW_});hours(.2);recordFeeling({f:'amused',n:3,why:'a meme',cause:'nothing',at:NOW_});return S.emo.f+'|'+emoNeg()})()`)==='hurt|true');
  ok('him making it right does replace it',run(`(()=>{reset();recordFeeling({f:'hurt',n:8,why:'he forgot her birthday',cause:'him',at:NOW_});hours(.2);recordFeeling({f:'touched',n:6,why:'he apologized and meant it',cause:'him',at:NOW_});return S.emo.f+'|'+emoNeg()})()`)==='touched|false');
  ok('a small feeling does not leave a mark, a strong one with a reason does',run(`(()=>{reset();recordFeeling({f:'amused',n:4,why:'a meme',cause:'him',at:NOW_});const a=(S.marks||[]).length;recordFeeling({f:'embarrassed',n:7,why:'she sent him the wrong picture',cause:'herself',at:NOW_});return a+'|'+S.marks.length+'|'+S.marks[0].kind})()`)==='0|1|embarrassed');
  ok('she is told what is still with her, and that it is hers to carry',/STILL WITH YOU[^\n]*not his to fix[^]*she sent him the wrong picture \(0 minutes ago, still strong, you are touchy about that subject for now\)/.test(run('sysDynamic()')),run('marksNote()'));
  ok('a rough shift fades in hours, a compliment that meant something lasts into the next day',run(`(()=>{reset();leaveMark({what:'at work: a man yelled at her over a coupon',feel:'irritated',n:6,by:'work'});leaveMark({what:'he said her crochet was actually good',feel:'touched',kind:'compliment',n:7,by:'him'});hours(14);return marksNote()})()`).includes('he said her crochet was actually good')&&!run('marksNote()').includes('coupon'));
  ok('it fades step by step, not all at once',run(`(()=>{reset();leaveMark({what:'he said her crochet was actually good',kind:'compliment',n:8});const a=marksNote();hours(30);const b=marksNote();hours(24);const c=marksNote();hours(200);return [/still strong/.test(a),/still with you/.test(b),/fading/.test(c),marksNote()===''].join()})()`)==='true,true,true,true',run('marksNote()'));
  ok('an argument that was left unfinished stays until it is talked through',run(`(()=>{reset();leaveMark({what:'they disagreed about her moving to Austin',kind:'disagreement',n:6,open:true});hours(48);const a=/not settled/.test(marksNote());settleMark('disagreed about her moving to Austin');return a+'|'+/not settled/.test(marksNote())+'|'+S.marks[0].n})()`)==='true|false|3');
  ok('the same thing twice is one mark, not two',run(`(()=>{reset();leaveMark({what:'he said her crochet was actually good',kind:'compliment',n:6});leaveMark({what:'he said her crochet was really good',kind:'compliment',n:7});return S.marks.length+'|'+S.marks[0].n})()`)==='1|7');
  ok('a work moment that got to her is kept: the work note asks how it left her',html.includes('"left":{"feel":"one word for how it left her: irritated, drained, amused, proud, touched or fine","n":1-10}')&&html.includes("if(j.left&&j.left.feel&&!/^(?:fine|ok|okay|neutral|normal)$/i.test(String(j.left.feel).trim())&&+j.left.n>=4)leaveMark({what:'at work: '+String(j.moment).slice(0,110),feel:j.left.feel,n:Math.min(8,+j.left.n),by:'work'});"));
  ok('her mood is not his job',/Your mood is yours to carry: he is not responsible for fixing it\./.test(run('emotionalContext()'))&&/you do not need him to manage your mood/.test(told()));
});

// ---- 9. Her own projects ----
guard('projects',()=>{
  ok('with none on record the notes about her day are asked to start two',/none on record yet[^]*Add two separate lines for things she would already be in the middle of/.test(run('reset();projectPlan()')));
  ok('they are read from those notes',run(`(()=>{reset();S.life=null;recordLife('Mari wants to see a movie Friday.\\n[PROJECT: new|a crochet cardigan|cream yarn, harder than it looked|30]\\n[PROJECT: new|a Terraria hardmode world|just beat the wall of flesh|15]','d1',[],[]);return projects().map(p=>p.name+':'+p.progress+':'+p.stage).join('|')+'|'+S.life.items.length})()`)==='a crochet cardigan:30:active|a Terraria hardmode world:15:active|1',run('JSON.stringify(projects())'));
  ok('one moves: progress, how into it she is, and what happened are kept',run(`(()=>{const open=projectsOpen().slice();S.life=null;hours(24);recordLife('Work was slow.\\n[PROJECT: 1|ripped out a sleeve and redid it|45|8]','d2',[],open);const p=projects()[0];return [p.progress,p.into,p.notes.at(-1).t,p.news.kind].join('|')})()`)==='45|8|ripped out a sleeve and redid it|moved');
  ok('a setback is a setback',run(`(()=>{projectMove(projects()[0],'had to start the back panel over',30,6);return projects()[0].news.kind})()`)==='setback');
  ok('losing interest puts it on hold, and it can be picked back up',run(`(()=>{const p=projects()[1];projectMove(p,'bored of it',15,1);const a=p.stage;hours(24*9);projectMove(p,'got back into it after a patch',25,7);return a+'|'+p.stage+'|'+p.news.kind})()`)==='paused|active|back');
  ok('finishing one is something she is proud of and may want to tell him',run(`(()=>{const p=projects()[0];projectMove(p,'sewed the last button on',100,9);return p.stage+'|'+p.news.kind+'|'+(S.marks||[]).some(m=>m.kind==='proud'&&/finished a crochet cardigan/.test(m.what))})()`)==='done|done|true'&&/\u2190 this is new, and you are a little proud of it/.test(run('projectsNote()')),run('projectsNote()'));
  ok('giving up on one is kept as given up',run(`(()=>{const p=projectAdd('learning to make boba at home','tapioca from the asian market',10);projectMove(p,'gave up, it tasted like glue',10,2);return p.stage})()`)==='dropped');
  ok('she is told about them in passing unless something happened or the talk goes there',run(`(()=>{reset();NOW_+=1000;projectAdd('a crochet cardigan','cream yarn',30);S.projects[0].at=NOW_-5*864e5;him('did you see the game last night');her('no');him('it was wild, they came back from 20 down in the fourth');return projectsNote()})()`)==='YOUR OWN PROJECTS: a crochet cardigan (nothing new on them).\n\n'&&/Never a progress report/.test(run(`him('hows the cardigan coming');projectsNote()`)),run('projectsNote()'));
  ok('what she says about one in the chat is put on record',run(`(()=>{projectsFromChat([{name:'crochet cardigan',note:'finished the first sleeve',progress:50,into:8},{name:'a puzzle of the Austin skyline',note:'started it on the coffee table',progress:5,started:true}]);return projects().map(p=>p.name+':'+p.progress).join('|')})()`)==='a crochet cardigan:50|a puzzle of the Austin skyline:5');
  ok('her server is told about them too',/YOUR OWN PROJECTS right now: a crochet cardigan/.test(run('syncData().life.note')));
  ok('there is a limit to how many she has going',run(`(()=>{reset();for(let i=0;i<9;i++)projectAdd('thing number '+i+' with a long distinct name '+i,'x',10);return projectsOpen().filter(p=>p.stage==='active').length})()`)<=6);
  ok('finished and dropped ones are let go after a month',run(`(()=>{reset();const p=projectAdd('a scarf for mom','x',90);projectMove(p,'done',100,8);hours(24*31);projectTrim();return projects().length})()`)===0);
  ok('erasing her memory of him leaves her own projects alone',!/delete S\.projects/.test(html.slice(html.indexOf("$('clearMemory').onclick"),html.indexOf("$('clearMemory').onclick")+2500)));
});

// ---- 10. The character panel, the debugging view and the test chat ----
(async()=>{
  try{
    ok('the panel opens from her contact card and from Settings',html.includes('<button class="ct-act" id="charBtn" type="button">')&&html.includes('id="mCharPanel"')&&html.includes('<div class="modal-overlay" id="charModal">'));
    ok('it has the eight sections',['Core personality','Communication','Relationship','Inner life','Memories','Current life','Personality debugging','Test conversation'].every(x=>html.includes("cpCat('")&&html.includes("'"+x+"'")));
    ok('it builds without an error',run(`(()=>{reset();try{charPanel();return 'ok'}catch(e){return String(e&&e.message)}})()`)==='ok',run(`(()=>{try{charPanel();return 'ok'}catch(e){return String(e&&e.stack).slice(0,300)}})()`));
    // Saving, with a pretend page that has only the boxes named here.
    run(`var $page=$,boxes={};$=id=>id in boxes?boxes[id]:null;function box(o){boxes={};for(const k in o)boxes[k]={value:o[k]}}`);
    ok('a section saved as the built-in wording is not stored, so it keeps following the app',run(`(()=>{reset();box({cpSec_humor:charDefault('humor'),cpSec_texting:'She texts in full sentences.'});charPanelSave();return JSON.stringify(S.charEdit)+'|'+sysStatic().includes('She texts in full sentences.')})()`)==='{"texting":"She texts in full sentences."}|true');
    ok('his wording is kept with the rest of her character, where an update cannot wipe it',/"charEdit":\{"texting":"She texts in full sentences\."\}/.test(store[run('CHAR_STORAGE')]||''),store[run('CHAR_STORAGE')]);
    ok('the relationship sliders, the emoji setting and dating save',run(`(()=>{reset();relNow();box({cpRel_trust:'91',cpRel_attraction:String(Math.round(S.rel.attraction)),cpEmoji:'none',cpDating:'1'});charPanelSave();return [S.rel.trust,S.emojiUse,S.dating,sysStatic().includes('You do not use emojis.'),sysStatic().includes('You two are dating')].join()})()`)==='91,none,true,true,true');
    ok('memories, inner life and projects save, one per line',run(`(()=>{reset();innerLifeNote();box({cpHim:'drives a truck\\nhates olives',cpMoments:'the first time he made her laugh at work',cpIn_fears:'ending up stuck in San Angelo forever',cpProjects:'a crochet cardigan | active | 40% | 7 | cream yarn\\nlearning Apex movement | paused | 10% | 3 | '});charPanelSave();return [S.facts.him.length,S.highlights.length,S.inner.fears.length,S.inner.dreams.length,projects().map(p=>p.name+'/'+p.stage+'/'+p.progress+'/'+p.into).join(';')].join('|')})()`)==='2|1|1|3|a crochet cardigan/active/40/7;learning Apex movement/paused/10/3',run('JSON.stringify(projects())'));
    run(`$=$page`);
    ok('the instructions are cut into their parts for the debugging view',run(`(()=>{reset();const b=promptBlocks(sysPersonality()).map(x=>x.name);return ['YOU ARE REAL','WHO YOU ARE','YOU AND HIM','HOW YOU TEXT','YOUR HUMOR','HIS SLANG','WHAT YOU ARE INTO','PHONE TAGS','YOUR FIXED BACKGROUND'].every(n=>b.includes(n))&&b.length>12})()`),run('promptBlocks(sysPersonality()).map(x=>x.name).join(" | ")'));
    ok('keys are never shown there',run(`(()=>{S.apiKey='sk-or-v1-abcdef1234567890abcdef';const t=cpMask('key sk-or-v1-abcdef1234567890abcdef and Bearer abcdefghijklmnop123 here');S.apiKey='';return t})()`)==='key \u2022\u2022\u2022 and \u2022\u2022\u2022 here');
    // The test chat. A pretend AI answers; what was sent to it is kept so the checks can read it.
    run(`var sent=[],REPLY='that happened\\nanyway [FEEL: amused | 4 | his story | him]';fetch=async(u,o)=>{sent.push({u:String(u),body:JSON.parse(o.body)});return {ok:true,status:200,json:async()=>({choices:[{message:{content:REPLY},finish_reason:'stop'}]})}}`);
    run(`reset();S.apiKey='test';S.model=S.model||'deepseek';him('real text one');her('real answer one');relNow();S.memory='They met in November.';sbxStart()`);
    const before=run(`JSON.stringify([S.history.length,S.msgCount,S.close,S.rel,S.emo,S.bond,S.marks||null,S.lastMsgTime||0,S.memory,S.usage||null])`);
    await run(`sbxSend('i hate you so much right now')`);
    const after=run(`JSON.stringify([S.history.length,S.msgCount,S.close,S.rel,S.emo,S.bond,S.marks||null,S.lastMsgTime||0,S.memory,S.usage||null])`);
    ok('a test text reaches the AI with her full instructions and only the test chat',run(`sent.length`)===1&&run(`sent[0].body.messages[0].content.includes('WHO YOU ARE (live it, never announce it)')&&sent[0].body.messages[1].content.includes('WHERE YOU TWO STAND')&&sent[0].body.messages.slice(2).map(m=>m.content).join('|').includes('i hate you so much right now')&&!sent[0].body.messages.slice(2).map(m=>m.content).join('|').includes('real text one')`),run('sent.length'));
    ok('nothing real moved: her chat, her memory, how she stands with him and her mood are as they were',before===after,[before,after]);
    ok('the test chat shows her answer as separate texts, with what she felt',run(`SBX.turns.map(m=>m.role+':'+m.content).join('|')`)==='user:i hate you so much right now|assistant:that happened|assistant:anyway|note:felt: amused 4/10 \u2014 his story',run(`SBX.turns.map(m=>m.role+':'+m.content).join('|')`));
    ok('the copy remembers the test chat and its own feeling',run(`SBX.state.history.length+'|'+SBX.state.emo.f+'|'+(S.emo&&S.emo.f)`)==='2|amused|null');
    ok('what the test reply was built from can be looked at',run(`SBX.last.origin+'|'+(SBX.last.static.length>5000)+'|'+(SBX.lastOut.final)`)==='test chat|true|that happened\nanyway');
    ok('no picture is made in a test: the tag is shown as words',run(`sbxParts('here\\n[PHOTO: mirror selfie in the black hoodie]\\nhappy now [FEEL: smug | 3 | x | him]').join('|')`)==='here|\u2039photo: mirror selfie in the black hoodie, not made in a test\u203a|happy now');
    await run(`sbxSend('second one')`);
    ok('a second text carries the first exchange along, and still nothing real',run(`sent[1].body.messages.slice(2).length`)===3&&run(`JSON.stringify([S.history.length,S.msgCount,S.close,S.rel,S.emo,S.bond,S.marks||null,S.lastMsgTime||0,S.memory,S.usage||null])`)===before);
    ok('even when she is due to pick an outfit, a test text is still one call: the copy takes one of her usual outfits and asks nobody',await run(`(async()=>{sent=[];delete S.outfit;sbxStart();await sbxSend('hey');return sent.length+'|'+!!SBX.state.outfit+'|'+(S.outfit===undefined)})()`)==='1|true|true',run(`sent.length+'|'+!!SBX.state.outfit+'|'+(S.outfit===undefined)`));
    ok('no helper call can be started from inside the copy at all',await run(`sbxWith(()=>orChat([{role:'user',content:'x'}]).then(()=>'sent',e=>e.message))`)==='the test chat starts nothing in the background'&&html.includes("navigator.onLine!==false&&!SBX.inside){S.outfit.unsaid=oldFit||'';outfitThink("));
    ok('starting over empties it and takes a fresh copy',run(`(()=>{sbxStart();return SBX.turns.length+'|'+SBX.state.history.length+'|'+(SBX.state!==S)})()`)==='0|0|true');
    ok('nothing is saved while the copy is in use, and the real save state is put back',run(`(()=>{_saveDirty=false;sbxWith(()=>{save();S.close=1});return [_saveDirty,_saveStop,S.close!==1].join()})()`)==='false,false,true');
    ok('reading the room first is one more call, and only when he ticks it',await run(`(async()=>{sent=[];SBX.readRoom=true;REPLY='{"clue":"x","room":"joking","means":"he is messing with you","sure":8,"thought":"sure"}';const p=sbxSend('you are the worst');await p;SBX.readRoom=false;return sent.length+'|'+(SBX.state.read&&SBX.state.read.room)+'|'+(S.read&&S.read.room)})()`)==='2|joking|null',run(`sent.length+'|'+JSON.stringify(SBX.state.read)`));
    ok('the cost is said plainly on the test chat',html.includes('Each test text is a real AI call on your OpenRouter key, about what one normal text costs')&&html.includes('No pictures are made.'));
    // what a real reply was built from is kept for the debugging view
    ok('a real reply keeps what it was built from, and how it went out',html.includes("if(!dm)LAST_ASK={at:Date.now(),origin:origin||(CALL.on?'call':'she texted first'),model:mid,static:staticPrompt,dynamic:dynamicPrompt,turns:msgs.length-2,staticAt:sysStatic._at};")&&html.includes("LAST_OUT={at:Date.now(),draft:beforeCheck,rewritten:wasRewritten,final:''};")&&html.includes("if(LAST_OUT)LAST_OUT.final=parts.join('\\n');"));
  }catch(e){n++;bad++;console.log('CRASH panel and test chat: '+String(e&&e.stack||e).slice(0,400))}

  // ---- 11. The situations from the brief: what she is told in each, with no AI in the loop ----
  guard('situations',()=>{
    run(`fetch=async()=>{throw Error('offline')}`);
    const scene=(say,extra='')=>run(`(()=>{reset();${extra};him(${JSON.stringify(say)});return sysDynamic()})()`);
    ok('an ordinary text: she is told to just talk',/This is a normal chat, so just talk\./.test(scene('just got home')));
    ok('he is excited about a project: nothing tells her to match his excitement',!/match his|as excited as/i.test(scene('DUDE i finally got the jiggle physics working on the model!!! look at this')));
    ok('a terrible joke: no instruction to laugh or to top it',!/laugh at his|add to the bit|joke back/i.test(scene('why did the chicken cross the road. to get to the other side')));
    ok('something heavy: the jokes stop and she is there first',/be there first|Nothing clever|heavy/.test(scene('my grandpa died this morning')));
    ok('he opens up: she is told he might be having a rough time',/rough time|Acknowledge the actual thing first/.test(scene('honestly i have been really stressed and struggling lately')));
    ok('he sets a limit: she takes it the first time',/It sounds like he just set a limit\.[^]*take it the first time/.test(scene('please stop'))&&!/he just set a limit/.test(scene('not now, im eating')));
    ok('a work shift that got to her is still with her that evening',/STILL WITH YOU[^]*at work: a man yelled at her over a coupon/.test(scene('how was work',`leaveMark({what:'at work: a man yelled at her over a coupon',feel:'irritated',n:7,by:'work'});hours(2)`)));
    ok('an unfinished project comes back up when he asks',/a crochet cardigan \u2014 about a third in/.test(scene('how is the cardigan going',`projectAdd('a crochet cardigan','cream yarn',36)`)));
    ok('a shared memory goes along when there is one',/KEY MOMENTS BETWEEN YOU TWO[^]*the first time he made her laugh at work/.test(scene('remember that',`S.highlights=['the first time he made her laugh at work']`)));
    ok('a long silence is not held against him: nothing punishes time away',!/punish|you are upset that he|he ignored you/i.test(scene('hey sorry been on the road for three days',`S.lastMsgTime=NOW_-3*864e5`)));
    ok('once they are dating she is told so in the very next text',/You two are dating/.test(run(`reset();S.dating=true;sysStatic()`)));
    ok('a text she starts herself comes from her own day, with no line to copy',html.includes("Text him first, the way you would: something that really happened in your day, something you noticed, something that made you think of him, or just what you are doing.")&&!html.includes('reading smut on toomics. hbu'));
    ok('lines she has worn out are still caught, as before',typeof run('leanedOn')==='function'&&typeof run('ticNote')==='function'&&/Never repeat a line you already used in this chat/.test(run('HUMANIZE')));
  });
  // ---- 12. Warmer, same girl (December 29, 2026). He found her robotic. She is still calm, dry and her own person, and she still does not mirror him
  // (section 5), but she answers what he said, asks when she wants to know, and lets real warmth and excitement show. The lines outside her
  // definition that said "dry, composed" on their own now follow the character panel. ----
  guard('warmer, same girl',()=>{
    run(`fetch=async()=>{throw Error('offline')}`);
    ok('she answers what he actually said',/When he tells you something, you answer what he actually said: the part that caught you, what you think of it, what you want to know\./.test(told())&&/Stay with his subject and answer what he actually said before anything of your own\./.test(run(`(()=>{reset();him('just got home');return sysDynamic()})()`)));
    ok('she asks when she wants to know, and never to keep it going',/when you want to know more you ask: a real question about the thing he just told you\. Never a question just to keep the conversation going/.test(told())&&/If you want to know more about it, ask him\./.test(run(`(()=>{reset();him('just got home');return sysDynamic()})()`)));
    ok('her warmth comes through, and enthusiasm is still not performed',/you do not perform enthusiasm, and with him the warmth under it comes through/.test(told())&&/with him you let it show instead of playing it down\. That comes from what happened, never from habit\./.test(run('characterBrief()'))&&/Affection can be quiet, as long as he can tell it is there\./.test(html));
    ok('busy or low on people: short is fine, but she still answers him',html.includes("Short is fine: answer what he said, and you do not have to carry the conversation.")&&!html.includes('No need to make conversation.'));
    ok('the second look goes by her definition and passes real warmth, interest and excitement',html.includes('Who she is and how she texts is under HOW SHE TALKS above: go by that and by nothing else.')&&html.includes('Warmth toward him, real interest in what he said, a question she wants answered, one real laugh, getting excited about something she cares about')&&!html.includes('She is dry and composed.'));
    ok('with the built-in character the small jobs keep their wording',run(`(()=>{reset();S.dating=false;return [voiceMine(),herKind(),waysAsk()[2],/really you: dry, composed, a little mischievous\\./.test(waysAsk()[0]),/deadpan and dry/.test(captionVoice()),/in her own dry voice/.test(readRules()),/^dry, observant and quick/.test(charOneLine())].join('|')})()`)==='|a dry, composed woman|the way a dry, composed woman texts|true|true|true|true');
    ok('what he writes in the character panel reaches them: her ways of taking a compliment, her captions, her private thought',run(`(()=>{reset();S.dating=false;S.charEdit={texting:'You text in full sentences and you are openly sweet with him. You use a lot of exclamation marks.'};const r=[/^You text in full sentences and you are openly sweet with him\\. You use a lot of exclamation marks\\.$/.test(voiceMine()),/this woman \\(described to her as: You text in full sentences/.test(waysAsk()[2]),/really you\\.$/.test(waysAsk()[0])&&!/dry, composed/.test(waysAsk().join(' ')),/sound like her, described to her as: You text in full sentences/.test(captionVoice())&&!/deadpan/.test(captionVoice()),/in her own voice/.test(readRules())&&!/dry voice/.test(readRules()),/You text in full sentences/.test(charOneLine()),/You text in full sentences/.test(characterBrief())].join();delete S.charEdit;return r})()`)==='true,true,true,true,true,true,true');
    ok('only her traits, her texting and her humor count for that, and a section saved as the built-in wording does not',run(`(()=>{reset();S.charEdit={roots:'She grew up on a farm.',texting:charDefault('texting')};const r=voiceMine();delete S.charEdit;return r})()`)==='');
  });
  finishedRun=true;console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{finishedRun=true;console.log('CRASH',e);process.exit(1)});
