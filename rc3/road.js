// The player can always return to the throne. Old commands remain available in the directory.
const sections3=['군주의 길','내정','지도','전쟁','밀회','계승'];
const chapters3=['군비','원정','점령','인연','계승'];
const voices3=[
 ['봉인된 실록','아침이면 사관들이 전하의 말 한마디까지 적겠지요. 오늘 밤 일은 제가 직접 쓰고 싶어요.','비단 장갑을 벗어 당신 손 위에 놓는다.','내 이름을 역사에서 지우지 않겠다고 약속해요.'],
 ['고삐를 놓는 밤','경비병을 물렸어요. 해 뜨기 전까지 나를 따라올 수 있겠어요?','말에서 내린 그녀가 웃으며 당신의 옷깃을 잡는다.','초원은 스스로 다스리게 해 줘요. 그래야 내가 이곳에 남을 수 있어요.'],
 ['붉은 인장','내 가문의 인장을 돌려주러 왔나요? 아니면 그날 밤 내 대답을 들으러 왔나요?','금빛 비녀를 뽑자 머리칼이 어깨 위로 쏟아진다.','그대가 빼앗은 성에서 내 가문의 이름만큼은 지켜 줘요.'],
 ['등잔 아래의 금서','읽어 주고 싶은 구절이 있어요. 가까이 와요. 남들이 들으면 큰일이니까.','책을 덮는 순간, 그녀의 손끝이 당신의 손등에 머문다.','서원의 문을 다시 열어 줘요. 그곳에 아직 내 사람들이 있어요.'],
 ['끝나지 않은 시','시의 마지막 줄을 비워 뒀어요. 오늘 누구와 밤을 보냈는지 들키지 않으려고.','발 너머 그림자가 겹치고 비파 소리가 그친다.','궁 밖에서도 내 이름으로 노래할 수 있게 해 줘요.'],
 ['향료 상단의 밤','상단의 눈은 속여도 내 눈은 못 속여요. 오늘은 누구를 보러 온 거죠?','그녀가 향유 한 방울을 당신의 손목에 문지른다.','국경을 열어 줘요. 내 사람들은 무사히 고향으로 돌아가야 해요.']
];
const display3=t=>({'군주의 길':'군주의 길','밀회':'인연과 밀회','계승':'왕위 계승','전쟁':'출정과 전투','전체 명령':'전체 명령'}[t]||t);
const jump3=(name,page,locked=false)=>btn(name,"go155('"+page+"')",!!s.battle||locked);
const when3=()=> (1184+Math.floor(s.t/4))+'년 '+['봄','여름','가을','겨울'][s.t%4];
const num3=n=>n.toLocaleString('ko-KR');
function guideState(){
 if(s.court3?.era!==s.fate.era)s.court3={era:s.fate.era,chosen:s.i,notes:[],bonds:Array.from({length:6},()=>({talk:-1,feast:-1,pledge:-1,night:-1,lover:false,scene:''}))};
 return s.court3
}
function valid3(v){
 let d=v.court3;if(d===undefined)return;
 if(!d||!Number.isSafeInteger(d.era)||!Number.isInteger(d.chosen)||d.chosen<0||d.chosen>5||
 !Array.isArray(d.notes)||d.notes.length>32||d.notes.some(x=>typeof x!=='string'||x.length>360)||
 !Array.isArray(d.bonds)||d.bonds.length!==6||d.bonds.some(q=>!q||typeof q.scene!=='string'||q.scene.length>360||typeof q.lover!=='boolean'||['talk','feast','pledge','night'].some(k=>!Number.isSafeInteger(q[k])||q[k]<-1||q[k]>v.t)))throw Error('밀서 기록을 읽을 수 없습니다.');
}
function rail3(){
 return '<div class="coregrid155"><div class="core155">'+sections3.map(navButton155).join('')+'</div></div><button class="more155" aria-label="전체 명령" onclick="go155(\'전체 명령\')" '+(s.battle?'disabled':'')+'>전체 명령</button>';
}
function directory3(){
 let intro=['세율·외교·도시 관리','편성과 전술·장군','인연·혼인·후계자','밀서·질투·권력 다툼','원화·도움말'];
 return '<p>길을 잃었을 땐 '+jump3('군주의 길로','군주의 길')+' 에서 이번 계절의 추천 행동을 확인하세요.</p><div class="dirs3">'+navGroups.map(([title,tabs],i)=>'<article><h3>'+title+'</h3><p>'+intro[i]+'</p>'+tabs.filter(available155).map(navButton155).join('')+'</article>').join('')+'</div>';
}
function possible3(c){return !!c&&c.owner!==s.i&&s.n[c.owner].land&&!s.n[c.owner].ally&&targets163(s.i,c.owner).includes(c)}
function aim3(){
 let old=s.territories[s.dom.selected];if(possible3(old))return old;
 return s.territories.filter(possible3).sort((a,b)=>s.n[a.owner].a-s.n[b.owner].a||a.def-b.def)[0]
}
function openCase3(i){
 return s.desire144.cases.slice().reverse().find(q=>q.era===s.fate.era&&q.state==='진행'&&(i==null||q.nation===i)&&s.territories.some(c=>c.owner===s.i&&c.name===q.city))
}
function select3(i){
 if(s.battle||!Number.isInteger(i)||i<0||i>5)return;
 guideState().chosen=i;person=legend164Person=court176Selected=i;court176Mode=0;go155('밀회')
}
function orders3(c){
 if(!possible3(c))return '';
 let n=s.n[c.owner],count=Math.max(0,Math.ceil((n.a*1.45-s.a)/800));
 if(s.actions===0)return ['다음 계절로','행동력 3을 회복합니다. 병력과 식량은 계절마다 달라집니다.','next()'];
 if(s.f<1000||(count&&s.f<1400)){
  if(s.g>=300)return ['농업 개발','금 300을 써서 식량 1,200을 마련하세요. 출정에는 식량 1,000이 듭니다.','prepare3(0)'];
  if(s.f>=500)return ['교역','식량 500을 금 700으로 바꿔 군자금을 마련하세요.','prepare3(1)'];
  return ['다음 계절로','다음 수확과 세입을 기다리세요.','next()']
 }
 if(count>0)return s.g>=500?['징병','병력 800명을 더 모으세요. 금 500과 식량 400이 듭니다.','prepare3(2)']:['교역','징병할 자금이 부족합니다. 식량 500을 금 700으로 바꾸세요.','prepare3(1)'];
 return ['출정 준비','목표 도시에 진격할 수 있습니다. 출정에 식량 1,000이 듭니다.','rcAim('+s.territories.indexOf(c)+')']
}
function prepare3(k){
 if(s.battle)return;
 if(k===0)act(300,0,()=>{s.f+=1200;log('농업 개발 · 식량 +1,200')});
 if(k===1)act(0,500,()=>{s.g+=700;log('교역 · 국고 +700')});
 if(k===2)act(500,400,()=>{s.a+=800;log('징병 · 병력 +800')})
}
function home3(){
 const d=guideState(),q=openCase3(),c=aim3(),a=c&&s.n[c.owner],i=q?.nation??d.chosen,p=love162Person(i),name=dyn154Esc(love162Name(i)),order=c&&orders3(c),ready=c&&s.a>=a.a*1.45;
 let stage=s.kids.length||s.blood.crisis?4:q?(q.step===2?3:2):s.territories.some(t=>t.occupied)?3:ready?1:0;
 let prompt=q?['성문 앞의 요구','자치의 대가','그날 밤의 답장'][q.step]:p.married?'왕조의 미래':voices3[i][0];
 let warn=s.blood.crisis?'계승 회의가 열렸습니다. 후계자의 지지를 확인하세요.':s.fate.event&&!s.blood.regency?'궁정에서 결단을 기다리고 있습니다.':'';
 return `<div class="stages3">${chapters3.map((l,j)=>`<button onclick="go155('${['내정','지도','정복 통치','밀회','계승'][j]}')" class="${stage===j?'here':''}"><em>0${j+1}</em>${l}</button>`).join('')}</div>
 ${warn?'<div class="alert3">'+warn+jump3('결단하기',s.blood.crisis?'피의 왕좌':'암투')+'</div>':''}
 <div class="missions3"><article class="war3"><div class="eyeline">01　/　천하를 얻다</div>
 <h2>${c?names[c.owner]+' · '+c.name+' 원정':s.land===s.territories.length?'천하 통일':'국경이 평온합니다'}</h2>
 ${c?`<p>아군 <b>${num3(s.a)}</b>　 적군 <b>${num3(a.a)}</b></p><div class="force3"><i style="width:${100*s.a/Math.max(1,s.a+a.a)}%"></i></div>
 <div class="advice3">${order[1]}</div><div>${btn(order[0],order[2])}${jump3('목표 변경','지도')}</div>`:'<p>공격 가능한 국경이 없습니다. 동맹과 왕조 목표를 살펴보세요.</p>'+jump3('왕조 목표','제국의 시대')}
 </article>
 <article class="love3"><div class="eyeline">02　/　마음을 얻다</div>
 <h2>${prompt}</h2><p>${name}　·　${names[i]} ${q?' / '+q.city:''}</p>
 <div class="advice3">${q?(q.step===0?'“성문은 열었어요. 이제 이 도시의 운명을 들려주세요.”':q.step===1?'“내일도 그 약속을 믿어도 됩니까?”':q.promise?'결정까지 '+(q.due-s.t)+'계절. 자치를 지키며 답장을 기다립니다.':'새 질서를 협상하세요.'):p.married?'함께 후계자를 맞고 가문의 앞날을 정하세요.':'“경비가 바뀌는 시각, 홀로 와주세요.”'}</div>
 <div>${btn(q?'전후 회담':'밀서 열기','select3('+i+')')}${jump3('왕위 계승','계승')}</div>
 </article></div>
 <div class="recap3"><b>이번 계절</b><span>${dyn154Esc(s.log[0]||'')}</span>${s.actions?'<span>행동력 '+s.actions+'회 남음</span>':btn('행동력 회복 · 다음 계절','next()')}</div>
 <details class="walk3" ${s.t===0&&!s.territories.some(v=>v.occupied)?'open':''}><summary>첫 원정부터 왕위 계승까지</summary>
 <p>① 한 계절에 명령을 세 번 내릴 수 있습니다. 위의 추천 명령으로 군사를 모으고, 부족하면 <b>다음 계절</b>을 누르세요.</p>
 <p>② <b>출정 준비</b>에서 목표를 확인하고 출정하세요. 적 사기를 0으로 낮추거나 병력을 300명 미만으로 줄이면 승리합니다.</p>
 <p>③ 점령 후 <b>전후 회담</b>을 여세요. 자치를 지키면 마음을 열 기회가 생깁니다. 전쟁 없이도 외교로 만날 수 있습니다.</p>
 <p>④ <b>밀회</b>에서 대화하고 약속을 지키세요. 혼인한 뒤 후계자를 맞아 성년까지 키우면 다음 왕조로 이어집니다.</p></details>
 <h3>왕조의 목표 <small>하나를 이뤄도 계속 플레이할 수 있습니다.</small></h3>${rcProgress()}`
}
function overview3(){
 return '<div class="links3">'+jump3('농업·교역·징병','내정')+jump3('외교와 동맹','외교')+jump3('영토 관리','천하쟁패')+'</div>'
}
function heir3(){
 const m=desirePeople().findIndex(p=>p.married), who=m>=0?m:guideState().chosen;
 return `<div class="heir3"><div class="eyeline">제${s.fate.era}대　/　${Math.floor(s.fate.age)}세</div><h2>${s.blood.crisis?'왕위를 물려줄 때입니다':s.kids.length?'왕위를 이을 사람':m>=0?'후계자를 맞이하세요':'혼인으로 가문을 잇다'}</h2>
 <p>${s.kids.length?'교육은 성년 전까지, 후계자 지정은 18세부터 가능합니다. 군주가 60세 이상이고 성년 자녀가 있으면 계승 회의가 열립니다.':m>=0?'배우자와 만난 다음 계절부터 후계자를 맞을 수 있습니다.':'서로의 애정이 80, 신뢰가 75에 이르면 혼인을 제안할 수 있습니다.'}</p>
 ${btn('인연 만나기','select3('+who+')')}${jump3('왕조 연대기','왕조 연대기')}${jump3('왕조 목표','제국의 시대')}</div>${bloodPanel()}`
}

