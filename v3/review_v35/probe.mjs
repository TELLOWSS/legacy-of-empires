// Run with Node 24 in review/. Uses shipped engines. No boosts to AP, troops or relationships.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as S from '../src/engine/state.js';
import * as E from '../src/engine/economy.js';
import * as W from '../src/engine/combat.js';
import * as R from '../src/engine/relationship.js';
import * as D from '../src/engine/dynasty.js';
import {NATIONS} from '../src/data/world.js';
import {HEROINE_ARCS} from '../src/data/arcs.js';
import {DIFFICULTIES} from '../src/data/events.js';
import {getBanterScene} from '../src/data/heroines.js';
process.chdir(import.meta.dirname);
fs.mkdirSync('evidence',{recursive:true});
function seed(k){let a=k+79451; Math.random=()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296}}
const owned=s=>S.getOwnedCities(s,s.playerNation).length;
const targets=s=>S.getAttackableTargets(s,s.playerNation).map(x=>x.city).filter(c=>s.revealedRegions.includes(c.region));
const median=a=>{let b=a.slice().sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:null};
const save=(name,x)=>fs.writeFileSync('evidence/'+name+'.json',JSON.stringify(x,null,2));
function fight(s,id,policy=0){
  s.selectedCity=id;assert(W.startBattle(s,id).ok);
  while(s.battle){
    const b=s.battle;assert(b.round<26);
    const cmd=!b.ultUsed&&b.spirit>=100?'필살기':policy===2?'돌격':policy===0&&b.wall>40?'공성':b.prevCmd==='화살'?'우회':'화살';
    assert(W.executeTactic(s,cmd).ok);
  }
  return s.lastBattleReport;
}
const openings=[];
for(let d=0;d<4;d++)for(let n=0;n<10;n++){
  for(let city of targets(S.createInitialState(n,d))){
    for(let prep of [0,1])for(let policy of [0,1,2]){
      const row={d,n,city:city.name,prep,policy,trials:100,wins:0};
      for(let i=0;i<100;i++){
        seed((n*40+city.id)*100+i);
        const s=S.createInitialState(n,d);
        if(prep)assert(E.doRecruit(s).ok);
        if(fight(s,city.id,policy).win)row.wins++;
      }
      openings.push(row);
    }
  }
}
save('openings',openings);
console.log('openings',openings.length*100);
for(let d=0;d<4;d++)for(let prep of [0,1])console.log(DIFFICULTIES[d].name,prep,[0,1,2].map(p=>{
 const o=openings.filter(r=>r.d===d&&r.prep===prep&&r.policy===p);
 return [o.length, o.reduce((x,r)=>x+r.wins,0),o.filter(x=>!x.wins).length];}));
