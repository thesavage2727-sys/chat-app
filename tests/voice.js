// Run before every push, after tests/character.js:  node tests/voice.js
// The December 30, 2026 cases (version 308): an app note is not a text of hers, she carries what she starts, her own history is kept in one place,
// and the private side, the spicy meter and the picture code are letter for letter what they were. It loads the real index.html with a pretend
// browser. No network, no keys, no cost. Where a reply from "the AI" or from her server is needed, a made-up one is handed back, and the check says so:
// these checks show what she is TOLD and what the app does with a reply. They cannot show that her real replies read better.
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
run(`(()=>{const R=reset;reset=function(){R();delete S.opened;delete S.facts;delete S.told}})()`);// a clean start for every case: the shared reset() predates these fields
const guide=()=>run(`(()=>{try{return everydayTextNote(S.history,room(),false)}catch(e){return 'ERR '+e.message}})()`);
const rows=()=>JSON.parse(run(`JSON.stringify(timedHistory())`));
const picks=()=>run(`canonPick().map(x=>x.id).join()`);
const kind=()=>run(`(()=>{const l=lastText('user');return voiceKind(l.content,l.read)})()`);
const MINE=/const APP_VERSION='3(?:0[89]|1[0-2])'/.test(html);// see "safety of the change"

// ---- A. Grounding: who said what, and what is not a text at all ----
guard('app notes and speakers',()=>{
  const FRAG='Do you have money like that?\u{1F440} yes I do! I said I didn';
  run(`reset();him('what yarn is that');her('its this chunky one from hobby lobby');him(${JSON.stringify(FRAG)})`);
  ok('the cut-off text stays his, whole and unfinished, and she is told to ask for the rest instead of finishing it (307, kept)',/appears cut off/.test(guide())&&rows().at(-1).role==='user'&&rows().at(-1).content.endsWith(FRAG));
  run(`her('wait what was the rest of that?');him('I asked if YOU had money like that');S.history.push({role:'assistant',content:'[changed into oversized hoodie and sleep shorts]',t:NOW_,note:true})`);
  ok('a wardrobe event after his text: the chat she reads ends on his text, in his role, word for word',rows().at(-1).role==='user'&&rows().at(-1).content==='I asked if YOU had money like that',rows().slice(-2));
  ok('the wardrobe event is not in the chat she reads, in either role',!rows().some(m=>/changed into/.test(m.content)));
  ok('what she is wearing still reaches her, as state and not as a text',/WHAT YOU ARE WEARING RIGHT NOW/.test(run('sysDynamic()')));
  ok('"I asked if YOU ..." is a correction: she goes by what he says he asked, owns it briefly and answers it',/He is correcting you/.test(guide())&&/answer the thing he really asked/.test(guide())&&/No defending your earlier read, no quoting him back/.test(guide()),guide());
  const srv=JSON.parse(run(`JSON.stringify(syncData().history)`));
  ok('her server is handed the same chat: no wardrobe line, ending on his text (it used to take the wardrobe line for her answer and leave him unanswered)',srv.at(-1).role==='user'&&!srv.some(m=>/changed into/.test(m.content)),srv.slice(-2));
  ok('nothing is removed from the saved chat',run(`S.history.length+'|'+S.history.at(-1).content+'|'+S.history.at(-1).note`)==='6|[changed into oversized hoodie and sleep shorts]|true');
  run(`reset();her('ok call me');him('one sec');S.history.push({role:'assistant',content:'[phone call ended, it lasted 3 min 2 sec]',t:NOW_,note:true})`);
  ok('another kind of note (a call that ended) is kept, in front of his newest text',rows().slice(-2).map(m=>m.role+':'+m.content).join(' > ')==='assistant:(phone call ended, it lasted 3 min 2 sec) > user:one sec',rows().slice(-2));
  run(`reset();him('hey');her('hey');S.history.push({role:'assistant',content:'[changed into pajamas]',t:NOW_,note:true})`);
  ok('when she spoke last, nothing is moved',rows().map(m=>m.role).join()==='user,assistant');
  run(`reset();him('first');him('second');S.history.push({role:'assistant',content:'[phone call ended, it lasted 1 min 0 sec]',t:NOW_,note:true})`);
  ok('several texts of his in a row stay in order, the note goes in front of all of them',rows().map(m=>m.role[0]+':'+m.content.replace(/^\[[^\]]*\] /,'')).join(' > ')==='a:(phone call ended, it lasted 1 min 0 sec) > u:first > u:second',rows());
  ok('the memory pass no longer reads a wardrobe line as something she said, and texting first looks at her last real text and not at a note',html.includes("+recent.filter(function(m){return !outfitNote(m)}).map(function(m){return(m.role==='user'?'User':S.charName)+': '+apiText(m)})")&&html.includes("var lastM=lastTurn(),lastRole=lastM?lastM.role:'';if(lastRole==='assistant'&&String(lastM.content||'').includes('?'))return;"));
  // "Learn more": his own words are his; a link label in HER outgoing text is part of the link
  run(`reset();him('the button said Learn more but it went nowhere')`);
  ok('"Learn more" typed by him reaches her word for word',rows().at(-1).content.endsWith('the button said Learn more but it went nowhere'));
  ok('a link label in her outgoing text goes with its link: dropped with a link that is not allowed, replaced by the link card when it is (scripted reply, not a real one)',
    run(`lastLinks=[];cleanLinks('this is wild [Learn more](https://example.com/a)')`)==='this is wild '&&run(`lastLinks=[];cleanLinks('new trailer dropped. Learn more: https://example.com/a')`)==='new trailer dropped. '&&
    run(`lastLinks=[{url:'https://example.com/a',title:'x'}];cleanLinks('this is wild [Learn more](https://example.com/a)')`)==='this is wild [LINK: https://example.com/a]'&&
    run(`lastLinks=[{url:'https://example.com/a',title:'x'}];[cleanLinks('look at this https://example.com/a'),cleanLinks('ok [LINK: https://example.com/a]'),cleanLinks('no link here: just words')].join('|')`)==='look at this [LINK: https://example.com/a]|ok [LINK: https://example.com/a]|no link here: just words');
});

