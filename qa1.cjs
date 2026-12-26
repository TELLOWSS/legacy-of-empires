const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');
const p=await newPage(1366,768);p.setDefaultTimeout(20000);let dialogs=[];p.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
const val=()=>p.evaluate(()=>({g:s.g,f:s.f,a:s.a,ap:s.actions,t:s.t,b:s.battle?.round,tab,aim:s.territories[s.dom.selected]?.name,log:s.log[0]}));
const act=async(name)=>{await click(p,name);console.log(name,JSON.stringify(await val()))};
await click(p,'초보 여유로운 왕조 운영');await act("고려 왕조 시작");await act("내정");await act("농업 개발 · 금 300");await act('교역 · 식량 500');await act("징병 · 금 500 / 식량 400");
let v=await val();assert.deepEqual([v.g,v.f,v.a,v.ap],[3400,6800,4300,0]);
await act("다음 계절");await act("저장");await act("지도");await act("요양");await act("전쟁 준비");assert.equal((await val()).aim,'요양');await act('출정 · 식량 1000');await act('공성');await snap(p,'battle');await act('저장');
await p.reload();await act("저장 불러오기");assert.equal((await val()).b,1);assert.equal((await val()).aim,'요양');
for(let i=0;i<30&&((await val()).b!=null);i++) await act(i===0?'공성':'정면');
assert.equal((await val()).b,undefined);console.log(await p.evaluate(()=>[s.war.report.win,s.territories.find(c=>c.name==='요양').owner,s.log.slice(0,5)]));if(await p.evaluate(()=>s.war.report.win))assert.equal(await p.evaluate(()=>s.territories.find(c=>c.name==='요양').owner),0);
await snap(p,'outcome');let download=p.waitForEvent('download');await p.locator('.footer206').getByText('저장 백업').click();await (await download).saveAs(out+'/play.json');await p.reload();await p.locator('input[type=file]').setInputFiles(out+'/play.json');await p.locator('.hud').waitFor();assert.equal((await val()).t,1);await p.reload();await act('이전 저장본 복원');assert.equal((await val()).t,1);assert.equal((await val()).b,undefined);
console.log({dialogs});await p.reload();await p.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForTimeout(250);assert.ok(dialogs.some(d=>d.includes('복원 실패')));console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
