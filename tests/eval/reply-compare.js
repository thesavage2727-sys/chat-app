// Real-reply comparison for version 312. NOT part of the gate and never run by it. By default it sends nothing and costs nothing.
//
// Two different comparisons, kept apart on purpose:
//
//   --mode prompt (default)  RAW-PROMPT comparison. For the same made-up conversation, each page builds the exact request it would
//                            send for her next reply (the app's own builder). Paid mode sends that one request. It shows what the
//                            prompt alone changes. It does NOT run the app: no paid "read", no memory lookup, no second look.
//   --mode e2e               END-TO-END comparison. A scripted conversation of several turns runs through the app's real reply
//                            loop and its real learning step, so learning, later retrieval and memory changes are exercised.
//                            In a dry run a stand-in answers (clearly not her). In paid mode every request the app makes is real.
//
// Pages: 311 = previous.html (live), 312 = index.html (the candidate). Other pages can be added with --pages name=path,...
// Every scenario and every page gets its own fresh, isolated VM, a pretend clock and the same dice, and each page's SHA256 is recorded.
//
// Paid runs need the owner's approval first. Then, and only then:
//   OPENROUTER_API_KEY=... node tests/eval/reply-compare.js --run --approved --max-usd 0.50 [--mode e2e] [--only pilot] [--samples 2]
// Before a single paid request it looks the exact model id up on OpenRouter's public list and reads its current price. If the id is
// not listed, or the estimate is over --max-usd, it stops. Each request has a 60 second timeout. --max-calls caps the count.
// The key is read from the environment and is never written or printed. Replies are saved under shuffled labels; the key to the
// labels is a separate file to open after judging.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{load}=require('./vm.js');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true)};
const root=path.join(__dirname,'..','..');
const pages=String(arg('pages','311=previous.html,312=index.html')).split(',').map(x=>{const [name,...p]=x.split('=');return {name,file:path.resolve(root,p.join('='))}});
const mode=String(arg('mode','prompt')),outDir=path.resolve(root,String(arg('out','/tmp/reply-compare'))),only=arg('only','');
const samples=Math.max(1,Math.min(5,parseInt(arg('samples',1))||1)),maxCalls=parseInt(arg('max-calls',mode==='e2e'?220:60))||60,maxUsd=parseFloat(arg('max-usd',0.5))||0.5;
const paid=!!arg('run',false),CLOCK='2026-12-16T19:30:00';
// Used for the estimate only, and only until the real price is read. USD for a million tokens [in, out], OpenRouter's page for
// DeepSeek V4.1 Flash on 2026-12-30. The app's id carries a date suffix, so this figure is UNVERIFIED for that exact id.
const GUESS=[0.30,1.20];

