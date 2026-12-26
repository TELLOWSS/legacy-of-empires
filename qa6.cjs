const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});p.setDefaultTimeout(15000);await p.goto(url);
const tap=async(name)=>p.getByRole('button',{name,exact:true}).first().tap();await p.locator('.nationPick200 button').nth(3).tap();await p.locator('.difficulty200 button').nth(0).tap();await tap('남송 왕조 시작');await tap('지도');await tap('임안');await p.setViewportSize({width:844,height:390});assert.ok((await p.locator('.inspect').innerText()).includes('임안'));await p.setViewportSize({width:390,height:844});await tap('내정');console.log('touch navigation and rotate passed');
let prices=['교역 · 식량 500','농업 개발 · 금 300'];for(let i=0;i<40;i++){
 for(let cmd of [0,1,0])await tap(prices[cmd]);await tap('다음 계절');
 let state=await p.evaluate(()=>[s.t,s.g,s.f,s.stability,s.age149.streak[1],s.age149.awards.includes(1)]);
 if(i%5===0||state[5])console.log(state);if(state[5])break;
}
assert.ok(await p.evaluate(()=>s.age149.awards.includes(1)));await tap('제국 운영');await snap(p,'earned');console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
