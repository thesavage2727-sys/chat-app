// Run when anything about saving or starting up changes:  node tests/storage-browser.js   (needs Chrome and Playwright; about 3 minutes)
// Real Chrome runs the app from before her saved state moved to the phone's big storage (version 225) and the app as it is now,
// served from one address so both share their storage like on the phone: the update, a chat too long for the small storage,
// the big storage failing in different ways, restoring a backup, erasing on purpose.
const http=require('http'),fs=require('fs'),path=require('path'),{execSync}=require('child_process'),root=path.join(__dirname,'..');
let chromium;try{({chromium}=require('playwright'))}catch(e){try{({chromium}=require('/opt/npm-tools/node_modules/playwright'))}catch(x){console.log('Skipped: Playwright is not installed here.');process.exit(0)}}
const CHROME=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));if(!CHROME){console.log('Skipped: no Chrome here.');process.exit(0)}
const OLD=execSync('git -C '+JSON.stringify(root)+' show c5e7b85:index.html',{maxBuffer:1e8}).toString(),NEW=fs.readFileSync(path.join(root,'index.html'),'utf8'),V=(NEW.match(/const APP_VERSION='(\d+)'/)||[])[1];
let serve=OLD,bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass)bad++;console.log((pass?'ok    ':'FAIL  ')+name+(got===undefined?'':'  ->  '+JSON.stringify(got)))};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'||u==='/index.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});r.end(q.method==='HEAD'?'':serve)}else{r.writeHead(404);r.end()}});
const idbRead=`(()=>new Promise((res,rej)=>{const q=indexedDB.open('herState',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onerror=()=>rej(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('s'),out={};for(const k of ['now','prev','moved','day']){const g=tx.objectStore('s').get(k);g.onsuccess=()=>{const v=g.result;out[k]=v&&typeof v==='object'?{at:v.at,n:v.n,day:v.day,len:v.json.length,msgs:(JSON.parse(v.json).history||[]).length,last:((JSON.parse(v.json).history||[]).at(-1)||{}).content,stamped:'savedAt' in JSON.parse(v.json)}:v||null}}tx.oncomplete=()=>{db.close();res(out)}}}))()`;
(async()=>{
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/';
  const browser=await chromium.launch({executablePath:CHROME,headless:true,args:['--no-sandbox']});
  const ctx=async()=>{const c=await browser.newContext({serviceWorkers:'block'});
    await c.route('**/*',rt=>rt.request().url().startsWith(base)?rt.continue():rt.abort());
    // A switch to make the big storage fail ('1' = refuses, '2' = never answers), and a count of which "page shown" listeners got their call.
    await c.addInitScript(()=>{const mode=sessionStorage.getItem('breakBig');if(mode){const o=indexedDB.open.bind(indexedDB);indexedDB.open=function(name,...a){if(name==='herState'){if(mode==='1')throw new Error('broken');return {}}return o(name,...a)}}
      const add=window.addEventListener;window.__ps=[];window.addEventListener=function(t,f,o){if(t==='pageshow'){const id=window.__ps.push(0)-1;return add.call(this,t,function(e){window.__ps[id]++;return f.apply(this,arguments)},o)}return add.call(this,t,f,o)}});
    return c};
  const open=async(c,errs)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e.message).slice(0,140)));await p.goto(base);return p};
  const up=p=>p.waitForFunction(()=>typeof S==='object'&&typeof _saveNow==='function'&&typeof lifeResume==='function',null,{timeout:30000});
  const seed=(p,count,pad)=>p.evaluate(([count,pad])=>{S.charName='Test';S.apiKey='sk-test';S.charPrompt='a test character';S.memory='she remembers the lake';for(let i=0;i<count;i++)S.history.push({role:i%2?'assistant':'user',content:'message number '+i+pad,t:1700000000000+i*60000});S.msgCount=count;_saveDirty=true;_saveNow();return (localStorage.getItem('chat_v16')||'').length},[count,pad||'']);
  const update=async p=>{await p.waitForTimeout(2200);serve=NEW;await p.evaluate(()=>{try{localStorage.removeItem('chat_seen')}catch(e){}checkUpdate()});try{await p.waitForURL(u=>u.search.includes('v='+V),{timeout:6000})}catch(e){await p.goto(base+'?v='+V)}await up(p)};

  // ---- A. An ordinary phone: a small saved chat, the app updates itself from 225 to the version now
  serve=OLD;let c=await ctx(),eOld=[],p=await open(c,eOld);await up(p);
  const smallLen=await seed(p,200);await p.reload();await up(p);await p.waitForTimeout(1800);const oldDom=await p.evaluate(()=>document.getElementById('messages').children.length+':'+document.getElementById('messages').innerText.length+':'+getComputedStyle(document.getElementById('chatScreen')).display);const eNew=[];p.on('pageerror',e=>eNew.push(String(e.message).slice(0,140)));
  const oldErrs=eOld.slice();eOld.length=0;
  await update(p);await p.waitForTimeout(1500);
  let r=await p.evaluate(async()=>{save();await new Promise(r=>setTimeout(r,900));await BIG.idle();return{from:BOOT.from,v:APP_VERSION,msgs:S.history.length,name:S.charName,mem:S.memory,home:localStorage.getItem('chat_home'),mirror:(localStorage.getItem('chat_v16')||'').length,healthy:BIG.me.healthy,wired:typeof document.getElementById('bkSave').onclick,ps:window.__ps,dom:document.getElementById('messages').children.length+':'+document.getElementById('messages').innerText.length+':'+getComputedStyle(document.getElementById('chatScreen')).display}});
  let d=await p.evaluate(idbRead);
  ok('A1 after the update she starts from the copy she always had, with every text',r.from==='small'&&r.v===V&&r.msgs===200&&r.name==='Test'&&r.mem==='she remembers the lake',r);
  ok('A2 her state is then in the big storage, read back, with the copy from before the move beside it',r.home==='big'&&r.healthy===true&&d.now&&d.now.msgs===200&&d.now.stamped&&d.moved&&d.moved.msgs===200&&!d.moved.stamped&&r.mirror>0,d);
  ok('A3 the app runs as before: the chat is drawn the same, buttons are wired, every "page shown" listener got its call, and no new errors',r.dom===oldDom&&parseInt(oldDom)>20&&r.wired==='function'&&r.ps.length>=2&&r.ps.every(x=>x>=1)&&eOld.concat(eNew).filter(x=>!oldErrs.includes(x)).length===0,{bubbles:[oldDom,r.dom],ps:r.ps,before:oldErrs,after:eOld.concat(eNew)});
  const t0=Date.now();await p.reload();await up(p);const bootSmall=Date.now()-t0;
  r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length,last:S.history.at(-1).content}));
  ok('A4 opened again, she starts from the big storage',r.from==='big'&&r.msgs===200&&r.last==='message number 199',{...r,ms:bootSmall});
  // the big storage refuses at start while the small copy is there: she starts from the small copy and keeps saving there
  await p.evaluate(()=>sessionStorage.setItem('breakBig','1'));await p.reload();await up(p);
  r=await p.evaluate(async()=>{const from=BOOT.from;S.history.push({role:'user',content:'said while the big storage was down',t:Date.now()});_saveDirty=true;_saveNow();await BIG.idle();return{from,msgs:S.history.length,healthy:BIG.me.healthy,mirrorHas:localStorage.getItem('chat_v16').includes('said while the big storage was down')}});
  ok('A5 big storage down at start: she starts from the small copy and the new text is saved there',r.from==='small'&&r.msgs===201&&r.healthy===false&&r.mirrorHas,r);
  await p.evaluate(()=>sessionStorage.removeItem('breakBig'));await p.reload();await up(p);
  r=await p.evaluate(async()=>{const from=BOOT.from,last=S.history.at(-1).content;save();await new Promise(r=>setTimeout(r,900));await BIG.idle();return{from,last,msgs:S.history.length,healthy:BIG.me.healthy}});d=await p.evaluate(idbRead);
  ok('A6 big storage back: she starts from the newer small copy (not the older big one), and the big one catches up',r.from==='small'&&r.last==='said while the big storage was down'&&r.msgs===201&&r.healthy===true&&d.now.msgs===201,{...r,now:d.now.msgs});
  // restoring a backup
  r=await p.evaluate(async()=>{const b=fullBackup();b.state.history=b.state.history.slice(0,50);b.state.memory='from the backup';b.char.charName='Restored';b.state.charName='Restored';await applyBackup(b);S.memory='still in memory';S.charName='Still in memory';_saveDirty=true;_saveNow();save();await BIG.idle();return true});
  await p.reload();await up(p);r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length,mem:S.memory,name:S.charName}));
  ok('A7 a restored backup is what she starts from afterwards, her character included',r.msgs===50&&r.mem==='from the backup'&&r.name==='Restored',r);
  // her latest save is unreadable and there is no small copy: she starts from an older copy and he is told
  await p.evaluate(()=>new Promise((res,rej)=>{_saveStop=true;_saveDirty=false;localStorage.removeItem('chat_v16');const q=indexedDB.open('herState',1);q.onsuccess=()=>{const tx=q.result.transaction('s','readwrite');tx.objectStore('s').put({at:1,json:'{broken'},'now');tx.oncomplete=()=>{q.result.close();res()};tx.onerror=()=>rej(tx.error)}}));
  await p.reload();await up(p);await p.waitForTimeout(2000);r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length,told:/copy from before the move was loaded/.test(document.body.innerText)}));
  ok('A8 her latest save unreadable: she starts from the copy kept from before the move, and he is told',r.from==='moved'&&r.msgs===200&&r.told,r);
  await c.close();

  // ---- B. The chat grows past what the small storage can hold (about 9 MB of text)
  const grow=p=>p.evaluate(async()=>{const pad=' lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore';for(let i=0;i<60000;i++)S.history.push({role:i%2?'assistant':'user',content:'later text '+i+pad,t:1700100000000+i*1000});S.msgCount=S.history.length;
    let said='';const t=toast;toast=x=>{said=x;try{t(x)}catch(e){}};_saveDirty=true;_saveNow();if(typeof BIG==='object')await BIG.idle();await new Promise(r=>setTimeout(r,300));return{msgs:S.history.length,said,chars:JSON.stringify(S).length,mirror:(localStorage.getItem('chat_v16')||'').length}});
  serve=OLD;c=await ctx();let e2=[];p=await open(c,e2);await up(p);await seed(p,200);
  let g=await grow(p);await p.reload();await up(p);const oldKept=await p.evaluate(()=>S.history.length);
  ok('B1 before the move (225): the long chat does not save, and after reopening only the old part is there',g.msgs===60200&&/Storage is full/.test(g.said)&&oldKept===200,{said:g.said,kept:oldKept,chars:g.chars});
  await update(p);await p.waitForTimeout(600);
  g=await grow(p);d=await p.evaluate(idbRead);
  ok('B2 after the move (now): the same long chat saves, in the big storage alone',g.msgs===60200&&g.said===''&&g.mirror===0&&d.now.msgs===60200&&d.now.len===g.chars,{said:g.said,mirror:g.mirror,now:d.now&&d.now.msgs,chars:g.chars});
  const t1=Date.now();await p.reload();await up(p);const bootBig=Date.now()-t1;
  r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length,last:S.history.at(-1).content.slice(0,16)}));
  ok('B3 opened again, all 60,200 texts are there',r.from==='big'&&r.msgs===60200&&r.last==='later text 59999',{...r,ms:bootBig});
  // the very last text before the app goes away, with no small copy to fall back on
  await p.evaluate(()=>{S.history.push({role:'user',content:'LAST WORDS',t:Date.now()});save()});await p.reload();await up(p);
  r=await p.evaluate(()=>({last:S.history.at(-1).content,msgs:S.history.length}));
  ok('B4 a text typed right before the app is reloaded is kept',r.last==='LAST WORDS'&&r.msgs===60201,r);
  await p.evaluate(()=>{S.history.push({role:'user',content:'LAST WORDS 2',t:Date.now()});save()});await p.close({runBeforeUnload:true});await new Promise(r=>setTimeout(r,1500));
  p=await open(c,e2);await up(p);r=await p.evaluate(()=>({last:S.history.at(-1).content,msgs:S.history.length}));
  ok('B5 and one typed right before the app is closed',r.last==='LAST WORDS 2'&&r.msgs===60202,r);
  // the big storage does not answer and there is no small copy: the app must not start empty
  await p.evaluate(()=>sessionStorage.setItem('breakBig','1'));await p.reload();await p.waitForFunction(()=>/could not be opened/.test(document.body.innerText),null,{timeout:20000});
  r=await p.evaluate(()=>({app:typeof S,button:[...document.querySelectorAll('button')].some(b=>b.textContent==='Try again')}));
  ok('B6 big storage refuses and no small copy: the app waits and asks to be opened again instead of starting empty',r.app==='undefined'&&r.button,r);
  await p.evaluate(()=>sessionStorage.removeItem('breakBig'));await Promise.all([p.waitForNavigation(),p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Try again').click())]);await up(p);
  r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length}));
  ok('B7 "Try again" then opens her with everything',r.from==='big'&&r.msgs===60202,r);
  await p.evaluate(()=>sessionStorage.setItem('breakBig','2'));const t2=Date.now();await p.reload();
  await p.waitForFunction(()=>!!document.getElementById('bigWait'),null,{timeout:8000});const hintAt=Date.now()-t2;
  await p.waitForFunction(()=>/could not be opened/.test(document.body.innerText),null,{timeout:40000});const blockAt=Date.now()-t2;
  r=await p.evaluate(()=>({app:typeof S,hint:!!document.getElementById('bigWait')}));d=null;
  ok('B8 big storage never answers: "Opening her memory" shows, then the same waiting screen, and nothing is overwritten',r.app==='undefined'&&!r.hint&&hintAt<6000&&blockAt<25000,{hintAt,blockAt});
  await p.evaluate(()=>sessionStorage.removeItem('breakBig'));await p.reload();await up(p);r=await p.evaluate(()=>S.history.length);
  ok('B9 afterwards everything is still there',r===60202,r);
  await c.close();

  // ---- C. A phone whose small storage is already almost full when the update arrives
  serve=OLD;c=await ctx();let e3=[];p=await open(c,e3);await up(p);
  const full=await p.evaluate(()=>{S.charName='Test';const pad=' '+'x'.repeat(180);let i=0;const fits=()=>{try{localStorage.setItem('chat_v16',JSON.stringify(S));return true}catch(e){return false}};
    while(true){for(let k=0;k<2000;k++,i++)S.history.push({role:i%2?'assistant':'user',content:'text '+i+pad,t:1700000000000+i*1000});if(!fits()){S.history.length-=2000;i-=2000;break}}
    while(true){for(let k=0;k<20;k++,i++)S.history.push({role:'user',content:'text '+i+pad,t:1700000000000+i*1000});if(!fits()){S.history.length-=20;break}}
    fits();let spare=0;try{localStorage.setItem('probe','y'.repeat(4000));localStorage.removeItem('probe');spare=4000}catch(e){}return{msgs:S.history.length,chars:localStorage.getItem('chat_v16').length,spare}});
  await update(p);
  r=await p.evaluate(async()=>{const from=BOOT.from,msgs=S.history.length;S.history.push({role:'user',content:'first text after the move',t:Date.now()});_saveDirty=true;_saveNow();await BIG.idle();await new Promise(r=>setTimeout(r,200));return{from,msgs,home:localStorage.getItem('chat_home'),mirror:(localStorage.getItem('chat_v16')||'').length,healthy:BIG.me.healthy}});d=await p.evaluate(idbRead);
  ok('C1 almost-full small storage: she starts with every text, moves to the big storage, and the small one is freed',r.from==='small'&&r.msgs===full.msgs&&r.home==='big'&&r.mirror===0&&r.healthy===true&&d.now.msgs===full.msgs+1&&d.moved.msgs===full.msgs,{full,r,now:d.now.msgs,moved:d.moved.msgs});
  await p.reload();await up(p);r=await p.evaluate(()=>({from:BOOT.from,msgs:S.history.length,last:S.history.at(-1).content}));
  ok('C2 opened again, everything is there including the new text',r.from==='big'&&r.msgs===full.msgs+1&&r.last==='first text after the move',r);
  await c.close();

  // ---- D. Someone new, who never had a saved chat
  serve=NEW;c=await ctx();let e4=[];p=await open(c,e4);await up(p);
  r=await p.evaluate(async()=>{const from=BOOT.from;S.charName='New';S.history.push({role:'user',content:'hello',t:Date.now()});_saveDirty=true;_saveNow();await BIG.idle();return{from,home:localStorage.getItem('chat_home')}});
  await p.reload();await up(p);const r2=await p.evaluate(()=>({from:BOOT.from,name:S.charName,msgs:S.history.length}));d=await p.evaluate(idbRead);
  ok('D1 a new user starts empty, is saved in the big storage, and comes back from it',r.from==='new'&&r.home==='big'&&r2.from==='big'&&r2.name==='New'&&r2.msgs===1&&!d.moved,{r,r2});
  // a new day: the last copy of the day before is kept; and what Settings says about the room
  await p.evaluate(()=>new Promise(res=>{const q=indexedDB.open('herState',1);q.onsuccess=()=>{const tx=q.result.transaction('s','readwrite');tx.objectStore('s').put('Fri Dec 25 2026','day');tx.oncomplete=()=>{q.result.close();res()}}}));
  r=await p.evaluate(async()=>{BIG.me.day='Fri Dec 25 2026';S.history.push({role:'user',content:'the next day',t:Date.now()});_saveDirty=true;_saveNow();await BIG.idle();ckInfo();await new Promise(r=>setTimeout(r,400));return document.getElementById('ckInfo').textContent});d=await p.evaluate(idbRead);
  ok("D1b on a new day the last copy of the day before is kept beside today's, and Settings says where she is kept",d.prev&&d.prev.msgs===1&&d.now.msgs===2&&d.day!=='Fri Dec 25 2026'&&/is kept in this phone's big storage, which has room for about [\d.]+ (MB|GB) more\. /.test(r),{prev:d.prev&&d.prev.msgs,now:d.now.msgs,says:r.slice(0,120)});
  // erasing her memory on purpose
  await p.evaluate(()=>new Promise(res=>{const q=indexedDB.open('herState',1);q.onsuccess=()=>{const tx=q.result.transaction('s','readwrite');tx.objectStore('s').put({at:1,json:'{}'},'prev');tx.objectStore('s').put({at:1,json:'{}'},'moved');tx.oncomplete=()=>{q.result.close();res()}}}));
  p.on('dialog',x=>x.accept());await p.evaluate(async()=>{document.getElementById('clearMemory').onclick();await new Promise(r=>setTimeout(r,900));await BIG.idle()});d=await p.evaluate(idbRead);
  ok('D2 "Erase all memory" also removes the older copies, and the emptied state is what is saved',!d.prev&&!d.moved&&d.now.msgs===0,d);
  await c.close();await browser.close();srv.close();
  console.log(JSON.stringify({startSmallMs:bootSmall,startBigMs:bootBig,smallChars:smallLen}));
  console.log(bad?bad+' of '+n+' failed':'All '+n+' browser checks passed');process.exit(bad?1:0);
})().catch(e=>{console.log('CRASH',e);process.exit(1)});