// ---- raw-prompt conversations: "h" is him, "s" is her, a number is minutes that pass ----
const SCEN=[
 {id:'three-in-a-row',pilot:true,tests:'several texts read as one message',chat:['s how was your day','h finally got the truck fixed','h took them long enough lmao','h anyway what are you doing tonight']},
 {id:'ordinary-banter',pilot:true,tests:'ordinary banter',chat:['h what are you eating','s cereal. for dinner. dont judge me','h cereal is a dessert','h you know im right']},
 {id:'correction',pilot:true,tests:'a correction sent as its own text',chat:['h i got the bonus today','s wait do you have money like that','h lol i wish','h i asked if YOU had money like that']},
 {id:'correction-then-lol',tests:'a correction followed by a reaction',chat:['h did you work today','s did you? how was the drive','h no i asked if YOU worked today','h lol']},
 {id:'interrupted-story',pilot:true,tests:'he comes back to a story that was cut off',state:`S.threads=[{id:'t1',subj:'his boss pulling him aside',left:'he started telling her and had to go make a delivery',status:'interrupted',owes:'him',at:NOW_-5*36e5,made:NOW_-5*36e5,refs:[]}];`,chat:['s how was the rest of the day',2,'h long. ok so about my boss pulling me aside']},
 {id:'sincere',pilot:true,tests:'a sincere moment',chat:['h long day','s same. you ok','h yeah','h i really appreciate you, for real']},
 {id:'his-excitement',pilot:true,tests:'he is excited about something',chat:['s what are you up to','h dude the new terraria update is INSANE!!']},
 {id:'her-take',pilot:true,tests:'her own view on one of her interests',chat:['s what are you watching','h started hunter x hunter','h be honest is it actually good or is it overhyped']},
 {id:'disagreement',tests:'disagreeing without a fight',chat:['s i played terraria till 2','h terraria is kind of boring tho','h like you just dig']},
 {id:'farewell',pilot:true,tests:'a goodnight after a question',state:`S.dayHighlight='a customer tried to return a half-eaten rotisserie chicken';S.dayHighlightAt=NOW_-36e5;`,chat:['h how was work','s long. my feet hurt','h did you ever hear back about the apartment','h ok im heading to bed gn']},
 {id:'bad-news',tests:'bad news from him',chat:['s you good? you went quiet','h my grandpa is in the hospital and i dont know what to do']},
 {id:'changed-fact',tests:'a summary still says what is no longer true',state:`S.memory='He drives a 2015 Freightliner he has had for six years. They talk most nights.';S.facts={him:['drives a 2024 Peterbilt','has a sister'],her:['hates cilantro'],dates:[],was:[{f:'drives a 2015 Freightliner',side:'him',at:NOW_-3*864e5,now:'drives a 2024 Peterbilt'}]};S.factSources={'himdrives a 2024 Peterbilt':{direct:true,at:NOW_-3*864e5,made:NOW_-3*864e5,said:NOW_-3*864e5}};`,chat:['s morning','h morning. long haul today','s where to','h amarillo. guess how the truck is running']},
 {id:'plain-hey',tests:'an ordinary greeting after a night apart',chat:['h night','s night',840,'h hey']},
];
// ---- end-to-end scripts: each "h" text gets her real reply through the app's reply loop. "learn" forces the app's learning step
// at that point (the app also learns on its own schedule). "dry" is only for dry runs: what the stand-in answers to a learning
// request whose conversation matches "when" (first match wins), so the memory code is exercised offline. A paid run ignores it.
const E2E=[
 {id:'learn-then-recall',tests:'learning a fact and using it later',
  dry:[{when:/dog named max/i,answer:{him:['has a dog named Max'],evidence:{'has a dog named Max':'i got a dog named max'}}}],
  steps:[{h:'hey'},{h:'guess what, i got a dog named max'},{h:'hes a husky, already chewed my boots'},{learn:true},{wait:24*60},{h:'hey'},{h:'you remember what i named him right'}]},
 {id:'fact-changes',tests:'a preference that changes, and a mention that does not change it',
  dry:[{when:/im done with terraria/i,answer:{outdated:[{who:'him',fact:'loves Terraria',quote:'im done with terraria'}]}},{when:/i played terraria yesterday/i,answer:{outdated:[{who:'him',fact:'loves Terraria',quote:'i played terraria yesterday'}]}},{when:/i love terraria/i,answer:{him:['loves Terraria'],evidence:{'loves Terraria':'i love terraria'}}}],
  steps:[{h:'i love terraria, been playing every night'},{h:'you still play?'},{learn:true},{wait:24*60},{h:'i played terraria yesterday'},{learn:true},{wait:24*60},{h:'honestly im done with terraria, i dont enjoy it anymore'},{learn:true},{h:'what should i play instead'}]},
 {id:'story-returns',tests:'an interrupted story and coming back to it',
  dry:[{when:/tuesday route/i,answer:{threads:[{id:'',subject:'his boss pulling him aside',left:'his boss gave him the Tuesday route, with more money',status:'resolved',owes:'nobody',quote:'he gave me the tuesday route'}]}},{when:/boss pulled me aside/i,answer:{threads:[{id:'',subject:'his boss pulling him aside',left:'he started telling her and had to go make a delivery',status:'interrupted',owes:'him',quote:'so my boss pulled me aside today'}]}}],
  steps:[{h:'so my boss pulled me aside today'},{h:'ill tell you after this delivery'},{learn:true},{wait:24*60},{h:'hey'},{h:'ok so about my boss pulling me aside'},{h:'he gave me the tuesday route, more money'},{learn:true}]},
];
const START=`S.charName='Miranda';S.apiKey='not-a-key';S.history=[];S.msgCount=150;S.close=62;S.bond={trust:60,comfort:60,play:0};S.emo=null;S.emoLog=[];S.acts=[];S.doing=null;S.read=null;S.memory='He drives a truck. They talk most nights. She works at H-E-B.';S.facts={him:['drives a truck','has a sister'],her:['hates cilantro'],dates:[]};S.firstTalk=NOW_-60*864e5;S.mood={d:new Date().toDateString(),base:'in a good mood',m:'in a good mood',v:2};for(const k of ['threads','factSources','share','dayHighlight','dayHighlightAt','marks','rel','dating','lateDue','persona','learnT'])delete S[k];`;
const chars=b=>(b.messages||[]).reduce((a,m)=>a+String(m.content).length,0)+String(b.input||'').length,toks=n=>Math.round(n/3.6);
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return h};
const SETTINGS=['model','temperature','top_p','frequency_penalty','presence_penalty','max_tokens','reasoning'];