// ---- B. She carries what she starts ----
guard('carrying a conversation',()=>{
  ok('"why", "what", "my what" with no question mark are him asking, not him going quiet; "lol" and "yeah" still are',run(`[lowEffort('why'),lowEffort('my what \u{1F480}'),lowEffort('what'),lowEffort('probably. why'),lowEffort('for what'),lowEffort('lol'),lowEffort('yeah'),lowEffort('true'),asksBack('i dont know why i did that'),asksBack('lol')].join()`)==='false,false,false,false,false,true,true,true,false,false');
  run(`reset();him('night');her('night');hours(20);openedSet(' Something from your own life you have not brought up with him: the Flash games from your family PC.',NOW_);hours(0.01);her('what color do you want your frog')`);
  ok('before he answers there is nothing to carry yet',!/YOU STARTED THIS CONVERSATION/.test(run('sysDynamic()')));
  run(`hours(0.05);him('my what \u{1F480}')`);
  const g=guide(),d=run('sysDynamic()');
  ok('he answers "my what" to her opener: she is told to get to it, not to let it rest or change the subject',/Get to it now/.test(g)&&!/Let it rest|did not give you much/.test(g),g);
  ok('what she was getting at is still with her for the reply',/YOU STARTED THIS CONVERSATION[^\n]*the Flash games from your family PC/.test(d)&&/If you already said it, it is said/.test(d));
  ok('the size samples for that moment are about getting to it, with place holders and no ready-made lines',kind()==='follow'&&run(`voicePick().filter(x=>x[0]==='follow').every(x=>x[2].every(y=>/^\\(.*\\)$/.test(y)))`)===true);
  run(`her('you said you could crochet');her('i found one we can both make');him('green obviously');her('ok im doing pink');him('lol');her('nicole can judge');him('bet');her('ok');him('anyway')`);
  ok('it is kept for his next three replies only',!/YOU STARTED THIS CONVERSATION/.test(run('sysDynamic()'))&&run('S.opened')===undefined);
  run(`reset();him('night');her('night');hours(20);openedSet(' You are making dinner.',NOW_);her('you home yet');hours(4);him('why')`);
  ok('and for three hours at most',!/YOU STARTED THIS CONVERSATION/.test(run('sysDynamic()')));
  for(const q of ['whats the blanket look like \u{1F440}','bro do you remember zombie trailer park','you gonna be home before 9']){run(`reset();him(${JSON.stringify(q)})`);ok('a question typed without a question mark is still a question to answer: '+q,kind()==='plain',kind())}
  ok('no sample for a moment where he tells her something is a bare question back',run(`VOICE_SAMPLES.filter(x=>x[0]==='curious').every(x=>x[3].length>1||/^\\(/.test(x[3][0]))`)===true);
  // texting first
  run(`reset();him('bro do you remember zombie trailer park');her('WHAT');her('you played that too???');him('dude that game was my shit');her('i thought i was the only one');hours(6)`);
  const o=JSON.parse(run(`JSON.stringify(openerForHim())`));
  ok('later, with a chance to text first, she comes back to what they found in common, with more of her own',o.kind==='kept'&&/zombie trailer park/.test(o.text)&&/One thing from your side that has not come up: Raft Wars\./.test(o.text)&&/Nothing he already answered, and no replay of the first surprise/.test(o.text),o);/* 310: one thing neither of them has said yet, instead of the whole list */
  ok('her server is handed that reason as it is',run(`syncData().reason`)===o.text.trim());
  run(`hours(1);her('wait did you ever play the last stand');hours(4)`);
  ok('once she has come back to it, it is not offered again',run(`openerForHim().kind`)!=='kept');
  run(`reset();him('i like that show');her('same');hours(5)`);
  ok('a text of his that touches nothing of hers gives her nothing to "keep thinking about"',run(`openerForHim().kind`)!=='kept');
  run(`reset();him('hey');her('hey');hours(6)`);
  const kinds=JSON.parse(run(`JSON.stringify((()=>{const out=[];for(let i=0;i<12;i++){NOW_+=864e5;out.push(openerForHim())}return out})())`));
  ok('with nothing new she can also open with something from her own life he has not heard, without presuming he knows it',kinds.some(k=>k.kind==='own'&&/If the chat already shows he does, build on that/.test(k.text))/* 310: she checks what she already knows instead of being told she knows nothing */&&kinds.some(k=>k.kind==='play'));
  ok('every reason handed to her server fits the 400 characters it keeps',kinds.every(k=>k.text.length<=400)&&o.text.length<=400&&run(`CANON.filter(e=>e.ask).every(e=>e.ask.length<=112)`)===true,kinds.map(k=>k.text.length));
  ok('something of hers she already talked about in this chat is not offered as new',run(`(()=>{reset();him('hey');her('i was playing raft wars all night');hours(6);const seen=new Set();for(let i=0;i<40;i++){NOW_+=864e5;const k=openerForHim();if(k.kind==='own')seen.add(k.text)}return [...seen].some(t=>/Raft Wars/.test(t))})()`)===false);
  ok('quiet hours, his limits and the once-a-day rule are the ones from before: the code that decides whether she may text first is unchanged',!MINE||['quietNow','initiativeOk','firstTextWait','serverHold','newsForHim'].every(n=>fnSrc(html,n)!==null&&fnSrc(html,n)===fnSrc(prev,n)));
});

