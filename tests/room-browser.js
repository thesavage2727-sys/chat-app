// Run when ANYTHING in scarlet.html (the test room) changes:  node tests/room-browser.js   (needs Chrome and Playwright; about a minute. ALL=1 plays every move, about three.)
// Real Chrome, phone-sized, with software 3D, opens the real scarlet.html. Nothing leaves this machine. No keys, no cost.
//
// Why this exists: on Dec 29 a whole evening of changes to the room was pushed after only a "does the script parse" check. It parsed. It was also broken:
// her body slid apart within ten seconds, clothes went back on the moment a move ended, and poses let go as soon as they were reached. None of that
// can be seen by reading the file or parsing it. It took one run in a real browser to see all three. So: the room is run before it is pushed.
//
// The page loads its 3D engine (three.js 0.160.0) from a CDN. This test uses a local copy if it finds one, and the real CDN otherwise.
// If this machine cannot reach the CDN, get a copy once:  npm i --prefix /tmp/room-three three@0.160.0
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
let chromium;try{({chromium}=require('playwright'))}catch(e){try{({chromium}=require('/opt/npm-tools/node_modules/playwright'))}catch(x){console.log('Skipped: Playwright is not installed here.');process.exit(0)}}
const CHROME=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));if(!CHROME){console.log('Skipped: no Chrome here.');process.exit(0)}
const THREE=[process.env.THREE_MODULE,path.join(root,'node_modules/three/build/three.module.js'),'/tmp/room-three/node_modules/three/build/three.module.js','/home/claude/dbg/node_modules/three/build/three.module.js'].find(p=>p&&fs.existsSync(p));
const ROOM=process.env.ROOM||path.join(root,'scarlet.html'),EVERY=process.env.ALL?1:4;
let bad=0,n=0;const ok=(name,pass,got)=>{n++;if(!pass)bad++;console.log((pass?'ok    ':'FAIL  ')+name+(got===undefined||pass?'':'  ->  '+JSON.stringify(got)))};
(async()=>{
  const browser=await chromium.launch({executablePath:CHROME,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
  const page=await(await browser.newContext({viewport:{width:430,height:860}})).newPage(),errs=[];
  page.on('pageerror',e=>errs.push(String(e.message).slice(0,160)));
  await page.route('**/*',route=>{const u=new URL(route.request().url());
    if(u.hostname==='room.test')return route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(ROOM)});
    if(u.hostname==='cdn.jsdelivr.net'&&/three@0\.160\.0\/build\/three\.module\.js/.test(u.pathname))return THREE?route.fulfill({contentType:'application/javascript',body:fs.readFileSync(THREE)}):route.continue();
    return route.abort()});
  await page.goto('http://room.test/');
  await page.waitForFunction(()=>window.__room&&!/^Loading/.test(document.getElementById('status').textContent),null,{timeout:60000}).catch(()=>{});
  const status=await page.evaluate(()=>document.getElementById('status').textContent);
  const started=!/^(Loading|Error|Could not|Still)/.test(status);
  ok('the room starts: the status line leaves "Loading" and shows what she is doing',started,status);
  if(!started){ok('(the rest needs a room that starts'+(THREE?'':'; three.js could not be loaded, see the top of this file')+')',false,errs);console.log(bad+' of '+n+' failed');await browser.close();process.exit(1)}
  ok('it starts without a single error',errs.length===0,errs);
  ok('the Adult switch is the first button in the row, and the build number is on the page',await page.evaluate(()=>/Adult/.test(document.querySelector('#chips button').textContent)&&/build \d+/.test(document.getElementById('sample').textContent)),await page.evaluate(()=>[document.querySelector('#chips button').textContent,document.getElementById('sample').textContent]));

  // From here time is stepped by hand, a thirtieth of a second at a time, so the result does not depend on how fast this machine draws.
  const r=await page.evaluate(async EVERY=>{const R=window.__room,S=R.S,J=R.J,names=Object.keys(R.MOVES),threw=[];let nan=[],apart=0;
    const sim=async s=>{for(let k=0;k<s*30;k++){R.update(1/30);await Promise.resolve()}},play=n=>{R.start(()=>R.playPlan({title:'',say:'',moves:{},steps:[{do:n,for:1}]}));return Promise.resolve()};
    const shirt=()=>Object.values(R.clothes).find(c=>c.state==='worn'),wears=()=>({top:Math.round(R.cur.top),bottom:Math.round(R.cur.bottom),shirtDrawn:!!(shirt()&&shirt().mesh.visible)});
    R.start(null);await sim(.5);const pel=J.pel.position.clone(),chestY=J.chest.position.y,hip=J.hipR.position.clone(),far=()=>Math.max(J.pel.position.distanceTo(pel),Math.abs(J.chest.position.y-chestY),J.hipR.position.distanceTo(hip));
    await sim(20);const idle=far();
    for(let i=0;i<names.length;i+=EVERY){try{await play(names[i]);await sim(1.2);if(Object.values(R.cur).some(v=>typeof v==='number'&&!Number.isFinite(v)))nan.push(names[i]);apart=Math.max(apart,far())}catch(e){threw.push(names[i]+': '+String(e.message).slice(0,70))}}
    await play('dress');await sim(5);await play('strip_all');await sim(7);const off=wears();await play('dress');await sim(6);const on=wears();
    document.getElementById('text').value='hands on hips';document.getElementById('send').requestSubmit();await Promise.resolve();await sim(4);const held=!!S.move;
    return {moves:names.length,tested:Math.ceil(names.length/EVERY),threw,nan,idle:+idle.toFixed(4),apart:+apart.toFixed(4),off,on,held}},EVERY);
  ok('standing around for 20 seconds, her hips, chest and legs stay where they belong (under 2 cm of give)',r.idle<.02,r.idle);
  ok(r.tested+' of '+r.moves+' moves play without an error or a broken number',r.threw.length===0&&r.nan.length===0,[r.threw.slice(0,5),r.nan.slice(0,5)]);
  ok('after all of those moves her body is still in one piece (under 2 cm of give)',r.apart<.02,r.apart);
  ok('"strip all" really takes everything off, the cloth shirt included, and it is still off seconds after the move has ended',r.off.top===0&&r.off.bottom===0&&!r.off.shirtDrawn,r.off);
  ok('"dress" puts it all back on',r.on.top===2&&r.on.bottom===2&&r.on.shirtDrawn,r.on);
  ok('a typed pose ("hands on hips") is still being held four seconds later',r.held,r.held);
  ok('none of that raised an error on the page',errs.length===0,errs.slice(0,5));
  await browser.close();
  console.log(bad?bad+' of '+n+' failed':'All '+n+' checks passed');process.exit(bad?1:0);
})().catch(e=>{console.log('CRASH',String(e&&e.stack||e).slice(0,600));process.exit(1)});
