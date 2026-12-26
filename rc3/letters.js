
function who3(i){return dyn154Esc(love162Name(i))}
function age3(i){return s.blood.regency?love162Person(i).age:people[i][1]+s.t/4}
function remember3(i,text){
 const d=guideState();
 d.bonds[i].scene=text;d.notes.unshift(when3()+' · '+love162Name(i)+'　'+text);d.notes.length=Math.min(32,d.notes.length)
}
function lovers3(i){
 return guideState().bonds[i].lover||s.desire144.cases.some(q=>q.era===s.fate.era&&q.nation===i&&q.state==='자유롭게 선택한 연인')||
 (s.blood.regency?s.royal153.people[i]:s.passion145.people[i])?.end==='서로 선택한 사랑'
}
function canMeet3(i){return !s.battle&&!s.fate.ended&&s.fate.age>=18&&age3(i)>=18&&tempt171Eligible(i)}
function terms3(i){
 let p=love162Person(i),bond=guideState().bonds[i],later=s.blood.regency;
 let q=openCase3(i),spent=p.last===s.t;
 let intimate=p.aff>=70&&p.trust>=65&&(later||p.respect>=55)&&!p.rupture;
 let hasChild=s.kids.some(k=>k.parent===i);
 return [
 ['talk','진심을 듣는다','신뢰 +14 · 존중 +6',0,bond.talk===s.t],
 ['feast','둘만의 연회','애정 +18 · 신뢰 +6',300,bond.feast===s.t],
 ['night','등불을 끈다','애정 +12 · 소문 +28',150,spent||!intimate||s.fate.event||p.grudge>=40||!!q||later],
 ['pledge','마음을 고백한다','서로의 마음을 확인',0,spent||p.aff<80||p.trust<75||(!later&&p.respect<65)||!!q||lovers3(i)||p.married],
 ['wed','혼인을 제안한다','왕조 연대기에 혼인 기록',0,spent||p.married||p.aff<80||p.trust<75||!!q],
 ['birth','후계자를 맞는다','왕위 계승의 시작',0,spent||!p.married||hasChild]
 ]
}
function rendezvous3(kind){
 const d=guideState(),i=d.chosen,p=love162Person(i),bond=d.bonds[i],voice=voices3[i];
 if(!canMeet3(i))return;
 let term=terms3(i).find(x=>x[0]===kind);
 if(!term||term[4]||s.actions<1||s.g<term[3])return;
 person=i;
 if(kind==='wed'||kind==='birth'){
  const wed=kind==='wed';
  if(s.blood.regency)lineageAction(i,wed?2:3);else relation(wed?'혼인':'후계자');
  if(wed?p.married:s.kids.some(c=>c.parent===i))remember3(i,wed?'“내일은 백관 앞에서 내 손을 잡아 줘요.” 두 사람의 이름이 혼서에 나란히 올랐다.':'궁의 종이 울린다. 새벽에 태어난 아이에게 어떤 나라를 물려줄 것인가.');
  forceHome=true;render();return
 }
 act(term[3],0,()=>{
  bond.night=-1;
  let line='';
  if(kind==='talk'){
   bond.talk=s.t;p.aff=cl(p.aff+8);p.trust=cl(p.trust+14);
   if(!s.blood.regency)p.respect=cl(p.respect+6);
   line=p.trust<65?'“'+voice[3]+'”':p.married?'“내 편이 되어 주겠다는 말을 지켜요. 다른 이의 향이 옷깃에 남아 있어도.”':'“아무에게도 보이지 않던 얼굴을 내게만 보여 줘요.”'
  }else if(kind==='feast'){
   bond.feast=s.t;p.aff=cl(p.aff+18);p.trust=cl(p.trust+6);
   desirePeople().forEach((v,j)=>{if(i!==j&&v.married)v.jealous=cl((v.jealous||0)+9)});
   line=voice[1]+' 술잔이 바뀌어도, 두 사람은 모른 척했다.'
  }else if(kind==='night'){
   bond.night=p.last=p.lastSecret=s.t;p.secret=true;p.aff=cl(p.aff+12);
   s.fate.heat=cl(s.fate.heat+28);
   const rivals=[];
   s.p.forEach((v,j)=>{if(i!==j&&v.married){v.jealous=cl(v.jealous+12);v.grudge=cl(v.grudge+8);rivals.push(people[j][0])}});
   line=voice[2]+' “가지 말아요.” 서로를 끌어당긴 입맞춤이 깊어지고, 붉은 장막 뒤로 마지막 등불이 꺼진다.'+(rivals.length?' 문밖에 남은 건 '+rivals.join('·')+'의 시녀였다.':' 그날 새벽, 파수꾼은 돌아오는 한 쌍의 발소리를 들었다.')
  }else if(kind==='pledge'){
   p.last=s.t;bond.lover=true;p.aff=cl(p.aff+8);p.trust=cl(p.trust+6);
   line='“그대의 왕관은 저 문밖에 두고 와요.” 그녀가 먼저 입을 맞췄다. 두 사람은 연인이 되었다.'
  }
  remember3(i,line);log(love162Name(i)+' · '+term[1]+' · '+term[2])
 })
}
function afterChoice3(index,k){
 const q=s.desire144.cases[index];if(!q||q.state!=='진행'||q.era!==s.fate.era||q.nation!==guideState().chosen||s.battle||s.actions<1)return;
 const step=q.step,i=q.nation,prev=s.actions;
 desire144Action(index,k);if(s.actions===prev)return;
 const lines=[
  ['“오늘은 칼을 거둬요. 내일, 협약서를 들고 다시 오겠어요.”','사절단이 물러난다. 내일은 자치를 인정할지 답해야 한다.'],
  ['“그대가 이 성에 남으려거든, 먼저 이 성이 그대 없이도 살게 해 줘요.” 자치 협약에 두 개의 인장이 찍혔다.','두 사람 사이에 길게 탁자가 놓인다. 앞으로의 일은 외교로만 결정한다.'],
  ['“내가 이곳에 남은 건 내 뜻이에요.” 그녀가 당신의 손을 제 뺨에 대고, 오래 기다려 온 입맞춤을 건넨다.','“어제까지의 적이 내일부터는 나란히 앉겠군요.” 두 가문이 정치적 공존을 택했다.']
 ];
 if(step===2&&!k)guideState().bonds[i].lover=true;
 remember3(i,lines[step][k]);forceHome=true;render()
}
function pact3(i,q){
 const c=s.territories.find(c=>c.name===q.city),p=love162Person(i),x=s.desire144.cases.indexOf(q);
 const hold=p.last===s.t||q.last===s.t,step=q.step,cost=[250,400,0][step],due=q.due-s.t;
 const broken=step===2&&q.promise&&c.rule!==1;
 const blocked=hold||!s.actions||broken||s.fate.ended;
 const offer=step===2&&q.promise&&conquest190Ready(q);
 let desc=step===0?'“문을 열었으니 약속대로 백성들을 지켜 주세요.”':step===1?'“내가 협상하러 온 건 이 도시의 자치권입니다.”':broken?'군정 또는 직할 통치로 협약이 깨질 위기입니다. 이번 계절에 자치를 복구하세요.':!q.promise?'공식 관계로 남기로 했습니다. 두 가문이 공존할 조건을 정하세요.':offer?'“이제 협상은 끝났어요. 오늘은 내 마음으로 그대를 찾아왔어요.”':p.married?'이미 혼인한 사이입니다. 이 도시의 정치적 공존을 확정하세요.':'자치 약속을 지키세요. 대화와 연회로 애정 80, 신뢰 75'+(s.blood.regency?'':', 존중 65')+'를 채우면 상대가 마음을 밝힙니다.';
 return `<div class="pact3"><b>${q.city} · 전후 회담 ${step+1}/3</b>　<small>민심 ${c.loyal} · ${ruleNames[c.rule]||'군정'}${step===2?' · '+(due===0?'오늘 마감':due+'계절 남음'):''}</small><p>${desc}</p>
 ${broken?jump3('자치 복구','정복 통치'):''}
 ${step<2||q.promise&&!p.married?btn(['민간 보호 · 금 250','자치 협약 · 금 400','연인의 손을 잡는다'][step],'afterChoice3('+x+',0)',blocked||s.g<cost||(step===2&&!offer)):''}
 ${btn(['공식 외교 유지','정치적 거리 유지','정치적 공존'][step],'afterChoice3('+x+',1)',blocked)}
 <small class="hint3">${hold?'오늘의 회담은 끝났습니다. 다음 계절에 다시 만날 수 있습니다.':(!s.actions?'다음 계절에 행동력을 회복하세요.':step===2?'공존을 선택하면 이 도시의 회담이 끝납니다.':'선택마다 행동력 1 · 회담은 계절마다 한 번')}</small></div>`
}
function salon3(){
 const d=guideState(),i=d.chosen,p=love162Person(i),q=openCase3(i),bond=d.bonds[i],later=s.blood.regency;
 const ready=canMeet3(i),night=ready&&bond.night===s.t,married=p.married,kid=s.kids.some(x=>x.parent===i),met=!!q||p.last===s.t;
 const panel=desirePeople().map((v,j)=>`<button aria-pressed="${i===j}" onclick="select3(${j})"><b>${who3(j)}</b><small>${openCase3(j)?'회담':v.married?'배우자':lovers3(j)?'연인':tempt171Eligible(j)?names[j]:'외교 필요'}</small></button>`).join('');
 const offer=married?(kid?'다음 세대의 교육을 정하세요.':p.last===s.t?'후계자를 맞으려면 다음 계절에 다시 만나세요.':'함께 후계자를 맞고 계승을 준비할 수 있습니다.'):q?'도시의 운명을 먼저 정하세요.':p.aff<80||p.trust<75?'혼인까지 애정 '+Math.max(0,80-p.aff)+' · 신뢰 '+Math.max(0,75-p.trust)+' 더 필요합니다.':p.last===s.t?'다음 계절에 혼인을 제안하세요.':'혼인을 제안하거나 비밀을 지킬 수 있습니다.';
 const text=ready?bond.scene||(p.jealous>50?'“어젯밤 누가 그 방에 있었는지, 내가 모를 줄 알았어요?”':'“'+voices3[i][1]+'”'):'아직 사적으로 만날 수 없습니다.';
 const actions=terms3(i).filter(([k])=>!((k==='pledge'&&(lovers3(i)||married||q))||(k==='birth'&&(!married||kid))||(k==='wed'&&(married||q))||(k==='night'&&(later||q)))).map(([k,t,info,cost,locked])=>`<button aria-label="${t}" onclick="rendezvous3('${k}')" ${locked||s.g<cost||!s.actions?'disabled':''}><b>${t}</b><small>${cost?'금 '+cost+' · ':''}${k==='talk'&&later?'신뢰 +14':info}</small></button>`).join('');
 const meter=[['애정',p.aff],['신뢰',p.trust],...(later?[]:[['존중',p.respect],['질투',p.jealous]])].map(([l,v])=>`<div>${l} <b>${v}</b><progress max="100" value="${v}"></progress></div>`).join('');
 return `<div class="faces3">${panel}</div>
 ${!later&&s.fate.event?'<div class="alert3">'+fateEvents[s.fate.event.type][0]+' · 결정이 필요합니다.'+btn('궁정 소문 대응',"person="+s.i+";go155('암투')")+'</div>':''}
 <div class="letter3 ${night?'night3':''}" ${night?'':backdrop(ready?6:i)}>
 ${!night&&ready&&!later?'<img src="'+royalArt[i][Math.min(3,p.outfit??0)]+'" alt="'+who3(i)+'">':''}
 <div><div class="eyeline">${names[i]}　·　${Math.floor(age3(i))}세　/　${married?'배우자':lovers3(i)?'연인':voices3[i][0]}</div>
 <h2>${night?'장막 뒤의 두 사람':who3(i)}</h2><p>${dyn154Esc(text)}</p></div></div>
 ${!ready?(!later&&!p.open&&s.n[i].land?'<div class="pact3">외교 관계 '+s.n[i].r+' / 65 · 사절을 보내 교류를 여세요. '+btn(names[i]+' 외교','selectNation('+i+')')+'</div>':'<p>교류할 수 있는 다른 인물을 선택하세요.</p>'):`
 <div class="meters3">${meter}</div>
 ${q?pact3(i,q):''}
 <div class="offer3"><span>${offer}</span>${kid?jump3('후계자 교육','계승'):''}${s.actions===0||met?btn('다음 계절로','next()'):''}</div>
 <div class="meet3">${actions}</div>
 <p class="hint3">행동력 1씩 · 대화와 연회는 각각 계절당 한 번. ${!later&&!q?'밀회는 애정 70 · 신뢰 65 · 존중 55 이상, 원한 40 미만일 때 가능합니다. 회담·밀회·고백·혼인·출생 중 하나만 같은 계절에 선택할 수 있습니다. 궁정 소문 '+s.fate.heat+'/100 · 다음 계절에 45 이상이면 추문이 일어날 수 있습니다.':''}</p>
 ${jump3('왕실 관계','왕실 통합')}${jump3('가문 이야기',later?'왕실의 운명':'욕망의 궁정')}${jump3('왕위 계승','계승')}
 `}
 <details><summary>주고받은 밀서 · ${d.notes.length}</summary>${d.notes.map(v=>'<p>'+dyn154Esc(v)+'</p>').join('')}</details>`
}