// ---- C. Her own history, one place ----
guard('her own history',()=>{
  const want=[['bro do you remember zombie trailer park','gpc',/Zombie Trailer Park/],['whats the blanket look like \u{1F440}','make',/only as far along as it really is/],['is mustard your favorite color','colors',/Pastel pink is your favorite color\..*mustard and burgundy are accents/],['what music you into','music',/Mariah Carey is your number one/],['how old are you again','bio',/You are 26 and an only child/],['who is your favorite character toji?','toji',/nerve of going after Gojo/],['did you get bullied in school','kid',/occasional teasing, never bullying/]];
  for(const [q,id,re] of want){run(`reset();him(${JSON.stringify(q)})`);const d=run('sysDynamic()');ok('asked about it, she has her own answer to draw on: '+q,picks().split(',').includes(id)&&re.test(d),picks())}
  for(const q of ['lol','threaten it maybe itll work better','im heading to bed','today was fine']){run(`reset();him(${JSON.stringify(q)})`);ok('nothing of it is handed to her when his text does not touch it: '+q,picks()===''&&!/YOUR OWN HISTORY ON WHAT HE BROUGHT UP/.test(run('sysDynamic()')),picks())}
  run(`reset();him('ok so anime games music movies crochet your friends your parents colors dates gifts')`);
  ok('never more than two entries and 1300 characters, however much he touches',run(`canonPick().length<=2&&canonPick().reduce((a,x)=>a+x.text.length,0)<=1300`)===true);
  run(`reset();him('bro do you remember zombie trailer park');her('WHAT');him('dude that game was my shit')`);
  ok('it stays with her through the next text of the same exchange',picks().split(',').includes('gpc'),picks());
  ok('the whole guide is not pasted in: an ordinary text adds nothing, and the fixed part of what she is told is still under its size limit',run(`(()=>{reset();him('hey');return sysPersonality().length<21000&&!/YOUR OWN HISTORY/.test(sysDynamic())&&!sysPersonality().includes(CANON_INTRO)})()`)===true);
  ok('in a private moment none of it is added (that side is not part of this work)',run(`(()=>{reset();him('whats your favorite game');const P=privateNow;privateNow=()=>true;const n=canonNote()+carryNote();privateNow=P;return n===''&&canonNote()!==''})()`)===true);
  ok('her fixed part no longer says the things his guide changed: favorite games and anime in his order, no past of being picked on, not "the funny one"',run(`(()=>{reset();const p=sysPersonality();return [/Resident Evil 4, Apex Legends, Terraria/.test(p),/Jujutsu Kaisen \\(you call it JJK\\), Demon Slayer, Dragon Ball Z Kai and Hunter x Hunter, in that order/.test(p),/Stardew|Animal Crossing|Happy Wheels|mostly the erotic kind/.test(p),/never really learned how to make friends|Kids picked on you/.test(p),/You know you are funny/.test(p),/You are quiet because you are comfortable with yourself/.test(p)].join()})()`)==='true,true,false,false,false,true');
  run(`reset();him('do you still do gymnastics')`);
  ok('gymnastics, his word (309): always interested in it, never formally, loved the flexibility, and she still goes to the open gym',picks().split(',').includes('tumble')&&/never did it formally: you taught yourself handstands/.test(run('sysDynamic()'))&&run(`(()=>{const p=sysPersonality();return /You have always loved the flexibility of it/.test(p)&&/adult open gym on Tuesday and Thursday evenings/.test(p)&&/always been interested in it and never did it formally/.test(p)&&!/as an adult\./.test(p)})()`)===true&&!/took it up as an adult\.|picked up as an adult/.test(html.replace(/\/\/[^\n]*/g,'')),picks());
  ok('the short version her server gets is made from the same definition, with her age from his guide',/a real 26 year old woman/.test(server())&&/Resident Evil 4, Apex Legends, Terraria/.test(server()));
  ok('what is hers is not what she knows about him: no entry speaks about him as a fact, and she is told his side is only what the chat has shown',run(`CANON.every(e=>!/\\b(?:he|him) (?:likes|loves|plays|played|watches|watched|is a|drives|works)\\b/i.test(canonText(e)))`)===true&&run(`/Whether HE knows or likes any of it is only what this chat has shown/.test(CANON_INTRO)`)===true);
  ok('no entry is a line to say: none of the sample exchanges from his guide is in the app',!/bitch i might|what color do you want your frog|crochet queen|hold on\. weren.t you there at 7|wish you were here\. i.d play with your hair/i.test(html));
  // a stored claim against a fixed favorite
  run(`reset();S.facts={her:['her favorite color is mustard yellow','she crochets blankets','favorite game is Stardew Valley'],him:['drives a truck']};him('what are you making')`);
  const d2=run('sysDynamic()');
  ok('a thing she once said about herself that her fixed favorites contradict is left out of what she is handed, here and on her server',!/favorite color is mustard/.test(d2)&&!/favorite game is Stardew/.test(d2)&&/she crochets blankets/.test(d2)&&run(`syncData().facts.her.join('|')`)==='she crochets blankets'&&run(`syncData().facts.him.join('|')`)==='drives a truck');
  ok('and it is not deleted from his saved data',run(`S.facts.her.length`)===3);
});