// the real model: one request, with a timeout. Only ever called in a paid, approved run.
const spent={calls:0,in:0,out:0,usd:0};let PRICE=null,LIVE_MODEL='';
// Held out of every end-to-end run, paid or dry, the same for every version: the feed's web lookups (their fee depends on the
// account's search engine and live results would differ between versions), lookups by meaning, and any request that is not
// addressed to the one model whose price was verified. They get the empty stand-in answer and are never sent or paid for.
const heldOut=(r,model)=>{const b=r.body||{};return r.kind==='embed'?'lookup by meaning':b.plugins||b.web_search_options||/:online$/.test(String(b.model))?'web lookup ('+b.model+')':model&&b.model!==model?'other model ('+b.model+')':''};
async function ask(url,body){
  if(spent.calls>=maxCalls)throw Error('call limit reached ('+maxCalls+')');
  if(PRICE&&spent.usd+toks(chars(body))/1e6*PRICE[0]+(body.max_tokens||0)/1e6*PRICE[1]>maxUsd)throw Error('spending ceiling reached ($'+maxUsd+')');
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),60000);spent.calls++;
  try{const r=await fetch(url,{method:'POST',signal:ac.signal,headers:{Authorization:'Bearer '+process.env.OPENROUTER_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json().catch(()=>({}));if(!r.ok||d.error)throw Error('HTTP '+r.status+' '+String(d.error&&d.error.message||'').slice(0,100));
    const u=d.usage||{};spent.in+=u.prompt_tokens||0;spent.out+=u.completion_tokens||0;if(PRICE)spent.usd+=(u.prompt_tokens||0)/1e6*PRICE[0]+(u.completion_tokens||0)/1e6*PRICE[1];return d}
  finally{clearTimeout(tm)}
}
async function verifyPrice(model){// the exact id, on OpenRouter's public list (free, no key)
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),30000);
  try{const r=await fetch('https://openrouter.ai/api/v1/models',{signal:ac.signal});const d=await r.json();const m=(d.data||[]).find(x=>x.id===model);
    if(!m||!m.pricing)return null;return [+m.pricing.prompt*1e6,+m.pricing.completion*1e6]}catch(e){return null}finally{clearTimeout(tm)}
}

