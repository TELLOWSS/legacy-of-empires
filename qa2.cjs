const fs=require('fs'),{pathToFileURL}=require('url'),{chromium}=require('playwright'), out=process.argv[2]||'before',path=process.argv[3]||'rc1/legacy_empires_v099_rc1.html',url=pathToFileURL(require('path').resolve(path)).href;
fs.mkdirSync(out,{recursive:true}); (async()=>{const b=await chromium.launch({channel:'chrome'});try{
const newPage=async(width,height)=>{let p=await b.newPage({viewport:{width,height}, reducedMotion:'reduce',acceptDownloads:true});p.on('pageerror',e=>(console.error('pageerror',e.message),process.exitCode=1));p.setDefaultTimeout(25000);await p.goto(url,{waitUntil:"domcontentloaded"});return p}
const snap=async(p,n)=>{await p.waitForTimeout(180);await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88})};
const click=async(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const assert=require('node:assert/strict'),report=[];let p=await newPage(1366,768);
for (const [k,[w,h]] of [[1366,768],[390,844],[320,720],[760,900],[1920,1080],[844,390]].entries()){
 await p.setViewportSize({width:w,height:h});if(k)await p.reload({waitUntil:'domcontentloaded'});
 const country=['고려','몽골','금','남송','일본','호라즘'][k];let errors=[];
 await p.locator('.nationPick200 button').nth(k).click();await p.locator('.difficulty200 button').nth(k%4).click();await click(p,country+' 왕조 시작');
 assert.equal(await p.evaluate(()=>s.i),k);assert.equal(await p.evaluate(()=>s.difficulty170),k%4);assert.equal(await p.evaluate(()=>window.scrollY),0);
 let tabs=await p.locator('.core155 button').allTextContents();if(w===390)await snap(p,'mobile');if(w===1366)await snap(p,'first');
 for(let t of tabs){
   await p.locator('.core155').getByRole('button',{name:t,exact:true}).click();
   let [page,extra,bad,buttons]=await p.evaluate(()=>[tab,document.documentElement.scrollWidth-innerWidth,Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).length,Array.from(document.querySelectorAll('button[onclick]')).filter(b=>!b.onclick).length]);
   if(page!==t||extra>0||bad||buttons)errors.push({page,t,extra,bad,buttons})
   if(t==='지도'){
    const intersections=await p.evaluate(()=>{let r=[...document.querySelectorAll('.rim')].map(n=>n.getBoundingClientRect());return r.filter((a,i)=>r.slice(i+1).some(b=>a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom)).length});if(intersections)errors.push({intersections});
    await click(p,'민심');await click(p,'교역망');await click(p,'영토 소유');if(w===390)await snap(p,'mobile-map');if(w===1366)await snap(p,'t2')
   }
 }
 await click(p,'다음 계절');assert.equal(await p.evaluate(()=>s.t),1);let row={country,w,h,tabs:tabs.length,errors};console.log(JSON.stringify(row));report.push(row);fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
}
assert.ok(report.every(r=>r.errors.length===0));console.log('PASS')}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
