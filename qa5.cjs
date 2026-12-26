const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');let p=await newPage(1366,768);await snap(p,'title');await click(p,'고려 왕조 시작');await click(p,'왕실 통합');await snap(p,'court');
const all=await p.evaluate(()=>navGroups.flatMap(g=>g[1]).filter(available155));console.log(all.length);
for(let [w,h] of [[1366,768],[320,720]]){
 await p.setViewportSize({width:w,height:h});const issues=await p.evaluate(tabs=>{
 const failed=[];for(const t of tabs){
  try{go155(t);const content=document.querySelector('#panel155');const over=document.documentElement.scrollWidth>innerWidth;const dead=[...content.querySelectorAll('button[onclick]')].some(b=>!b.onclick);if(over||dead||content.innerText.length<12||tab!==t)failed.push([t,over,dead,tab])}catch(e){failed.push([t,e.message])}
 }return failed},all);console.log(w,JSON.stringify(issues));
 if(issues.length)process.exitCode=1
}
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>go155('지도'));await click(p,'서경');await click(p,'영토 관리');assert.equal(await p.evaluate(()=>tab),'천하쟁패');await snap(p,'manage');
let actual=await p.evaluate(()=>[...document.querySelectorAll('#panel155>.scene')].some(el=>el.innerText.startsWith('서경')&&el.getBoundingClientRect().top>0&&el.getBoundingClientRect().bottom<innerHeight));
assert.ok(actual);if(!process.exitCode)console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
