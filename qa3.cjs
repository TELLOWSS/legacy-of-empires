const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');
const p=await newPage(1366,768);p.on('dialog',d=>d.accept());await click(p,'초보 여유로운 왕조 운영');await click(p,'고려 왕조 시작');await click(p,'내정');
for(let i=0;i<6;i++){await click(p,'징병 · 금 500 / 식량 400');if(i%3===2)await click(p,'다음 계절')}
await click(p,'지도');await click(p,'요양');await click(p,'전쟁 준비');await click(p,'기병 양익');await click(p,'출정 · 식량 1000');
for(let i=0;i<30&&await p.locator('.orders').count();i++){await click(p,'정면');if(!i)await snap(p,'flank')}
let win=await p.evaluate(()=>({city:s.territories.find(c=>c.name==='요양').owner,other:s.territories.find(c=>c.name==='중도').owner,round:s.war.report.round,win:s.war.report.win,chron:s.chron181.events[0]}));console.log(win);assert.equal(win.city,0);assert.equal(win.other,2);
await snap(p,'win');await click(p,'왕조 연대기');assert.ok((await p.locator('#panel155').innerText()).includes('요양'));await click(p,'정복 통치');assert.ok((await p.locator('#panel155').innerText()).includes('요양'));await click(p,'저장');await p.reload();await click(p,'저장 불러오기');assert.equal(await p.evaluate(()=>s.land),4);console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
