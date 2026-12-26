// RC2 presentation and command routing. Campaign data and save keys stay unchanged.
let lastPage='', hadBattle=false, lastLog='', notified, forceHome=false, showAll=false;
function seal(i=0){
 const paths=['M3 17L8 9L12 14L16 6L22 17H3M4 20H21','M4 17Q6 7 20 5L15 10L20 14L12 13L7 19','M12 3L20 7V14L12 21L4 14V7ZM8 10H16M12 7V17','M3 11Q6 8 9 11T15 11T21 11M3 16Q6 13 9 16T15 16T21 16M12 3V7','M12 3L15 9L21 12L15 15L12 21L9 15L3 12L9 9Z','M11 3A9 9 0 1 0 21 14A10 10 0 0 1 11 3Z'];
 return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
}
function rcTitle(){
 let i=selected200,d=nationDoctrine[i];
 return `<header class="titleScene"><div class="titleCopy"><div class="gilt">LEGACY OF EMPIRES</div><h1>제국의 혈통</h1>
 <p>왕좌를 넘어, 왕조를 남겨라.</p>
 <div class="openActions"><a class="gold" href="#choose200">새 왕조 시작 <span>↓</span></a>${btn('저장 불러오기','load()')}</div></div>
 <small class="version">1184 &nbsp; / &nbsp; THRONE & DESIRE &nbsp; · &nbsp; RC2</small></header>
 <section id="choose200" class="choose200"><div class="heading"><span>01</span><h2>시작 국가</h2><b>1184년 봄</b></div>
 <div class="nationPick200">${names.map((n,j)=>`<button aria-pressed="${j===i}" onclick="selected200=${j};render()"><span style="background-image:url('${sceneArt[j]}')"></span>${seal(j)}<b>${n}</b><small>${nationDoctrine[j].title}</small></button>`).join('')}</div>
 <div class="startGrid"><div class="chosenScene" style="background-image:linear-gradient(0deg,#080f17 0%,#081018ca 27%,transparent 85%),url('${sceneArt[i]}')"><div class="gilt">선택한 나라</div><h2>${names[i]} <small>특화 전술 · ${d.cmd} +${Math.round((d.bonus-1)*100)}%</small></h2><p>${d.desc}</p></div>
 <div><div class="heading"><span>02</span><h2>난이도</h2></div><div class="difficulty200">${['초보','일반','전략가','제왕'].map((n,j)=>`<button aria-pressed="${(launch170??1)===j}" onclick="launch170=${j};render()"><b>${n}</b><small>${['여유로운 왕조 운영','균형 잡힌 역사 전략','강력한 적과 제한된 세수','가혹한 전쟁과 경제'][j]}</small></button>`).join('')}</div>
 <div class="launchActions200">${btn(names[i]+' 왕조 시작','fresh('+i+')')}</div></div></div></section>
 <div class="guides">${audioPanel135()}${guide140()}</div>`
}
function rcTop(){
 let year=1184+Math.floor(s.t/4),season=['봄','여름','가을','겨울'][s.t%4];
 let stats=[['국고',s.g],['식량',s.f],['병력',s.battle?.a??s.a],['영토',s.land],['명성',s.prestige],['행동력',s.actions+'/3'],['궁중 안정',s.stability]];
 return `<div class="hud"><div class="regnal"><div class="royalSeal">${seal(s.i)}</div><div><b>${names[s.i]} <small>제${s.fate.era}대</small></b><span>${year}년 ${season}</span></div></div>
 <div class="resource206">${stats.map(([label,n])=>`<div><span>${label}</span><b>${n.toLocaleString()}</b></div>`).join('')}</div>
 <div class="controls">${btn('저장','save()')}${btn('다음 계절','next()',!!s.battle||s.fate.ended)}</div></div>
 <div class="playGrid"><div class="rail"><div class="brand">제국의 혈통</div><nav aria-label="왕조 운영 메뉴">${groupedNav()}</nav><details class="settings" ${showAll?'open':''} ontoggle="if(this.isConnected)showAll=this.open"><summary>음향 및 저장 관리</summary>${audioPanel135()}${btn('저장 백업','exportSave()')}${btn('불러오기','load()',!!s.battle)}${btn('처음으로','leaveRC()')}</details></div><div class="contentRC">
 <section id="panel155" data-page="${tab}"><div class="paneltitle"><h2>${tab}</h2><small>${names[s.i]} &nbsp; / &nbsp; ${difficulty170()[0]}</small></div>`;
}
function leaveRC(){if(confirm('저장하지 않은 진행은 사라집니다. 처음 화면으로 돌아갈까요?')){s=null;render()}}
function rcOverview(){
 let q=s.reborn150,traits=reborn150Profiles[s.i];
 let policies=(k,label,opts)=>`<div><h3>${label} <small>변경 시 행동력 1</small></h3><div class="tri">${opts.map((n,i)=>`<button aria-pressed="${q[k]===i}" onclick="reborn150Policy('${k}',${i})" ${q[k]===i||s.actions<1?'disabled':''}>${n}</button>`).join('')}</div></div>`;
 return `<div class="panorama" style="background-image:linear-gradient(90deg,#07121af5,transparent 95%),url('${sceneArt[s.i]}')">
 <div class="gilt">${sceneNames[s.i]} &nbsp; / &nbsp; ${traits[0]}</div><h2>${s.actions?'이번 계절의 명을 내리십시오.':'이번 계절의 행동을 마쳤습니다.'}</h2>
 <p>세수 ${Math.round(traits[1]*100)}% &nbsp;·&nbsp; 수확 ${Math.round(traits[2]*100)}% &nbsp;·&nbsp; 충원 ${Math.round(traits[4]*100)}%</p>
 ${btn('내정 관리',"go155('내정')")}${btn('지도 펼치기',"go155('지도')")}${btn('왕조 목표',"go155('제국의 시대')")}</div>
 <div class="recent" role="status">${dyn154Esc(s.log[0]||'')} </div>
 ${rcProgress()}<div class="policies">${policies('tax','세율',['감세','표준','증세'])}${policies('defense','국경 방어',['최소','표준','강화'])}</div>
 <h3>직전 계절 결산</h3><div class="ledger">${Object.entries({revenue:'세수',harvest:'수확',upkeep:'유지비',consumption:'식량 소비',recruits:'충원',raids:'습격 손실',guard:'방어비'}).map(([k,n])=>'<div>'+n+'<b>'+(q.last[k]??'—').toLocaleString()+'</b></div>').join('')}</div><small>국정 균형과 사건에 따른 수입·지출은 별도로 적용됩니다.</small><details><summary>난이도 효과</summary>${difficultyPanel170()}</details>`;
}
function rcWar(){
 const choices=targets163(s.i,target),picked=s.territories[s.dom.selected],goal=choices.includes(picked)?picked:choices[0];
 const lock=!s.n[target].land?'이미 멸망한 나라입니다.':s.n[target].ally?'동맹국입니다.':!goal?'국경이나 해상 진격로가 없습니다.':s.a<500?'병력 500명 이상이 필요합니다.':!s.actions?'다음 계절에 행동력이 회복됩니다.':s.f<1000?'식량이 부족합니다.':'';
 return rcVictory()+`<div class="march"><div><b>${goal?'출정 목표 · '+goal.name:'출정 불가'}</b><p>${lock||'아군 '+s.a.toLocaleString()+'명 · 행동력 1 소모'}</p></div>${btn('출정 · 식량 1000','startBattle()',!!lock)}</div>`+warPrep()+frontierPanel163()
}
function rcCombat(b){
 const labels=['정면','측면','사격','공성','방어','보급'];
 return `<div class="battleFlex"><div>${battlefield(b)}<div class="combatFeed" role="status">${b.last?b.last.cmd+' · 적 손실 '+b.last.d+' / 아군 손실 '+b.last.l+' · '+b.last.ai:'적 병력을 300명 미만으로 줄이거나 사기를 0으로 만드세요.'}</div></div>
 <div class="battleAside"><h3>전술 명령 <small>${b.round} / 30턴</small></h3><div class="orders">${labels.map((x,i)=>`<button aria-label="${x}" onclick="warFight('${x}')" ${i===5&&s.f<300?'disabled':''}>${x}<small>${['보병 돌격','기병 우회','원거리 공격','성벽 파괴','손실 감소','식량 −300'][i]}</small></button>`).join('')}</div>
 ${btn('퇴각','if(confirm("현재 병력으로 퇴각하시겠습니까?"))endBattle(false)')}</div></div>`+battleReport(b)+commandPanel(b)+warStatus(b)
}
function rcTargets(i){target=i;tab='전쟁';render()}
function rcAim(i){s.dom.selected=i;rcTargets(s.territories[i].owner)}

