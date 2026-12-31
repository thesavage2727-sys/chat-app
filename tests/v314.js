// Version 314. An ordinary text is made in two steps: the app decides what she says (unchanged), then a small second request writes it in her voice.
const fs=require('fs'),path=require('path'),{load}=require('./eval/vm.js');
const PAGE=path.join(__dirname,'..','index.html'),html=fs.readFileSync(PAGE,'utf8'),prev=fs.readFileSync(path.join(__dirname,'..','previous.html'),'utf8');
let bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass){bad++;console.log('FAIL  '+name+(got===undefined?'':'  ->  '+JSON.stringify(got)))}};
const open=()=>{const p=load(PAGE,{clock:'2026-12-16T19:30:00'});p.run(`S.charName='Miranda';S.apiKey='not-a-key';S.msgCount=150;S.firstTalk=NOW_-60*864e5;S.close=62;S.facts={him:['drives a truck'],her:[],dates:[]};S.history=[{role:'assistant',content:'hey',t:NOW_-9000},{role:'user',content:'how was work',t:NOW_-5000}]`);return p};
// step 2 answered by a stand-in: sees the request, returns what the test says
const voice=async(p,draft,answer,opt={})=>{const seen=[];p.st.model=async r=>'{}';p.st.voice=async r=>{seen.push(r);if(opt.fail)throw Error('down');return typeof answer==='function'?answer(r):answer};const out=await p.run(`voice314(${JSON.stringify(draft)},'how was work')`);return {out,seen}};
(async()=>{
  const DRAFT='work was fine honestly, i got off at 6 and a guy paid with 400 pennies\nhow was your drive\n[LOC: home]\n[FEEL: calm | 3 | long shift | work]';
  let p=open(),r=await voice(p,DRAFT,'got off at 6\nsome guy paid in 400 pennies. PENNIES');
  ok('an ordinary reply goes through the voice step: the wording is hers from step 2, the hidden tags are step 1\u2019s, untouched and last',r.out==='got off at 6\nsome guy paid in 400 pennies. PENNIES\n[LOC: home]\n[FEEL: calm | 3 | long shift | work]',r.out);
  const body=r.seen[0]&&r.seen[0].body,sys=body?String(body.messages[0].content):'';
  ok('the voice step is one request, to the same model, with the same sampling as her reply',r.seen.length===1&&body.model===p.run('MODELS[S.model].id')&&body.temperature===1.05&&body.top_p===0.95&&body.frequency_penalty===0.4&&body.presence_penalty===0.3,[r.seen.length,body&&body.model]);
  ok('it is sent almost nothing: the short description, a few examples, her notes and the recent chat. Under 3,000 characters, and none of the big prompt',sys.length<3000&&/HOW YOU TWO ACTUALLY TEXT/.test(sys)&&/WHAT YOU WANT TO GET ACROSS/.test(sys)&&!/PHONE TAGS|YOUR HIDDEN SIDE|WHERE YOU TWO STAND|YOUR LIFE: you live alone|\[PHOTO/.test(sys)&&body.messages.length<=9,sys.length);
  ok('her notes are what step 1 said, without the tags',/- work was fine honestly, i got off at 6 and a guy paid with 400 pennies\n- how was your drive/.test(sys)&&!/\[LOC|\[FEEL/.test(sys));
  const ex=(sys.split('HOW YOU TWO ACTUALLY TEXT')[1]||'').split('WHAT YOU WANT')[0].split('\n\n').filter(x=>/(^|\n)you: /.test(x));
  ok('two to five examples are shown, at least one in the owner\u2019s own words',ex.length>=2&&ex.length<=5&&p.run('LAST_VOICE.examples.some(i=>VOICE_BANK[i]&&VOICE_BANK[i].o)'),ex.length);
  ok('the example that tells him to hurt himself is not in the bank, in any spelling',!/\bkys\b|kill yourself/i.test(p.run('JSON.stringify(VOICE_BANK)')));
  // what must not get through
  for(const [name,ans] of [['an invented number','got off at 9 lol'],['an invented tag','got off at 6\n[PHOTO: selfie]'],['nothing at all',''],['a wall of text','x '.repeat(300)],['a line lifted from an example','I have a better idea, no'],['something that is data, not a text','{"reply":"got off at 6"}']]){p=open();r=await voice(p,DRAFT,ans);ok('step 2 answering with '+name+' is thrown away and step 1\u2019s reply is sent as it was',r.out===DRAFT,r.out.slice(0,80))}
  p=open();r=await voice(p,DRAFT,'x',{fail:true});ok('the voice request failing sends step 1\u2019s reply as it was, with one attempt and no retry',r.out===DRAFT&&r.seen.length===1,[r.out.slice(0,40),r.seen.length]);
  p=open();r=await voice(p,'sure\n[PHOTO: mirror selfie, black top]\nlook at this fit','x');ok('a reply with a picture in it is not rewritten and no request is made: the picture and its text go out exactly as step 1 wrote them',r.out==='sure\n[PHOTO: mirror selfie, black top]\nlook at this fit'&&r.seen.length===0,[r.out,r.seen.length]);
  for(const fn of ['privateNow','isSpicyContext']){p=open();p.run(`${fn}=()=>true`);r=await voice(p,DRAFT,'rewritten');ok('in a private or spicy moment ('+fn+') the voice step is skipped: no request, same reply',r.out===DRAFT&&r.seen.length===0,[r.seen.length])}
  // the picker
  p=open();const pick=t=>JSON.parse(p.run(`JSON.stringify(vbPick(${JSON.stringify(t)}).map(b=>[b.c,b.id,b.x.filter(l=>l[0]==='s').map(l=>l[1]).join(' ')]))`));
  const sad=pick('today fucking sucked ngl'),hype=pick('I FINALLY DID IT!!'),a=pick('lol'),b=pick('lol'),c=pick('lol');
  ok('what is picked fits the text: support for a bad day, excitement for good news',sad.some(x=>x[0]==='support')&&hype.some(x=>x[0]==='excitement')&&!sad.some(x=>x[0]==='dark'),[sad.map(x=>x[0]),hype.map(x=>x[0])]);
  ok('no two picked examples say the same thing, and no kind takes more than two places',[sad,hype,a].every(s=>new Set(s.map(x=>x[2].toLowerCase().slice(0,24))).size===s.length&&Object.values(s.reduce((m,x)=>(m[x[0]]=(m[x[0]]||0)+1,m),{})).every(v=>v<=2)));
  ok('the same examples are not shown text after text: three texts in a row share at most a few',new Set([...a,...b,...c].map(x=>x[1])).size>=8,new Set([...a,...b,...c].map(x=>x[1])).size);
  p=open();p.run(`S.train={good:[{him:'ok',her:'ok that actually made me laugh'}],fix:[]}`);ok('a text he rated as sounding right in the app can be picked, and nothing new is saved for it',p.run(`(()=>{const before=JSON.stringify(S.train);let hit=false;for(let i=0;i<6;i++)hit=hit||vbPick('ok').some(b=>b.r);return hit&&JSON.stringify(S.train)===before&&!('voiceBank' in S)})()`));
  // wiring and protected parts
  ok('the voice step sits inside the one reply attempt, so a reply dropped because he wrote again drops both steps',/origin,attempt\)\.then\(v=>voice314\(v,last\)\)\.then\(value=>\(\{value\}\),error=>\(\{error\}\)\)/.test(html)&&/var packet=await replyP;if\(pendingReply\)\{traceEvent\('Draft superseded by new message'\)/.test(html));
  const fnSrc=(h,f)=>{const i=h.indexOf('\nfunction '+f+'(');const j=h.indexOf('\nasync function '+f+'(');const k=i<0?j:i;return k<0?null:h.slice(k,h.indexOf('\nfunction ',k+10))};
  ok('step 1 is untouched: what she is told is built exactly as in the version this is based on, and delivery, pictures and the server sync are the 311 ones',['deliver','resolveMedia','syncData','hiddenSideNote'].every(f=>fnSrc(prev,f)!==null&&fnSrc(prev,f)===fnSrc(html,f))&&!/voice313|slim313/.test(html));
  ok('the version is 314 and the page to go back to is the live 311 page',/const APP_VERSION='314'/.test(html)&&/const APP_VERSION='311'/.test(prev));
  console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})();
