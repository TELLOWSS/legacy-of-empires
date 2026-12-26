const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');const p=await newPage(1366,768);p.setDefaultTimeout(4200);
let get=()=>p.evaluate(()=>[s.t,s.actions,s.g,s.a,tab,openCase3()?.step,s.log[0]]);let press=async n=>{await click(p,n);console.log(n,JSON.stringify(await get()))};
await press("고려 왕조 시작");await snap(p,'home');
for(let i=0;i<19;i++){const primary=p.locator('.war3 button').first();const name=await primary.innerText();await primary.click();console.log(name,await get());if(name==='출정 준비')break}
await snap(p,'war');await press("출정 · 식량 1000");await snap(p,'war2');for(let i=0;i<30&&await p.locator('.orders').count();i++)await press('정면');
await snap(p,'war3');assert.equal(await p.evaluate(()=>s.war.report.win),true);let entry=p.locator('.verdict button').first();await entry.click();if(!await p.evaluate(()=>s.actions))await press('다음 계절');await snap(p,'pact');await press("민간 보호 · 금 250");await press("진심을 듣는다");
await press('다음 계절');await press('자치 협약 · 금 400');await press('진심을 듣는다');await press('둘만의 연회');await press("저장");await p.reload();await press("저장 불러오기");await press('전후 회담');await press("다음 계절");await press('둘만의 연회');await snap(p,'third');
await press('연인의 손을 잡는다');await press('다음 계절');await press('등불을 끈다');await snap(p,'night');await press('다음 계절');await press('등불을 끈다');await press('다음 계절');assert.ok(await p.evaluate(()=>s.fate.event?.type===0));await press('궁정 소문 대응');await press('관계를 공개하고 책임진다');await press('밀회');await press('혼인을 제안한다');await press('다음 계절');await press('후계자를 맞는다');await press('계승');await snap(p,'heir');assert.equal(await p.evaluate(()=>s.kids.length),1);console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