// Keep one browser-local URL per image for the lifetime of this file.
// Rebuilding a formation otherwise reparses multiple MB with each order.
function cacheArtRC(){
 if(typeof URL?.createObjectURL!=='function')return;
 for(const group of [sceneArt,goryeoArt,mongolArt,jinArt,songArt,japanArt,khwarazmArt,...royalArt]){
   group.forEach((uri,j)=>{
    if(!uri.startsWith('data:image/'))return;
    const str=atob(uri.slice(uri.indexOf(',')+1)),bytes=new Uint8Array(str.length);
    for(let k=0;k<bytes.length;k++)bytes[k]=str.charCodeAt(k);
    group[j]=URL.createObjectURL(new Blob([bytes],{type:uri.slice(5,uri.indexOf(';'))}));
   })
 }
}

function rcVictory(){
 const r=s.war.report;
 if(!r)return '';
 const win=r.win,town=win?s.integrated180.history[0]?.city:'';
 return `<div class="verdict ${win?'won':'lost'}"><div class="gilt">${names[s.i]} &nbsp; / &nbsp; ${r.round}턴 &nbsp; / &nbsp; ${r.terrain}</div>
 <h2>${win?town?town+' 점령':'전투 승리':'병력을 물렸습니다'}</h2>
 <p>${win?'점령지의 민심을 살피고 새 통치 방침을 정하세요.':'군단별 손실과 피로도를 확인하고 다음 출정을 준비하세요.'}</p>
 ${win?btn('정복 통치로',"go155('정복 통치')"):btn('내정에서 재정비',"go155('내정')")}${btn('연대기 보기',"go155('왕조 연대기')")}</div>`+afterWar()
}
function rcProgress(){
 let a=s.age149,goals=age149Goals();
 return '<div class="goalTrack">'+goals.map(([title,ok,need,desc],i)=>{
    const won=a.awards.includes(i),value=i===0?s.land:a.streak[i],max=i===0?s.territories.length:need;
    return `<button onclick="go155('제국의 시대')" title="${desc}"><b>${title}</b><small>${won?'달성':value+' / '+max+(i?'계절':'도시')}</small><progress value="${won?max:value}" max="${max}"></progress></button>`
 }).join('')+'</div>'
}
function rcSpotlight(i){
 const v=s.territories[i];if(!v)return;
 const box=document.querySelector('.inspect');
 if(box&&box.getBoundingClientRect().bottom>innerHeight-8)box.scrollIntoView({block:'end',behavior:'instant'});
}

