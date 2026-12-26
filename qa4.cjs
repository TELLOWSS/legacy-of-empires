const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict');const p=await newPage(390,844);
await p.goto(pathToFileURL(require('path').resolve("rc1/legacy_empires_v099_rc1.html")).href);
await click(p,'몽골 초원 기동전');await click(p,'몽골 왕조 시작');await click(p,'다음 계절');
const dl=p.waitForEvent('download');await click(p,'저장 백업');await (await dl).saveAs(out+'/rc1_mongol.json');await p.goto(url);await p.locator('input[type=file]').setInputFiles(out+'/rc1_mongol.json');await p.locator('.hud').waitFor();
assert.deepEqual(await p.evaluate(()=>[s.i,s.t,s.land,s.actions]),[1,1,3,3]);console.log('RC1 JSON import passed');
await click(p,'왕실 통합');assert.equal(await p.evaluate(()=>court176Selected),1);await snap(p,'court-mobile');
await p.locator('.more155').click();await p.locator('nav summary').first().click();await p.locator('.advanced155').getByRole('button',{name:'천하쟁패',exact:true}).click();assert.equal(await p.evaluate(()=>tab),'천하쟁패');
await click(p,'지도');await p.getByRole('button',{name:'요양',exact:true}).press('Enter');await click(p,'전쟁 준비');assert.equal(await p.evaluate(()=>s.territories[s.dom.selected].name),'요양');await click(p,'출정 · 식량 1000');await snap(p,'battle-mobile');p.on('dialog',d=>d.accept());await click(p,'퇴각');assert.equal(await p.evaluate(()=>!!s.battle),false);
await p.reload();await click(p,'음향 켜기');await p.waitForFunction(()=>sound135.enabled);await click(p,'음향 끄기');assert.equal(await p.evaluate(()=>sound135.enabled),false);
let result=await p.evaluate(()=>{let rows=[];for(let i=0;i<6;i++)for(let d=0;d<4;d++){launch170=d;fresh(i);for(let a=0;a<12;a++){next();validate140(s)}rows.push([s.i,s.difficulty170,s.t]);}return rows});assert.ok(result.length===24&&result.every(a=>a[2]===12));console.log('24 new campaigns, 288 validated seasons');console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