console.table(openings.filter(r=>r.d===1&&r.n===0&&r.policy===0));
function end(s,events=[]){
  assert(!s.modal);assert(E.nextSeason(s).ok);
  if(!s.modal)return;
  if(s.modal.type==='event'){
    const id=s.modal.eventId;events.push(id);
    assert(E.applySeasonEventChoice(s,id,id==='royal_banquet'?'store':'tax').ok);
  }else if(s.modal.type==='victory')s.modal=null;
  else if(s.modal.type==='coronation'||s.modal.type==='victory')s.modal=null;
  else throw Error(s.modal.type);
}
const campaigns=[];
for(let d=0;d<4;d++)for(let n=0;n<10;n++)for(let i=0;i<20;i++){
  seed(20000+n*100+i);const s=S.createInitialState(n,d);
  E.revealWestFrontier(s);
  const data={d,n,i,battles:0,win:0,at22:null,at40:null,at10Relics:null,repeatGeneral:0,repeatAudience:0};
  while(s.t<40&&owned(s)<40){
    if(s.food<1500) E.doFarm(s); else if(s.gold<480) E.doTrade(s); else E.doRecruit(s);
    const target=targets(s).sort((a,b)=>s.nations[a.owner].troops-s.nations[b.owner].troops||a.wall-b.wall||a.id-b.id)[0];
    if(target&&W.canStartBattle(s,target.id).ok){
      data.battles++;
      if(fight(s,target.id).win){
        data.win++;
        if(s.modal?.type==='gate_choice') W.resolveGateChoice(s,'negotiate');
        if(s.modal?.type==='capture'){
          if(s.heroines[target.origin].memories.length)data.repeatAudience++;
          R.resolveCapturePact(s,s.modal.heroineId,'honor');
        }else if(s.modal?.type==='capture_reunion'){
          s.modal=s.pendingGeneral?{type:'general_fate',general:s.pendingGeneral,heroineId:s.selectedHeroine}:{type:'unbox',relicId:s.pendingLoot.id,heroineId:s.selectedHeroine};
          if(!s.pendingGeneral)s.pendingLoot=null;
        }
        if(s.pendingGeneral){
          if(s.recruitedGenerals.includes(s.pendingGeneral.name))data.repeatGeneral++;
          W.resolveGeneralFate(s,'recruit');
        }
        if(s.modal?.type==='unbox'){s.modal=null;s.activeTab='map';}
        else {s.modal=null;s.activeTab='map';}
      }
    }
    end(s);
    if(s.awards.includes(0))data.at22??=s.t;
    if(s.awards.includes(4))data.at10Relics??=s.t;
    if(owned(s)===40)data.at40=s.t;
  }
  campaigns.push({...data,final:owned(s),gold:s.gold,food:s.food});
}
save('campaigns',campaigns);
for(let d=0;d<4;d++){
  const rows=campaigns.filter(x=>x.d===d);
  console.log('campaign',d, ['at10Relics','at22','at40','win','repeatGeneral','repeatAudience','final'].map(k=>[k,rows.filter(x=>x[k]).length,median(rows.map(x=>x[k]).filter(z=>z!==null))]));
}
const passive=[];
for(let d=0;d<4;d++)for(let n=0;n<10;n++)for(let i=0;i<10;i++){
  seed(40000+n*100+i);const s=S.createInitialState(n,d);let min=4,events=[],golden=null;
  while(s.t<80){
    end(s,events);min=Math.min(min,owned(s));
    if(s.awards.includes(1)) golden??=s.t;
  }
  passive.push({d,n,i,min,final:owned(s),events:events.length,kinds:new Set(events).size,golden,gold:s.gold,food:s.food,troops:s.nations[n].troops});
}
save('passive',passive);
console.log('passive',passive.filter(x=>x.min===4).length,passive.filter(x=>x.golden).length,passive.filter(x=>x.kinds===2).length);
function chat(s,id,pick='a'){
  assert(R.talkHeroine(s,id).ok);R.resolveBanterChoice(s,id,'talk',pick);s.modal=null;
}
const social=[];
for(let n=0;n<10;n++){
  seed(50000+n);const s=S.createInitialState(n,1);let envoy=0,talks=[];
  while(s.t<32&&!s.awards.includes(2)){
    for(let j=0;j<2;j++){
      const next=s.heroines.find(h=>!h.open&&s.nations[h.origin].alive);
      if(s.heroines.filter(h=>h.open).length>=5||!next||!E.doEnvoy(s,next.origin).ok)break;envoy++;
    }
    const h=s.heroines.find(h=>h.open&&!h.lover);
    if(h){chat(s,h.id);talks.push(h.name);}
    end(s);
  }
  social.push({n,envoy,talks,t:s.t,won:s.awards.includes(2),cities:owned(s),heat:s.scandalHeat,jealousy:s.heroines.map(h=>h.jealousy),night:s.gallery.nightCgs});
}
save('social',social);console.log('social',social.map(x=>[x.n,x.t,x.won,x.envoy]));
seed(906);const s=S.createInitialState(0,1);
function arc(pick){assert(R.startHeroineArc(s,0).ok);R.resolveHeroineArc(s,0,pick);s.modal=null;}
chat(s,0);end(s);arc('b');end(s);arc('a');end(s);
assert(R.conceiveHeir(s,0).ok);s.modal=null;const born=s.t;
let at12,at18;
while(s.kids[0].age<18){
  end(s);
  if(s.kids[0].age===12){at12=s.t;assert(D.appointHeir(s,1).ok)}
}
at18=s.t;assert(D.triggerManualSuccession(s).ok);assert(D.executeSuccession(s,'peace',1,null).ok);
const dynasty={born,at12,at18,era:s.era,newHeroine:s.heroines[0],newRuler:s.ruler,arc:R.startHeroineArc(s,0),uniqueArcIds:Object.keys(HEROINE_ARCS),talk:getBanterScene(0).talk.setting};
save('dynasty',dynasty);console.log(dynasty);
// Combine both routes. First child via Seoyeon's story, other lovers via talk. No resource injection.
const combined=[];
for(let i=0;i<20;i++){
 seed(63000+i);
 const s=S.createInitialState(0,1);E.revealWestFrontier(s);const milestones={},events=[],timeline=[];let talks=0,scandals=0;
 while(s.t<165&&s.awards.length<5){
  const row={t:s.t,era:s.era};
  if(owned(s)<40){
   assert(E.doRecruit(s).ok);
   const c=targets(s).sort((a,b)=>s.nations[a.owner].troops-s.nations[b.owner].troops||a.wall-b.wall||a.id-b.id)[0];
   assert(fight(s,c.id).win);row.city=c.name;
   R.resolveCapturePact(s,s.modal.heroineId,'honor');W.resolveGeneralFate(s,'recruit');s.modal=null;s.activeTab='map';
  }
  const h=s.heroines[0];
  if(!s.kids.length){
   if(h.married){assert(R.conceiveHeir(s,0).ok);s.modal=null;row.night='birth';milestones['birth'+s.era]=s.t;}
   else if(h.lover&&s.era>1){assert(R.marryHeroine(s,0).ok);s.modal=null;row.night='marry'}
   else if(s.t===1||s.t===2){assert(R.startHeroineArc(s,0).ok);R.resolveHeroineArc(s,0,s.t===1?'b':'a');s.modal=null;row.night='act'+h.act}
   else{chat(s,0);talks++;row.night='talk0'}
  }else if(!s.awards.includes(2)){
   const a=s.heroines.find(x=>x.open&&!x.lover);if(a){chat(s,a.id);talks++;row.night='talk'+a.id}
  }
  if(s.kids[0]?.age>=18){assert(D.triggerManualSuccession(s).ok);assert(D.executeSuccession(s,'peace',s.kids[0].id,null).ok);milestones['era'+s.era]=s.t;}
  row.owned=owned(s);
  assert(E.nextSeason(s).ok);
  if(s.modal?.type==='event'){let id=s.modal.eventId;events.push(id);E.applySeasonEventChoice(s,id,id==='royal_banquet'?'store':'tax');}
  if(s.modal?.type==='scandal'){scandals++;R.resolveScandal(s,s.modal.data,'command')}
  if(s.modal?.type==='victory')s.modal=null;
  assert(!s.modal);
  for(let a of s.awards)milestones['award'+a]??=s.t;
  if(owned(s)===40)milestones.allCities??=s.t;
  timeline.push(row);
 }
 combined.push({i,milestones,scandals,talks,events:events.length,noCityOrNight:timeline.filter(r=>!r.city&&!r.night).length,...i===0?{timeline}:{}});
}
save('combined',combined);
console.log('combined',combined[1],new Set(combined.map(c=>c.milestones.era3)));
const saveDB=new Map();globalThis.localStorage={getItem:k=>saveDB.get(k)??null,setItem:(k,v)=>saveDB.set(k,v)};
const test=S.createInitialState(0,1);S.autoSave(test);E.doRecruit(test);
const db={autoAfterRecruit:S.loadFromKey(S.AUTOSAVE_KEY).nations[0].troops,actual:test.nations[0].troops};
for(let i=0;i<3;i++)S.saveToSlot(test,i);
db.list=S.listSaves();db.direct=[S.AUTOSAVE_KEY,...S.SLOT_KEYS].map(k=>S.loadFromKey(k).nations[0].troops);
save('save-test',db);console.log(db);