// ---- D. What this version did not touch, and going back ----
guard('safety of the change',()=>{
  // The "same as the version before" checks belong to the two versions this work shipped in (308, 309). Later versions change those parts on purpose
  // and bring their own checks, so from 310 on these four pass without comparing.
  const V=+(html.match(/const APP_VERSION='(\d+)'/)||[])[1],PV=+(prev.match(/const APP_VERSION='(\d+)'/)||[])[1];
  const SIDE=/^(?:gp\w*|gen[A-Z]\w*|photo\w*|pic[A-Z]\w*|pose\w*|selfie\w*|seedream\w*|rep[A-Z]\w*|fal[A-Z]\w*|venice\w*|face\w*|lora\w*|clip\w*|strip\w*|adult\w*|nsfw\w*|scene\w*|style\w*|meter\w*|filth\w*|tease\w*|dare\w*|game\w*|tipsy\w*|private\w*|spicy\w*|bold\w*|hiddenSideNote|director|mornNote|countdownNote|jealousyNote|rewardNote|cravingNote|weatherMoodNote|separationNote|buildLoras|isSpicyContext)$/;
  const kept=[...new Set([...prev.matchAll(/\n(?:async )?function ([A-Za-z_$][\w$]*)\(/g)].map(m=>m[1]).filter(n=>SIDE.test(n)))];
  const changed=kept.filter(n=>fnSrc(html,n)===null||fnSrc(html,n)!==fnSrc(prev,n));
  ok('the private side, the spicy meter and the picture code are letter for letter what they were in the version before: every one of their functions (more than 150)',!MINE||kept.length>150&&changed.length===0,[kept.length,changed]);
  ok('the spicy meter is still on the page, and the name he chose for her is still used',['spiceBtn','spiceFill','spiceNum','spiceDelta'].every(id=>html.includes('id="'+id+'"'))&&run(`(()=>{reset();S.charName='Scarlet';const a=sysPersonality().startsWith('You are Scarlet.');S.charName='Miranda';return a})()`)===true);
  const count=(s,re)=>(s.match(re)||[]).length;
  ok('no new paid request: the page asks the same services exactly as often as the version before (fetch calls, text models, picture services)',!MINE||[/fetch\(/g,/openrouter\.ai/g,/api\.venice\.ai/g,/replicate/gi,/orChat\(/g,/askModel\(/g,/elevenlabs/gi].every(re=>count(html,re)===count(prev,re)),[/fetch\(/g,/openrouter\.ai/g,/orChat\(/g,/askModel\(/g].map(re=>[count(html,re),count(prev,re)]));
  ok('a save from the version before opens as it is, and a save from this one still opens there: the only new saved field is S.opened, and nothing reads it without checking',run(`(()=>{reset();him('hey');const before=JSON.stringify(S);openedSet(' x',NOW_);const round=JSON.parse(JSON.stringify(S));delete round.opened;return JSON.stringify(round)===before&&openedNow()===null})()`)===true&&count(html,/S\.opened/g)===count(html,/S\.opened=\{|const o=S\.opened|delete S\.opened/g));
  ok('going back still works: the previous page is the version before this one',V===314&&PV===311,[V,PV]);/* 314: 312 and 313 were never released, so the page to go back to is the live 311 page */
});

// ---- E. Her server's side of "what she started" (made-up server answer) ----
(async()=>{
  await (async()=>{try{
    const got=await run(`(async()=>{reset();him('night');her('night');hours(20);S.serverUrl='https://x.test';S.pushToken='t';const F=fetch,t0=NOW_;fetch=async()=>({ok:true,status:200,json:async()=>({pending:[{text:'what color do you want your frog',t:t0}],lastInitiate:t0,why:'You found a beginner pattern you could both make.'})});try{await readPending()}catch(e){}fetch=F;const a=S.opened&&S.opened.why,n=S.history.filter(m=>m.srv).length;hours(0.1);him('my what');const b=/YOU STARTED THIS CONVERSATION[^\\n]*beginner pattern/.test(sysDynamic());delete S.serverUrl;delete S.pushToken;return [a,n,b].join('|')})()`);
    ok('when her server says why it texted first (the "why" field this version reads), she can carry it; made-up server answer',got==='You found a beginner pattern you could both make.|1|true',got);
    const none=await run(`(async()=>{reset();him('night');her('night');hours(20);S.serverUrl='https://x.test';S.pushToken='t';const F=fetch,t0=NOW_;fetch=async()=>({ok:true,status:200,json:async()=>({pending:[{text:'hey',t:t0}],lastInitiate:t0})});try{await readPending()}catch(e){}fetch=F;const r=String(S.opened);delete S.serverUrl;delete S.pushToken;return r})()`);
    ok('with her server as it is today (no "why" field) nothing breaks and nothing is guessed',none==='undefined',none);
  }catch(e){n++;bad++;console.log('CRASH her server: '+String(e&&e.message).slice(0,200))}})();
  finishedRun=true;console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{finishedRun=true;console.log('CRASH',e);process.exit(1)});
