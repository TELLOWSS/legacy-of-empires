from pathlib import Path
import hashlib,base64
folder=Path(__file__).resolve().parent
base=folder.parent/'제국의혈통_RC2.html'
def read(p):return (folder/p).read_text('utf-8-sig')
assert hashlib.sha256(base.read_bytes()).hexdigest()=='6f5802e134964d43df33da6067da1814307a975dd1206dd30df4d6f3cc9fc23e'
h=base.read_text('utf8')
def sub(a,b):
 global h
 assert h.count(a)==1,(h.count(a),a)
 h=h.replace(a,b)
def embed(name):
 return 'data:image/webp;base64,'+base64.b64encode((folder/'art'/(name+'.webp')).read_bytes()).decode()
css=read('court.css').replace('@NIGHT@',embed('night')).replace('@WAR@',embed('war'))
sub('</style><main>','</style><style>'+css+'</style><main>')
sub('var launch170;', 'var launch170=0;')
sub('V0.99-RC2','V0.99-RC3')
sub('THRONE & DESIRE &nbsp; · &nbsp; RC2','THRONE & DESIRE &nbsp; · &nbsp; RC3')
sub('왕좌를 넘어, 왕조를 남겨라.','성문을 열고, 마음을 얻고, 왕조를 잇다.')
sub('<section id="choose200" class="choose200">','<section id="choose200" class="choose200"><div class="start3"><strong>처음이라면 고려 · 초보로 시작하세요.</strong> 군사를 모아 첫 성을 차지하고, 전후 회담에서 새 인연을 만나세요. <small>성인 취향의 궁중 로맨스와 권력 다툼을 담은 가상 역사입니다.</small></div>')
sub("person=i;court176Selected=legend164Person=i;court176Mode=0;tab='제국 운영';","person=i;court176Selected=legend164Person=i;court176Mode=0;tab='군주의 길';")
sub("tab=s.battle?'전쟁':'제국 운영';","tab=s.battle?'전쟁':'군주의 길';")
sub('rcSafe(v);','rcSafe(v);valid3(v);')
sub('${groupedNav()}','${rail3()}')
sub('<h2>${tab}</h2>', '<h2>${display3(tab)}</h2>')
sub("let html=rcTop();", """let html=rcTop();guideState();
if(tab==='군주의 길')html+=home3();
if(tab==='전체 명령')html+=directory3();
if(tab==='밀회')html+=salon3();
if(tab==='계승')html+=heir3();
if(tab==='내정')html+='<div class="links3">'+jump3('세율과 결산','제국 운영')+jump3('외교','외교')+jump3('도시 관리','천하쟁패')+'</div>';
if(tab==='외교'&&!b&&s.p[target].open&&!s.blood.regency)html+=btn(who3(target)+' 만나기','select3('+target+')');
if(tab==='지도')html+='<p class="hint3">도시를 눌러 전쟁을 준비하거나 사절을 보내세요. 굵은 금테는 아군입니다.</p>';
if(tab==='전쟁'&&!b&&!s.war.report)html+='<div class="links3">'+jump3('지도에서 목표 지정','지도')+jump3('병력 보충','내정')+jump3('외교','외교')+'</div>';
if(tab==='전쟁'&&b)html+='<div class="tip3">'+(b.supply<=22?'보급이 떨어지고 있습니다. 식량 300으로 보급을 회복하세요.':b.wall>0?'성벽이 남아 있습니다. 공성으로 성벽을 깎거나 정면 공격으로 적 병력을 줄이세요.':'성벽이 없습니다. 병종과 지형에 맞춰 공격하세요.')+'</div>';
if(tab==='정복 통치'&&openCase3())html+=btn('전후 회담으로','select3('+openCase3().nation+')');
""")
sub("if(tab==='제국 운영')html+=rcOverview()", "if(tab==='제국 운영')html+=overview3()+rcOverview()")
sub("html+='</section><section><h3>세계 정세</h3>", "html+='</section><details class=\"tail3\"><summary>세계 정세와 사건 기록</summary><section><h3>세계 정세</h3>")
sub("html+'</div></div>'","html+'</details></div></div>'")
sub("btn('정복 통치로',\"go155('정복 통치')\")","(openCase3(r.target)?btn(who3(r.target)+'와 전후 회담','select3('+r.target+')'):'')+btn('정복 통치로',\"go155('정복 통치')\")")
sub('desire144Capture(city,b.target);','desire144Capture(city,b.target);guideState().chosen=b.target;')
sub("if(tab==='궁중')html+=royalProfile132()", "if(tab==='궁중')html+=btn('밀서 열기','select3('+person+')')+royalProfile132()")
sub("function rcAim(i){s.dom.selected=i;", "function rcAim(i){if(s.battle||!possible3(s.territories[i]))return;s.dom.selected=i;")
sub("function audioScene135(){return !s?'title':s.battle?'battle':/왕실|", "function audioScene135(){return !s?'title':s.battle?'battle':/밀회|왕실|")
sub("function rcRender(){",read("road.js")+"\n"+read("letters.js")+"\nfunction rcRender(){")
sub("if(changed){\n   window.scrollTo(0,0);","if(changed){\n   document.getElementById('notice').textContent='';window.scrollTo(0,0);")
out=folder.parent/'제국의혈통_RC3.html'
out.write_text(h,encoding='utf8')
print(len(h),hashlib.sha256(out.read_bytes()).hexdigest())

