// Run when the character panel, the test chat or how a text is built changes:  node tests/character-browser.js   (needs Chrome and Playwright; about a minute)
// Real Chrome, phone-sized, opens the real app. Nothing leaves this machine: every outside address is refused, and the one the texts go to
// (OpenRouter) is answered by a pretend AI in this file. No keys, no cost.
// It checks what the pretend browser in tests/character.js cannot: that the page starts without errors, the panel really draws and opens
// from both places, its fields save and are still there after a reload, the test chat leaves the real chat alone, and a real text
// still goes out and comes back through the whole path. It starts on previous.html (the app from before this update) so the saved chat
// it carries over was really written by the old app, and ends by stepping back to it, the way "Go back to the previous version" does.
const http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
let chromium;try{({chromium}=require('playwright'))}catch(e){try{({chromium}=require('/opt/npm-tools/node_modules/playwright'))}catch(x){console.log('Skipped: Playwright is not installed here.');process.exit(0)}}
const CHROME=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));if(!CHROME){console.log('Skipped: no Chrome here.');process.exit(0)}
const APP=process.env.APP||path.join(root,'index.html'),BEFORE=path.join(root,'previous.html'),SHOTS=process.env.SHOTS||'';let serve=BEFORE;
let bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass)bad++;console.log((pass?'ok    ':'FAIL  ')+name+(got===undefined||pass?'':'  ->  '+JSON.stringify(got)))};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
  if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return r.end(fs.readFileSync(serve))}
  r.writeHead(404);r.end()});
