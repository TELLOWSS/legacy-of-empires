// Reproducible watch/iron endurance test. Run from any directory with Node 22+.
import { createInitialState } from './src/engine/state.js';
import { stepAutopilot } from './src/engine/autoPilot.js';
import assert from 'node:assert/strict';

const seasons = 120;
function run(nation, difficulty, trial) {
  let seed = 360000 + difficulty * 1000 + nation * 10 + trial;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const s = createInitialState(nation, difficulty);
  Object.assign(s.autopilot, { mode: 'watch', crisis: 'iron' });
  let wins = 0, losses = 0, sieges = 0, rereads = 0, empty = 0, streak = 0, longest = 0, ticks = 0, reason = '';
  // Finish settlement, including any invasion issued at the last boundary.
  while (s.t < seasons || s.modal || s.battle) {
    if (s.ended) break;
    const before = s.t;
    const defending = s.battle?.isDefense;
    const siege = s.modal?.type === 'incoming_siege';
    const r = stepAutopilot(s);
    if (siege) { sieges++; assert.equal(s.battle?.isDefense, true, 'iron must fight'); }
    if (defending && !s.battle) {
      assert.equal(s.lastBattleReport?.isDefense, true);
      if (s.lastBattleReport.win) wins++; else losses++;
    }
    if (s.modal?.reRead) rereads++;
    for (const x of [s.gold, s.food, s.nations[nation].troops, s.dayAP, s.nightAP]) assert.ok(Number.isFinite(x) && x >= 0);
    if (before !== s.t) {
      ticks = 0;
      if (s.gold === 0 && s.food === 0) { empty++; longest = Math.max(longest, ++streak); }
      else streak = 0;
    }
    if (!r.acted || r.paused || ++ticks > 128) { reason = r.reason || 'no progress'; break; }
  }
  return { wins, losses, sieges, rereads, empty, longest, reached: s.t, ended: s.ended, reason };
}
const rand = Math.random;
const results = [];
try {
  for (let d=0; d<4; d++) {
    const row = { difficulty:d, runs:0, completed:0, ended:0, stalled:0, wins:0, losses:0, sieges:0, rereads:0, empty:0, longest:0, reasons:{} };
    for (let n=0; n<10; n++) for (let i=0; i<10; i++) {
      const r = run(n,d,i);
      row.runs++;
      for (const k of ['wins','losses','sieges','rereads','empty']) row[k] += r[k];
      row.longest = Math.max(row.longest, r.longest);
      if (r.reason) { row.stalled++; row.reasons[r.reason] = (row.reasons[r.reason] || 0)+1; }
      else if (r.ended) row.ended++;
      else if (r.reached === seasons) row.completed++;
    }
    results.push(row);
  }
} finally { Math.random = rand; }
const total = Object.fromEntries(['runs','completed','ended','stalled','wins','losses','sieges','rereads','empty'].map(k=>[k,results.reduce((a,r)=>a+r[k],0)]));
for (const row of [...results,total]) row.defWR = row.wins+row.losses ? +(100*row.wins/(row.wins+row.losses)).toFixed(2) : null;
console.log(JSON.stringify({seasons, results,total}, null, 2));
assert.equal(total.stalled,0);
assert.equal(total.sieges,total.wins+total.losses);
assert.ok(total.sieges>0);
assert.equal(total.completed+total.ended,400);
assert.equal(total.rereads,0);
assert.equal(total.empty,0, 'gold and food exhausted simultaneously at season start');
