// Unlabelled painted terrain mapped to a schematic 1000 x 480 grid.
// City identity stays tied to its origin, even after annexation.
const coordsRC=[
 [[740,220],[710,174],[790,265],[720,128],[706,265],[795,174]],
 [[454,113],[550,83],[650,65],[555,39],[352,69],[362,118]],
 [[534,202],[610,129],[620,173],[447,191],[466,244],[575,250]],
 [[565,357],[529,303],[384,312],[630,308],[445,400],[481,354]],
 [[888,300],[946,219],[924,345],[812,347],[826,394],[934,391]],
 [[104,188],[184,237],[212,150],[83,272],[124,331],[214,306]]
];
const mapPaint=['#60e2bf','#f8bd4e','#ff8065','#80c1fb','#e4a9f0','#e6df87'];
function rcMap(){
 const cs=s.territories,c=cs[mapCity],pos=v=>coordsRC[v.origin][cities[v.origin].indexOf(v.name)];
 const color=v=>mapMode==='loyal'?(v.loyal<40?'#ff7669':v.loyal<65?'#ffbc55':'#63dda1'):mapPaint[v.owner];
 const hub=i=>cs.find(x=>x.owner===i&&x.capital)||cs.find(x=>x.owner===i);
 const own=hub(s.i);
 const routes=mapMode!=='trade'||!own?'':names.map((name,i)=>{
   let dest=hub(i);if(i===s.i||!dest)return '';
   let [x,y]=pos(own),[X,Y]=pos(dest),active=s.heg.trade[i];
   return `<path d="M${x} ${y} Q${(x+X)/2} ${Math.min(y,Y)-60} ${X} ${Y}" fill="none" stroke="${active?'#ffda79':'#eee1c8'}" opacity="${active?1:.75}" stroke-width="${active?4:2}" stroke-dasharray="${active?'none':'6 7'}"/>`
 }).join('');
 const detail=c?rcCity(c):'<span>도시를 눌러 민심과 방어력, 진격 가능 여부를 확인하세요.</span>';
 let markers=cs.map((v,i)=>{
  let [x,y]=pos(v),w=v.name.length*14+41,cur=i===mapCity,capital=v.capital,mine=v.owner===s.i;
  return `<g role="button" tabindex="0" aria-label="${v.name}" aria-pressed="${cur}" transform="translate(${x} ${y})" onclick="mapPick(${i})" onkeydown="if(['Enter',' '].includes(event.key)){event.preventDefault();mapPick(${i})}"><title>${names[v.owner]} · ${v.name} · 민심 ${v.loyal}</title>
  <rect x="${-w/2}" y="-19" width="${w}" height="38" fill="transparent"/>
  <rect class="rim" x="${-w/2}" y="-15" width="${w}" height="30" rx="4" fill="${cur?'#f6d896':'#08131ef5'}" stroke="${mine?'#ffdd87':color(v)}" stroke-width="${mine?2.7:1.1}"/>
  <path transform="translate(${14-w/2} 0)" d="${capital?'M-8 6V-4H-5V-1H-2V-7H2V-1H5V-4H8V6H2V2H-2V6Z':'M-6 0L0 -6L6 0L0 6Z'}" fill="${color(v)}" stroke="#182127"/>
  <text x="10" y="5" font-size="14" font-weight="700" text-anchor="middle" fill="${cur?'#13191c':'#fff6df'}">${v.name}</text></g>`
 }).join('');
 return `<div class="layers">${['owner','loyal','trade'].map((m,i)=>btn(['영토 소유','민심','교역망'][i],"mapLayer('"+m+"')",mapMode===m)).join('')}<label>도시 <select aria-label="도시 선택" onchange="mapPick(+this.value,true)"><option value="-1">선택</option>${cs.map((v,i)=>`<option value="${i}" ${mapCity===i?'selected':''}>${names[v.owner]} · ${v.name}</option>`).join('')}</select></label></div>
 <div class="rcLegend">${mapMode==='loyal'?'안정 65 이상 · 주의 40–64 · 위험 40 미만'.split(' · ').map((x,i)=>'<span style="color:'+['#63dda1','#ffbc55','#ff7669'][i]+'">● '+x+'</span>').join(''):names.map((n,i)=>'<span style="color:'+mapPaint[i]+'">◆ '+n+'</span>').join('')}</div>
 <div class="mapscroll" tabindex="0" aria-label="좌우로 이동하는 전략 지도" role="region"><svg class="atlas" viewBox="0 0 1000 480" aria-label="도시별 전략 개념 지도">${routes}${markers}</svg></div>
 <div class="inspect" aria-live="polite">${detail}</div>
 <small>전략 개념도 · 실제 국경과 다릅니다. 성 모양은 수도, 굵은 금테는 아군입니다. ${mapMode==='trade'?'실선은 교역 중, 점선은 미체결입니다.':''}</small>`
}
function rcCity(c){
 const ours=c.owner===s.i,allied=s.n[c.owner].ally,can=targets163(s.i,c.owner).includes(c);
 return `<div><b>${c.name} · ${names[c.owner]}</b> &nbsp; 민심 ${c.loyal} · 방어 ${c.def} · 반란 위험 ${c.revolt??0}
 <small>인구 ${c.pop.toLocaleString()} · 경제 ${c.econ} · 농업 ${c.farm} · 문화 ${names[c.origin]}</small></div>
 <div>${ours?btn('영토 관리','manageRC('+mapCity+')')+(c.occupied?btn('정복 통치',"go155('정복 통치')"):''):btn('외교','selectNation('+c.owner+')')+btn(allied?'동맹국':can?'전쟁 준비':'진격로 없음','rcAim('+mapCity+')',allied||!can)}</div>`
}
function mapPick(i,center=false){mapCity=i;render();if(center)centerRC();else document.querySelector('.atlas [aria-pressed=true]')?.focus({preventScroll:true});rcSpotlight(i)}
function centerRC(){
 let box=document.querySelector('.mapscroll');if(!box)return;
 let v=s.territories[mapCity]||s.territories.find(c=>c.owner===s.i);
 if(v)box.scrollLeft=box.scrollWidth*coordsRC[v.origin][cities[v.origin].indexOf(v.name)][0]/1000-box.clientWidth/2;
}
function rcRender(){
 let oldMap=document.querySelector('.mapscroll')?.scrollLeft,offset=document.querySelector('.rail')?.scrollTop||0;
 const savedNav=document.querySelector('nav')?.scrollLeft||0;
 const changed=lastPage!==tab||hadBattle!==!!s?.battle||forceHome, focus=document.activeElement,focusCmd=focus?.getAttribute('onclick'),oldLeft=window.scrollX;
 const y=window.scrollY;
 rcBody();
 document.body.classList.toggle('inGame',!!s);
 if(!s){
  if(lastPage)window.scrollTo(0,0);
  lastPage='';hadBattle=false;mapCity=-1;mapMode='owner';lastLog='';showAll=false;forceHome=false;
  document.getElementById('notice').textContent='';
 }else{
  let rail=document.querySelector('.rail'),nav=document.querySelector('nav');
  if(rail)rail.scrollTop=offset;if(nav)nav.scrollLeft=savedNav;
  if(oldMap!=null&&document.querySelector('.mapscroll'))document.querySelector('.mapscroll').scrollLeft=oldMap;
  else if(tab==='지도')centerRC();
  if(changed){
   window.scrollTo(0,0);
   let on=nav.querySelector('button.active');
   if(on&&innerWidth<921)nav.scrollLeft+=on.getBoundingClientRect().left-innerWidth/2+on.offsetWidth/2;
  }else if(Math.abs(window.scrollY-y)>1)window.scrollTo(oldLeft,y);
  lastPage=tab;hadBattle=!!s.battle;forceHome=false;
  if(s.log[0]&&lastLog!==s.log[0]){
    if(lastLog)rcNotice(s.log[0]);
    lastLog=s.log[0];
  }
 }
 if(focusCmd&&document.activeElement===document.body&&!changed){
  const same=Array.from(document.querySelectorAll('button[onclick]')).find(b=>b.getAttribute('onclick')===focusCmd&&!b.disabled);
  same?.focus({preventScroll:true});
 }
}
function rcNotice(msg){
 const n=document.getElementById('notice');clearTimeout(notified);n.textContent=msg;
 notified=setTimeout(()=>n.textContent='',2400);
}
function rcSafe(v){
 const queue=[[v,0]];
 while(queue.length){
  const [x,d]=queue.pop();if(d>40)throw Error('저장 구조 확인 필요');
  if(typeof x==='string'&&/[<>]/.test(x))throw Error('허용되지 않는 문자');
  if(x&&typeof x==='object')for(let k of Object.keys(x)){
   if(['__proto__','constructor','prototype'].includes(k)||/[<>]/.test(k))throw Error('잘못된 필드');
   queue.push([x[k],d+1])
  }
 }
 if(v.territories!==undefined){
  if(!Array.isArray(v.territories)||new Set(v.territories.map(c=>c.name)).size!==v.territories.length||v.territories.some(c=>!c||!Number.isInteger(c.owner)||!names[c.owner]||!(c.origin===undefined?cities.flat():cities[c.origin])?.includes(c.name)))throw Error('도시 기록 오류');
 }
}

function manageRC(index){
 go155('천하쟁패');
 const section=document.querySelectorAll('#panel155 > .scene')[index];
 if(section)section.scrollIntoView({block:'center',behavior:'instant'});
}