(async()=>{
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/';
  const browser=await chromium.launch({executablePath:CHROME,headless:true,args:['--no-sandbox']});
  // She sleeps at night, so a text sent to her after midnight gets no answer until morning, and the "real text" check below failed whenever this ran at night
  // (found December 29, 2026 at 2:50 AM: the untouched live app failed it the same way). The page is given a time zone in which it is mid-afternoon right now.
  const awakeZone=(()=>{const off=((14-new Date().getUTCHours())+24)%24;return off<=14?'Etc/GMT-'+off:'Etc/GMT+'+(24-off)})();
  const c=await browser.newContext({timezoneId:awakeZone,serviceWorkers:'block',viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  // The pretend AI. It answers by what it is asked for: a read of the room, some other JSON, or a text from her.
  const asked=[],refused=new Set();let reply='fine. you win this one\ndont get used to it [FEEL: amused | 4 | he said something dumb | him]';
  await c.route('**/*',async rt=>{const url=rt.request().url();
    if(url.startsWith(base))return rt.continue();
    if(/^https:\/\/openrouter\.ai\/api\/v1\/chat\/completions/.test(url)){
      let body={};try{body=JSON.parse(rt.request().postData()||'{}')}catch(e){}
      const sys=String(body.messages&&body.messages[0]&&body.messages[0].content||''),all=JSON.stringify(body.messages||[]);
      const kind=/WHO YOU ARE \(live it, never announce it\)/.test(sys)&&/WHERE YOU TWO STAND/.test(all)?'text':/"room"/.test(all)&&/"means"/.test(all)?'read':'other';
      asked.push({kind,sys,all,auth:rt.request().headers()['authorization']||''});
      const content=kind==='text'?reply:kind==='read'?'{"clue":"plain","room":"normal","means":"he is just talking","sure":8,"thought":"ok"}':'{}';
      return rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'x',choices:[{message:{role:'assistant',content},finish_reason:'stop'}],usage:{prompt_tokens:1,completion_tokens:1}})})}
    try{refused.add(new URL(url).host)}catch(e){}
    return rt.abort()});
  const errs=[],p=await c.newPage();p.on('pageerror',e=>errs.push(String(e.message).slice(0,200)));
  const shot=async name=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,name+'.png')})};
  await p.goto(base);
  await p.waitForFunction(()=>typeof S==='object'&&typeof sysStatic==='function'&&typeof _saveNow==='function',null,{timeout:30000});
  await p.waitForTimeout(1500);
  const oldV=await p.evaluate(()=>APP_VERSION);
  ok('the app from before the update starts (this is the one that writes the saved chat)',errs.length===0&&typeof oldV==='string',errs);

  // ---- A saved chat like the one on his phone, from before this update: closeness and bond, no new fields
  await p.evaluate(()=>{S.charName='Miranda';S.apiKey='sk-or-v1-testkey0123456789abcdef';S.close=62;S.bond={trust:70,comfort:58,play:0};delete S.rel;delete S.marks;delete S.projects;delete S.charEdit;delete S.emojiUse;
    S.charPrompt='She loves rain. She is bubbly.';S.memory='They met in November at the store.';S.facts={him:['drives a truck'],her:['hates olives'],dates:[]};S.highlights=['the night they stayed up talking about Terraria'];
    S.inner={seeded:true,fears:['turning into her mom'],dreams:['having her own classroom one day','having a place with big windows and a cat'],values:['loyalty'],secrets:['writes poetry in her notes app'],wants:[],quirks:[],guilts:[],opinions:[]};
    const t=Date.now()-3600000;S.history=[{role:'user',content:'hey',t},{role:'assistant',content:'hey',t:t+60000}];S.msgCount=2;S.firstTalk=t-30*864e5;S.lastMsgTime=t+60000;save();return _saveNow&&_saveNow()});
  await p.waitForTimeout(1200);errs.length=0;serve=APP;await p.reload();
  await p.waitForFunction(()=>typeof S==='object'&&typeof charPanelOpen==='function'&&S.charName==='Miranda',null,{timeout:30000});await p.waitForTimeout(1500);
  const newV=await p.evaluate(()=>APP_VERSION);
  ok('the update loads over it with no errors, as a newer version',errs.length===0&&newV!==oldV&&+newV>+oldV,[oldV,newV,errs]);
  const kept=await p.evaluate(()=>({close:S.close,trust:S.bond.trust,hist:S.history.length,mem:S.memory,him:S.facts.him.join(),hi:(S.highlights||[]).join(),notes:S.charPrompt}));
  ok('what was saved before the update is all still there',kept.close===62&&kept.trust===70&&kept.hist===2&&kept.mem==='They met in November at the store.'&&kept.him==='drives a truck'&&/Terraria/.test(kept.hi)&&kept.notes==='She loves rain. She is bubbly.',kept);

  // ---- The panel
  await p.evaluate(()=>{document.getElementById('settingsBtn')&&0;charPanelOpen()});await p.waitForTimeout(300);
  const drawn=await p.evaluate(()=>({show:document.getElementById('charModal').classList.contains('show'),cats:[...document.querySelectorAll('#charBody .s-cat-head')].map(x=>x.textContent.trim()),areas:document.querySelectorAll('#charBody textarea').length,sliders:document.querySelectorAll('#charBody input[type=range]').length,vis:(()=>{const r=document.getElementById('charBody').getBoundingClientRect();return r.width>300&&r.height>200})()}));
  ok('the panel opens and draws its eight sections',drawn.show&&drawn.vis&&JSON.stringify(drawn.cats)===JSON.stringify(['Core personality','Communication','Relationship','Inner life','Memories','Current life','Personality debugging','Test conversation']),drawn);
  ok('it has the boxes, a slider for each of the seven lasting sides, and the passing one (annoyed with him) shown by itself',drawn.areas>=25&&drawn.sliders===7&&await p.evaluate(()=>/^\d+\/100/.test(document.getElementById('cpIrr').textContent)),[drawn.areas,drawn.sliders]);
  await shot('1-core');
  ok('the first time it opens, how she stands with him is worked out from what was already saved, and the old numbers are untouched',await p.evaluate(()=>S.rel&&S.rel.trust===70&&S.rel.comfort===58&&S.close===62&&S.bond.trust===70),await p.evaluate(()=>JSON.stringify(S.rel)));
  ok('her old starting lines about school were swapped, the rest of her inner life kept',await p.evaluate(()=>!JSON.stringify(S.inner).includes('classroom')&&S.inner.dreams.includes('having a place with big windows and a cat')&&S.inner.secrets.includes('writes poetry in her notes app')),await p.evaluate(()=>JSON.stringify(S.inner)));
  // open every section by tapping its header, the way he would
  for(const id of ['cpTalk','cpRel','cpInner','cpMem','cpLife','cpDebug','cpTest']){await p.click('#'+id+' > .s-cat-head');await p.waitForTimeout(80)}
  ok('every section opens when its header is tapped',await p.evaluate(()=>[...document.querySelectorAll('#charBody .s-cat')].every(x=>!x.classList.contains('closed')&&x.querySelector('.s-cat-body').getBoundingClientRect().height>20)));
  ok('nothing on the panel is wider than the phone screen',await p.evaluate(()=>{const w=document.getElementById('charBody').clientWidth;return [...document.querySelectorAll('#charBody *')].every(x=>x.getBoundingClientRect().width<=w+1)&&document.getElementById('charBody').scrollWidth<=w+1}),await p.evaluate(()=>{const w=document.getElementById('charBody').clientWidth;return [w,...[...document.querySelectorAll('#charBody *')].filter(x=>x.getBoundingClientRect().width>w+1).slice(0,4).map(x=>x.tagName+'#'+x.id+':'+Math.round(x.getBoundingClientRect().width))]}));
  for(const [id,name] of [['cpTalk','2-communication'],['cpRel','3-relationship'],['cpInner','4-inner-life'],['cpMem','5-memories'],['cpLife','6-current-life'],['cpDebug','7-debugging'],['cpTest','8-test-chat']]){await p.evaluate(id=>document.getElementById(id).scrollIntoView({block:'start'}),id);await p.waitForTimeout(60);await shot(name)}
  const dbg0=await p.evaluate(()=>document.getElementById('cpDebugBody').innerText);
  ok('before any text, debugging says so and already points out his own note that fights her definition',/Nothing yet this session/.test(dbg0)&&/bubbly/.test(dbg0)&&/describes the earlier bubbly or timid version of her/.test(dbg0),dbg0.slice(0,500));
  await p.click('#cpDbgNow');await p.waitForTimeout(200);
  const dbg=await p.evaluate(()=>document.getElementById('cpDebugBody').textContent);
  ok('"Show what she would be told right now" lays out her instructions in parts, with no call made',/WHO YOU ARE/.test(dbg)&&/HOW YOU TEXT/.test(dbg)&&/YOUR HUMOR/.test(dbg)&&/not sent, built to look at/.test(dbg)&&asked.filter(a=>a.kind==='text').length===0,dbg.slice(0,500));
  await shot('7b-debugging-shown');
  ok('no key is shown anywhere on the panel',await p.evaluate(()=>!document.getElementById('charBody').innerHTML.includes('testkey0123456789')&&!document.getElementById('charBody').innerHTML.includes('sk-or-v1')));

  // ---- Change things and save
  await p.fill('#cpSec_humor','She tells knock knock jokes. Badly. On purpose.');
  await p.selectOption('#cpEmoji','none');await p.selectOption('#cpDating','1');
  await p.evaluate(()=>{const s=document.getElementById('cpRel_trust');s.value='88';s.dispatchEvent(new Event('input',{bubbles:true}))});
  ok('a slider says what its number means as it moves',await p.evaluate(()=>/^88 \u00b7 \S/.test(document.getElementById('cpRelV_trust').textContent)),await p.evaluate(()=>document.getElementById('cpRelV_trust').textContent));
  await p.fill('#cpProjects','a crochet cardigan | active | 40% | 7 | cream yarn');
  await p.click('#cpSave');await p.waitForTimeout(1300);
  const saved=await p.evaluate(()=>({edit:JSON.stringify(S.charEdit),emoji:S.emojiUse,dating:S.dating,trust:S.rel.trust,proj:(S.projects||[]).map(x=>x.name+':'+x.progress).join(),stat:sysStatic(),brief:characterBrief(),btn:document.getElementById('cpSave').textContent,notes:S.charPrompt,close:S.close}));
  ok('Save keeps his wording, the emoji setting, dating, the slider and her project',saved.edit==='{"humor":"She tells knock knock jokes. Badly. On purpose."}'&&saved.emoji==='none'&&saved.dating===true&&saved.trust===88&&saved.proj==='a crochet cardigan:40'&&saved.notes==='She loves rain. She is bubbly.'&&saved.close===62,{...saved,stat:'',brief:''});
  ok('and her very next text is built from it, the short version too',saved.stat.includes('She tells knock knock jokes. Badly. On purpose.')&&!saved.stat.includes('Your humor is dry and dark')&&saved.stat.includes('You do not use emojis.')&&saved.stat.includes('You two are dating')&&saved.brief.includes('She tells knock knock jokes. Badly.'));
  await p.evaluate(()=>_saveNow&&_saveNow());await p.waitForTimeout(600);await p.reload();
  await p.waitForFunction(()=>typeof S==='object'&&typeof charPanelOpen==='function'&&S.charName==='Miranda',null,{timeout:30000});await p.waitForTimeout(1200);
  ok('all of it is still there after closing and opening the app',await p.evaluate(()=>S.charEdit&&S.charEdit.humor==='She tells knock knock jokes. Badly. On purpose.'&&S.emojiUse==='none'&&S.dating===true&&S.rel.trust===88&&(S.projects||[]).length===1&&sysStatic().includes('knock knock')),await p.evaluate(()=>JSON.stringify([S.charEdit,S.emojiUse,S.dating,S.rel&&S.rel.trust,(S.projects||[]).length])));
  // back to the built-in wording
  await p.evaluate(()=>charPanelOpen());await p.waitForTimeout(200);
  ok('a section he changed offers a way back',await p.evaluate(()=>!!document.querySelector('#charBody [data-cpreset="humor"]')));
  await p.click('#cpTalk > .s-cat-head');await p.waitForTimeout(100);
  await p.click('#charBody [data-cpreset="humor"]');await p.waitForTimeout(200);
  await p.selectOption('#cpEmoji','rare');await p.click('#cpSave');await p.waitForTimeout(1300);
  ok('going back restores the built-in wording at once',await p.evaluate(()=>!S.charEdit.humor&&sysStatic().includes('Your humor is dry and a little dark')/* Dec 29 (306): her new wording */&&S.emojiUse==='rare'&&sysStatic().includes('Emojis are rare for you:')/* Dec 29 (302): her new wording */));

  // ---- The test chat
  const before=await p.evaluate(()=>JSON.stringify([S.history.length,S.msgCount,S.close,S.rel,S.emo||null,S.bond,S.marks||null,S.lastMsgTime,S.memory,document.getElementById('messages').children.length]));
  // Let the real app finish what it does by itself after opening (she gets dressed, her day is looked up), so the count below is the test chat's alone.
  const quiet=async()=>{for(let last=-1,same=0;same<3;){await p.waitForTimeout(1000);if(asked.length===last)same++;else{same=0;last=asked.length}}};
  await p.evaluate(()=>{try{currentOutfit();return outfitSettled()}catch(e){}});await quiet();
  asked.length=0;
  await p.evaluate(()=>{document.getElementById('cpTest').classList.remove('closed');document.getElementById('cpTest').scrollIntoView({block:'start'})});
  await p.fill('#cpTestIn','i hate you so much right now');await p.click('#cpTestSend');
  await p.waitForFunction(()=>!SBX.wait&&SBX.turns.length>=3,null,{timeout:15000});
  const log=await p.evaluate(()=>document.getElementById('cpTestLog').innerText);
  ok('a test text gets her answer as separate texts, lowercase and unchanged, with what she felt under it',/i hate you so much right now/.test(log)&&/fine\. you win this one/.test(log)&&/dont get used to it/.test(log)&&/felt: amused 4\/10/.test(log)&&!/FEEL/.test(log),log);
  const texts=asked.filter(a=>a.kind==='text');
  ok('it was one call, with her full instructions and only the test chat in it',asked.length===1&&texts.length===1&&/i hate you so much right now/.test(texts[0].all)&&!/"content":"hey"/.test(texts[0].all),asked.map(a=>a.kind+': '+a.sys.slice(0,160)+' ... '+a.all.slice(-200)));
  ok('nothing in the real chat moved: its texts, her memory, how she stands with him, her mood',await p.evaluate(()=>JSON.stringify([S.history.length,S.msgCount,S.close,S.rel,S.emo||null,S.bond,S.marks||null,S.lastMsgTime,S.memory,document.getElementById('messages').children.length]))===before);
  await shot('9-test-chat-used');
  await p.evaluate(()=>{document.getElementById('cpDebug').classList.remove('closed');document.getElementById('cpDebug').scrollIntoView({block:'start'})});await p.waitForTimeout(100);
  const dbg2=await p.evaluate(()=>document.getElementById('cpDebugBody').innerText);
  ok('debugging then shows what that test reply was built from and how it went out',/test chat/.test(dbg2)&&/fine\. you win this one/.test(dbg2),dbg2.slice(0,400));
  await shot('10-debugging-after-test');
  await p.click('#cpTestReset');await p.waitForTimeout(150);
  ok('Start over empties the test chat',await p.evaluate(()=>SBX.turns.length===0&&/Empty/.test(document.getElementById('cpTestLog').innerText)));
  await p.click('#charClose');await p.waitForTimeout(150);
  ok('the panel closes',await p.evaluate(()=>!document.getElementById('charModal').classList.contains('show')));

  // ---- It also opens from Settings and from her contact card
  ok('the buttons that open it are on the page',await p.evaluate(()=>!!document.getElementById('mCharPanel')&&!!document.getElementById('charBtn')&&typeof document.getElementById('mCharPanel').onclick==='function'&&typeof document.getElementById('charBtn').onclick==='function'));
  await p.evaluate(()=>document.getElementById('mCharPanel').onclick());await p.waitForTimeout(200);
  ok('Settings opens it',await p.evaluate(()=>document.getElementById('charModal').classList.contains('show')&&!document.getElementById('settingsModal').classList.contains('show')));
  await p.click('#charClose');

  // ---- A real text, start to finish, through the real page
  asked.length=0;errs.length=0;reply='nothing. just got off work\nmy feet are done [FEEL: tired | 4 | long shift | work]';
  const had=await p.evaluate(()=>S.history.length);
  // Dec 29 (302): an occasional typo is planted again (his decision), at random. This check compares her text letter for letter, so typos are held off for it;
  // the typo code has its own check in tests/character.js.
  // Dec 29 (306): the same goes for her being pulled away mid-reply ("hold on", then back a minute or two later), which fires at random in about one reply in ten
  // and made this check fail now and then since 301: with the pretend AI the hold text is "{}" and the rest arrives after the check has given up. It is held off here
  // the way the app itself holds it off after any quirk (one quirk, then ten texts and eight minutes without another).
  await p.evaluate(()=>{window.__addTypos=addTypos;addTypos=t=>({text:t,correction:null});S.quirk={at:Date.now(),n:S.msgCount||0}});
  await p.fill('#msgInput','what are you up to');await p.click('#sendBtn');
  let got=false;try{await p.waitForFunction(h=>S.history.slice(h).some(m=>m.role==='assistant'&&/my feet are done/.test(m.content)),had,{timeout:150000});got=true}catch(e){}
  await p.waitForTimeout(1500);
  const out=await p.evaluate(h=>({mine:S.history.slice(h).filter(m=>m.role==='assistant').map(m=>m.content).join('\n'),emo:S.emo&&S.emo.f,ask:typeof LAST_ASK==='object'&&LAST_ASK?{origin:LAST_ASK.origin,stat:LAST_ASK.static.length,dyn:/WHERE YOU TWO STAND/.test(LAST_ASK.dynamic)}:null,outp:typeof LAST_OUT==='object'&&LAST_OUT?LAST_OUT.final:null,shown:document.getElementById('messages').innerText.slice(-300)}),had);
  ok('a real text gets her reply on the screen',got&&/just got off work/.test(out.mine)&&/my feet are done/.test(out.mine)&&/just got off work/.test(out.shown),out);
  ok('it comes out as she wrote it (typos held off for this check): no capitals added, the feeling tag kept out of sight and on record',out.mine==='nothing. just got off work\nmy feet are done'||out.mine.replace(/\n+/g,'\n')==='nothing. just got off work\nmy feet are done',out.mine)||0;
  ok('her feeling from that text is on record',out.emo==='tired',out.emo);
  await p.evaluate(()=>{addTypos=window.__addTypos});
  const main=asked.filter(a=>a.kind==='text').at(-1);
  ok('that text was built from her one definition and how she stands with him',!!main&&/WHO YOU ARE \(live it, never announce it\)/.test(main.sys)&&/WHERE YOU TWO STAND/.test(main.all)&&!/more than half of your texts|HOW REAL TEXTING WITH YOU LOOKS/.test(main.all));
  ok('what it was built from is kept for the debugging view',!!out.ask&&out.ask.stat>5000&&out.ask.dyn===true&&/just got off work/.test(out.outp||''),out.ask);
  ok('no errors on the page through all of it',errs.length===0,errs);
  ok('nothing was sent anywhere but the pretend AI',[...refused].every(h=>!/venice|replicate|bytepluses|ark\.|fal\.|openai|anthropic/i.test(h)),[...refused]);
  await shot('11-real-chat');
  // ---- 306: a natural reply goes through the whole path as she wrote it. Nothing is polished, cut or handed to a second model, and no typo is added.
  {const before=asked.length,hadN=await p.evaluate(()=>S.history.length);
   reply='bitch i might \u{1F62D}\nthis thing barely even works\nwow ok now its making a noise [FEEL: amused | 4 | his joke | him]';
   await p.evaluate(()=>{delete S.typos;S.quirk={at:Date.now(),n:S.msgCount||0};S.history.push({role:'assistant',content:'my apartment is cold as hell',t:Date.now()-4000})});
   await p.fill('#msgInput','threaten the heater maybe itll work better');await p.click('#sendBtn');
   let ok306=false;try{await p.waitForFunction(h=>S.history.slice(h).some(m=>m.role==='assistant'&&/making a noise/.test(m.content)),hadN,{timeout:150000});ok306=true}catch(e){}
   await p.waitForTimeout(1200);
   const got306=await p.evaluate(h=>S.history.slice(h).filter(m=>m.role==='assistant'&&!m.note&&(m.t||0)>Date.now()-140000&&!/cold as hell/.test(m.content)).map(m=>m.content).join('|'),hadN);
   const second306=asked.slice(before).filter(a=>/realism filter/.test(a.all)).length;
   ok('a natural reply reaches him exactly as she wrote it: the blunt laugh, the plain line and the "wow ok" opener are all there, nothing was sent for a second look, and no typo was added',ok306&&got306==='bitch i might \u{1F62D}|this thing barely even works|wow ok now its making a noise'&&second306===0,[got306,second306]);
  }
  // ---- 305: the private side's privacy controls, in the real page with real storage
  // A photo log entry written by the version before, with what was asked for still in it, is waiting when this version starts.
  const before305=await p.evaluate(()=>{save();_saveNow&&_saveNow();localStorage.removeItem('photo.prompts');localStorage.setItem('photo.activity',JSON.stringify([{kind:'Chat photo',at:Date.now()-6e4,ms:4200,attempts:[{name:'Venice',usd:0.03}],result:'Completed',sent:'OLD-PROMPT-TEXT'}]));return {hist:S.history.length,mem:S.memory}});
  await p.waitForTimeout(1200);errs.length=0;await p.reload();
  await p.waitForFunction(()=>typeof S==='object'&&typeof sysStatic==='function'&&typeof _saveNow==='function'&&typeof privTrack==='function',null,{timeout:30000});await p.waitForTimeout(1500);
  const log305=await p.evaluate(async()=>{
    const stored=()=>JSON.parse(localStorage.getItem('photo.activity')||'[]'),box=document.getElementById('photoPrompts'),r={};
    r.old=stored()[0];r.box=!!box&&box.checked;r.keeps=photoJobs.keepsPrompts();r.claim=document.getElementById('photoDialog').innerText;
    const job=()=>photoJobs.run('t305-'+Math.random(),'Chat photo',async j=>{j.sent='PROMPT-305';j.done();return 1});
    await job();r.off=stored()[0];
    box.checked=true;box.onchange();await job();r.on=stored()[0];
    document.getElementById('photoPromptsClear').onclick();r.cleared=stored().some(x=>'sent' in x);r.stillOn=photoJobs.keepsPrompts();
    await job();box.checked=false;box.onchange();r.offAgain=stored().some(x=>'sent' in x);r.count=stored().length;
    return r});
  ok('the photo activity log starts without what was asked for: an entry left by the version before loses it and keeps its provider, time, cost and result, and the screen no longer says something it does not do',log305.old&&!('sent' in log305.old)&&log305.old.result==='Completed'&&log305.old.ms===4200&&log305.old.attempts[0].name==='Venice'&&log305.box===false&&log305.keeps===false&&!/No prompts, images or credentials/.test(log305.claim)&&/What was asked for is not kept unless you turn it on below/.test(log305.claim),log305);
  ok('keeping what was asked for is his switch: off, a new photo job is logged without it; on, it is kept; "Clear saved prompts" removes it and leaves the switch alone; switching off removes it too; the entries themselves stay',log305.off&&!('sent' in log305.off)&&log305.off.result==='Completed'&&log305.on&&log305.on.sent==='PROMPT-305'&&log305.cleared===false&&log305.stillOn===true&&log305.offAgain===false&&log305.count>=4,log305);
  const priv305=await p.evaluate(async()=>{
    const r={sel:!!document.getElementById('mPreview'),mode:previewMode(),from:S.privTagFrom>0,hist:S.history.length,mem:S.memory};
    const P=privateNow;privateNow=()=>true;const a=putText('come here');privateNow=()=>false;const b=putText('anyway. did you eat');privateNow=P;
    r.tags=[a.priv,b.priv].join();r.drawn=document.getElementById('messages').innerText.includes('anyway. did you eat');
    S.history.splice(S.history.indexOf(a),1);S.history.splice(S.history.indexOf(b),1);S.msgCount-=2;delete S.privNow;delete S.privLast;
    setPreview('all');await prefsSync();const c=await caches.open('cfg'),got=await (await c.match('prefs')).json();r.pref=[S.notePreview,got.preview,got.patterns.length].join();
    setPreview('private');await prefsSync();r.back=(await (await c.match('prefs')).json()).preview;render(true);save();return r});
  ok('what was saved by the version before is all there after the update, and the new version starts marking private texts from now on',priv305.hist===before305.hist&&priv305.mem===before305.mem&&priv305.from===true,[priv305,before305]);
  ok('in the real page her texts are marked as they are sent and drawn as always, the notification setting is in Settings, starts at hiding private texts, and his choice is handed to the background helper',priv305.sel&&priv305.mode==='private'&&priv305.tags==='1,'&&priv305.drawn&&priv305.pref==='all,all,2'&&priv305.back==='private',priv305);
  ok('no errors on the page through the 305 checks',errs.length===0,errs);
  // ---- Stepping back to the previous version with everything the new one saved
  const at=await p.evaluate(()=>{save();_saveNow&&_saveNow();return {hist:S.history.length,mem:S.memory,close:S.close}});
  await p.waitForTimeout(1200);errs.length=0;serve=BEFORE;await p.reload();
  await p.waitForFunction(()=>typeof S==='object'&&typeof _saveNow==='function'&&S.charName==='Miranda',null,{timeout:30000});await p.waitForTimeout(1500);
  const back=await p.evaluate(()=>({v:APP_VERSION,hist:S.history.length,mem:S.memory,close:S.close,rel:!!S.rel,stat:typeof sysStatic==='function'&&sysStatic().length>5000}));
  ok('going back to the previous version works on what the new one saved: it starts clean, the chat and her memory are there, and the new fields are carried along untouched',errs.length===0&&back.v===oldV&&back.hist===at.hist&&back.mem===at.mem&&back.close===at.close&&back.rel&&back.stat,[back,at,errs]);
  await browser.close();srv.close();
  console.log((bad?bad+' of '+n+' failed':'All '+n+' checks passed')+(refused.size?' \u00b7 refused, as meant: '+[...refused].join(', '):''));process.exit(bad?1:0);
})().catch(e=>{console.log('CRASH',String(e&&e.stack||e).slice(0,600));process.exit(1)});