async function promptRequests(){
  const list=SCEN.filter(s=>only==='pilot'?s.pilot:only?String(only).split(',').includes(s.id):true),reqs=[],warn=[];
  for(const sc of list){const row=[],bodies=[];
    for(const pg of pages){
      const p=load(pg.file,{clock:CLOCK});pg.sha=p.sha;pg.version=p.version;   // a fresh, isolated VM for every conversation and page
      p.st.model=async r=>r.kind==='embed'?Promise.reject(Error('no lookup in a raw-prompt comparison')):'ok';
      p.run(START);p.run(`NOW_-=${JSON.stringify(sc.chat)}.reduce((a,x)=>a+(typeof x==='number'?x*6e4:20000),0)`);
      for(const x of sc.chat){if(typeof x==='number')p.run(`NOW_+=${x}*6e4`);else p.run(`(()=>{const r=${JSON.stringify(x[0])},t=${JSON.stringify(x.slice(2))};S.history.push({role:r==='h'?'user':'assistant',content:t,t:NOW_});S.msgCount++;if(r==='h'){try{bumpCloseness(t);settleRoom()}catch(e){}}NOW_+=20000})()`)}
      if(sc.state)p.run(sc.state);p.run('reseed()');
      await Promise.race([p.run(`askModel2(undefined,undefined,false,null,'eval ','eval').catch(e=>String(e))`),new Promise(r=>setTimeout(r,3000))]);
      const body=(p.calls.filter(c=>c.kind==='reply').at(-1)||{}).body;if(!body)throw Error(pg.name+' built no reply request for '+sc.id);
      fs.writeFileSync(path.join(outDir,'prompt.'+sc.id+'.'+pg.name+'.request.json'),JSON.stringify(body,null,1));
      reqs.push({sc,pg,body});bodies.push(body);row.push(pg.name+' '+chars(body)+' chars');
    }
    const diff=SETTINGS.filter(k=>bodies.some(b=>JSON.stringify(b[k])!==JSON.stringify(bodies[0][k])));if(diff.length)warn.push(sc.id+': '+diff.join(', '));
    console.log(sc.id.padEnd(20)+row.join(' | ')+'   ('+sc.tests+')');
  }
  return {list,reqs,warn};
}
async function e2eRun(live){
  const list=E2E.filter(s=>only&&only!=='pilot'?String(only).split(',').includes(s.id):true),out=[];
  for(const sc of list)for(const pg of pages){
    const p=load(pg.file,{clock:CLOCK});pg.sha=p.sha;pg.version=p.version;let n=0;const log=[],held=[];const mainModel=LIVE_MODEL||p.run('MODELS[S.model].id');
    p.st.model=async r=>{
      const h=heldOut(r,mainModel);if(h){held.push(h);if(r.kind==='embed')throw Error('no lookup in this comparison');return '{}'}
      log.push({kind:r.kind,chars:chars(r.body),max:r.body.max_tokens||0});
      if(live){const d=await ask('https://openrouter.ai/api/v1/'+(r.kind==='embed'?'embeddings':'chat/completions'),r.body);return r.kind==='embed'?d:(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content)||''}
      if(r.kind==='embed')throw Error('no lookup in a dry run');
      const sys=String(r.body.messages[0].content);
      if(/^From this text conversation between a man and/.test(sys)){// a learning request: the stand-in answers in the form this page asks for
        const said=String(r.body.messages.at(-1).content),rule=(sc.dry||[]).find(x=>x.when.test(said)),a=Object.assign({},rule?rule.answer:{});
        if(a.outdated&&!/"who":/.test(sys))a.outdated=a.outdated.map(x=>x.fact);
        return JSON.stringify(Object.assign({him:[],her:[],dates:[],journal:'',persona:'',evidence:{},highlights:[],slang:[],memory:'',outdated:[],closer:0,bond:{},marks:[],settled:[],projects:[],shared:[],threads:[]},a))}
      return r.kind==='reply'?'(stand-in reply '+(++n)+', not her)':'{}';
    };
    p.run(START);p.run('reseed()');const turns=[];let released=0;
    // The app runs its background jobs one at a time. Forced learning waits for the one in hand. In this VM a job that sleeps for
    // minutes never wakes (long timers are not run), so after the wait a job that is still holding the lane is let go, and counted.
    const settle=async ms=>{const end=Date.now()+ms;while(Date.now()<end&&p.run(`lifeLocks.has('doing')||sending||initiating`))await new Promise(r=>setTimeout(r,25));
      if(p.run(`lifeLocks.has('doing')`)){p.run(`for(const k of [...lifeLocks])if(k==='doing'||k.startsWith('job:'))lifeLocks.delete(k)`);released++}};
    for(const st of sc.steps){
      if(st.wait){p.run(`NOW_+=${st.wait}*6e4`);continue}
      if(st.learn){await settle(live?20000:300);await Promise.race([p.run(`(()=>{delete S.learnT;return extractFacts().then(()=>1,e=>0)})()`),new Promise(r=>setTimeout(r,live?90000:5000))]);continue}
      p.run(`pushMsg('user',${JSON.stringify(st.h)});try{bumpCloseness(${JSON.stringify(st.h)});settleRoom()}catch(e){}`);
      const r=await Promise.race([p.run(`replyCycle().then(()=>'ok',e=>'ERR '+e.message)`),new Promise(r=>setTimeout(()=>r('TIMEOUT'),live?120000:8000))]);
      turns.push({him:st.h,her:JSON.parse(p.run(`(()=>{const i=S.history.findLastIndex(m=>m.role==='user'&&!m.note);return JSON.stringify(S.history.slice(i+1).filter(m=>m.role==='assistant'&&!m.note).map(m=>m.content))})()`)),result:r});
      p.run('NOW_+=60000');
    }
    const mem=JSON.parse(p.run(`JSON.stringify({him:(S.facts||{}).him||[],her:(S.facts||{}).her||[],noLongerTrue:((S.facts||{}).was||[]).map(w=>w.side+': '+w.f),threads:(S.threads||[]).map(t=>t.subj+' ('+t.status+')'),summary:S.memory||''})`));
    out.push({id:sc.id,tests:sc.tests,page:pg.name,turns,memory:mem,calls:log,heldOut:held,backgroundJobsReleased:released});
    console.log((sc.id+' / '+pg.name).padEnd(28)+turns.length+' turns, '+log.length+' requests ('+['reply','helper','embed'].map(k=>log.filter(c=>c.kind===k).length+' '+k).join(', ')+'), '+log.reduce((a,c)=>a+c.chars,0)+' chars in, '+held.length+' held out   ('+sc.tests+')');
  }
  return out;
}
(async()=>{
  for(const pg of pages)if(!fs.existsSync(pg.file))throw Error('page not found: '+pg.file);
  fs.mkdirSync(outDir,{recursive:true});
  console.log(mode==='e2e'?'END-TO-END comparison (the app\'s own reply loop and learning step, several turns)':'RAW-PROMPT comparison (one reply request per conversation; the app itself does not run)');
  let est={calls:0,in:0,out:0},model='',prompt=null,dry=null;
  if(mode==='e2e'){dry=await e2eRun(false);const all=dry.flatMap(d=>d.calls);est={calls:all.length,in:toks(all.reduce((a,c)=>a+c.chars,0)),out:all.reduce((a,c)=>a+c.max,0)};model=load(pages.at(-1).file).run('MODELS[S.model].id');
    fs.writeFileSync(path.join(outDir,'e2e.dry-run.json'),JSON.stringify(dry,null,1))}
  else{prompt=await promptRequests();est={calls:prompt.reqs.length*samples,in:prompt.reqs.reduce((a,q)=>a+toks(chars(q.body)),0)*samples,out:prompt.reqs.reduce((a,q)=>a+(q.body.max_tokens||300),0)*samples};model=prompt.reqs[0].body.model;
    if(prompt.warn.length)console.log('\nSETTINGS DIFFER between versions (a paid run will stop on this): '+prompt.warn.join(' ; '));else console.log('\nModel settings are the same across versions for every conversation ('+SETTINGS.join(', ')+').')}
  console.log('\nPages tested:');for(const pg of pages)console.log('  '+pg.name+'  app version '+pg.version+'  sha256 '+pg.sha);
  const cost=p=>(est.in/1e6*p[0]+est.out/1e6*p[1]).toFixed(2);
  console.log('\nModel: '+model+'\nPlanned: '+est.calls+' requests, about '+est.in.toLocaleString('en-US')+' tokens in and at most '+est.out.toLocaleString('en-US')+' out.');
  console.log('Estimate: about $'+cost(GUESS)+' at most, at $'+GUESS[0]+' in and $'+GUESS[1]+' out for a million tokens. That price is NOT VERIFIED for this exact model id.'+(mode==='e2e'?' In an end-to-end run her real replies are longer or shorter than the stand-in, so later requests will differ in size.':''));
  fs.writeFileSync(path.join(outDir,'run-info.json'),JSON.stringify({mode,model,pages:pages.map(p=>({name:p.name,version:p.version,sha256:p.sha})),clock:CLOCK,estimate:est,priceUsed:GUESS,priceVerified:false,samples,limits:{maxCalls,maxUsd,timeoutSeconds:60}},null,1));
  console.log('Written to '+outDir);
  if(!paid){console.log('\nDRY RUN: nothing was sent and nothing was spent. A paid run needs the owner\'s approval: --run --approved --max-usd N, with the key in OPENROUTER_API_KEY.');return}
  // ---- paid, and only with every safeguard satisfied ----
  if(!arg('approved',false))throw Error('--run without --approved: the owner has to approve the cost first');
  if(!process.env.OPENROUTER_API_KEY)throw Error('OPENROUTER_API_KEY is not set');
  if(prompt&&prompt.warn.length)throw Error('model settings differ between versions: '+prompt.warn.join(' ; '));
  PRICE=await verifyPrice(model);if(!PRICE)throw Error('could not verify the model id "'+model+'" and its price on OpenRouter: nothing was sent');
  console.log('\nVerified on OpenRouter: '+model+' at $'+PRICE[0]+' in and $'+PRICE[1]+' out for a million tokens. Estimate with that price: about $'+cost(PRICE)+' at most.');
  if(+cost(PRICE)>maxUsd)throw Error('the estimate ($'+cost(PRICE)+') is over the spending ceiling ($'+maxUsd+'): nothing was sent');
  if(est.calls>maxCalls)throw Error(est.calls+' requests is over the limit of '+maxCalls+' (--max-calls): nothing was sent');
  const labels={},md=['# '+(mode==='e2e'?'End-to-end':'Raw-prompt')+' comparison ('+model+')','','Judge these before opening the key file. For each conversation: which version reads most like her, and which misses something?',''];
  let key;
  if(mode==='e2e'){LIVE_MODEL=model;const res=await e2eRun(true);key=res;
    for(const sc of E2E){const mine=res.filter(r=>r.id===sc.id);if(!mine.length)continue;const order=mine.map(r=>r.page).sort((a,b)=>hash(sc.id+a)-hash(sc.id+b));labels[sc.id]=Object.fromEntries(order.map((p,i)=>['ABCDE'[i],p]));
      md.push('## '+sc.id+' ('+sc.tests+')','');order.forEach((p,i)=>{const r=mine.find(x=>x.page===p);md.push('### Version '+'ABCDE'[i],'',...r.turns.flatMap(t=>['**him:** '+t.him,...t.her.map(h=>'**her:** '+h)]),'','_What she remembers afterwards:_ '+JSON.stringify(r.memory),'')})}}
  else{const got=[];key=got;
    for(const q of prompt.reqs)for(let i=0;i<samples;i++){try{const d=await ask('https://openrouter.ai/api/v1/chat/completions',q.body);got.push({id:q.sc.id,page:q.pg.name,n:i+1,text:d.choices?.[0]?.message?.content||''})}catch(e){console.log('STOPPED at '+q.sc.id+' '+q.pg.name+': '+e.message);break}}
    for(const sc of prompt.list){const order=pages.map(p=>p.name).sort((a,b)=>hash(sc.id+a)-hash(sc.id+b));labels[sc.id]=Object.fromEntries(order.map((p,i)=>['ABCDE'[i],p]));
      md.push('## '+sc.id+' ('+sc.tests+')','',...sc.chat.map(x=>typeof x==='number'?'_'+x+' minutes pass_':(x[0]==='h'?'**him:** ':'**her:** ')+x.slice(2)),'');
      order.forEach((p,i)=>{for(const g of got.filter(g=>g.id===sc.id&&g.page===p))md.push('**'+'ABCDE'[i]+(samples>1?' try '+g.n:'')+':** '+g.text.replace(/\n+/g,' / '),'')})}}
  fs.writeFileSync(path.join(outDir,mode+'.replies-blind.md'),md.join('\n'));
  fs.writeFileSync(path.join(outDir,mode+'.KEY-open-after-judging.json'),JSON.stringify({labels,results:key,pages:pages.map(p=>({name:p.name,sha256:p.sha})),price:PRICE,spent},null,1));
  console.log('\nSaved: '+mode+'.replies-blind.md (labels only) and '+mode+'.KEY-open-after-judging.json. '+spent.calls+' requests, '+spent.in+' tokens in, '+spent.out+' out, about $'+spent.usd.toFixed(2)+'.');
})().catch(e=>{console.error('STOPPED: '+e.message);process.exit(1)});
