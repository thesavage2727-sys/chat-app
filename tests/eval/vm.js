// Loads a page of the app into a fresh, isolated VM with a pretend clock that moves when the app sleeps, seeded dice,
// and a network that only answers what the caller's model function answers. Nothing leaves this machine from inside the page.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
function load(file,opt={}){
  const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const store={},el=()=>new Proxy(function(){},{get(t,k){if(k===Symbol.toPrimitive)return()=>'';if(k===Symbol.iterator)return function*(){};if(k==='then')return undefined;if(['value','textContent','innerHTML','src'].includes(k))return t[k]||'';if(['length','offsetWidth','scrollHeight'].includes(k))return 0;if(['children','files'].includes(k))return [];return k in t&&k!=='name'?t[k]:el()},set(t,k,v){t[k]=v;return true},apply:()=>el(),construct:()=>el()});
  const seen=function(){return{observe(){},disconnect(){}}},calls=[];
  const st={model:opt.model||(async()=>{throw Error('offline')}),timers:[],store:opt.store||store};
  const w={console:{log(){},warn(){},error(){},info(){},debug(){}},document:new Proxy({getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:el,addEventListener(){},body:el(),head:el(),documentElement:el(),visibilityState:'visible',hidden:false},{get:(t,k)=>k in t?t[k]:typeof k==='symbol'?undefined:el()}),
    navigator:{onLine:true,serviceWorker:el()},localStorage:{getItem:k=>st.store[k]??null,setItem(k,v){st.store[k]=String(v)},removeItem(k){delete st.store[k]}},indexedDB:{open:()=>({})},location:{href:'https://x/',pathname:'/',search:'',replace(){}},history:{replaceState(){},pushState(){}},
    // A sleep of up to two minutes is granted at once and moves the pretend clock by that much. Longer timers (background jobs) never fire.
    setTimeout:(f,ms)=>{if(typeof f==='function'&&(ms||0)<=120000){const id=st.timers.push(1);setImmediate(()=>{try{w.NOW_+=(ms||0);f()}catch(e){}});return id}return 0},
    setInterval:()=>0,clearTimeout(){},clearInterval(){},addEventListener(){},requestAnimationFrame(){},alert(){},confirm:()=>true,matchMedia:()=>({matches:false,addEventListener(){}}),
    fetch:async(url,o)=>{const u=String(url);let body=null;try{body=JSON.parse(o&&o.body||'null')}catch(e){}
      if(!/openrouter\.ai\/api\/v1\/(chat\/completions|embeddings)/.test(u))throw Error('offline: '+u.slice(0,40));
      const kind=u.includes('embeddings')?'embed':body&&body.messages&&body.messages.length>2&&body.messages[0].role==='system'&&body.messages[1].role==='system'?'reply':'helper';
      // 314: the voice step. Unless a test or the harness sets st.voice, it is treated as a failed request, so her first wording goes out and older tests see what they saw.
      if(kind==='helper'&&body&&body.messages&&/WHAT YOU WANT TO GET ACROSS IN YOUR NEXT TEXT/.test(String(body.messages[0].content))){const rec={kind:'voice',body,at:w.NOW_};if(!st.voice)throw Error('voice step not answered in this test');calls.push(rec);const out=await st.voice(rec);return {ok:true,status:200,json:async()=>({choices:[{message:{content:String(out)}}],usage:rec.usage||{}}),text:async()=>''}}
      const rec={kind,body,at:w.NOW_};calls.push(rec);
      const out=await st.model(rec);                       // may throw: that is a failed request
      if(kind==='embed')return {ok:true,status:200,json:async()=>out,text:async()=>''};
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:String(out)}}],usage:rec.usage||{}}),text:async()=>''}},
    Image:function(){},FileReader:function(){},Audio:el,Option:function(){},JSZip:function(){},URL,URLSearchParams,AbortController,AbortSignal,Response,Blob,File:Blob,crypto,performance,TextEncoder,TextDecoder,atob,btoa,structuredClone,MutationObserver:seen,IntersectionObserver:seen};
  w.window=w.self=w.globalThis=w;vm.createContext(w);
  vm.runInContext(`(()=>{const R=Date;globalThis.RealDate=R;globalThis.NOW_=+new R('${opt.clock||'2026-12-16T19:30:00'}');Date=class extends R{constructor(...a){a.length?super(...a):super(NOW_)}static now(){return NOW_}};let seed=${opt.seed||20261230};globalThis.reseed=n=>{seed=n||${opt.seed||20261230}};Math.random=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296}})()`,w);
  for(const s of scripts)vm.runInContext(s,w);
  const run=c=>vm.runInContext(c,w);
  return {run,calls,st,sha:crypto.createHash('sha256').update(html).digest('hex'),version:run('APP_VERSION')};
}
module.exports={load};
