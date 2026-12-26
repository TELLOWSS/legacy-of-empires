// The campaign owns the outcome. This view owns only the brief transition and can be discarded at any time.
import { HEROINES, getBanterScene } from '../data/heroines.js';
import { sound } from '../engine/audio.js';
import { esc } from '../engine/state.js';
import { ico } from './icons.js';

function animateGate(canvas, image, entry) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const collapse = entry === 'breach';
  const force = entry === 'force';
  // Coordinates are in the original fortress artwork. Each displaced stone has its own impulse and spin.
  const blocks = [];
  const left = collapse ? 174 : 210, right = 520 - left, top = collapse ? 123 : 235;
  for (let y = top; y < 348; y += 19) {
    let x = left;
    while (x < right) {
      const w = Math.min(right - x, 20 + Math.floor(Math.random() * 21));
      const dir = (x + w / 2 - 260) / 85;
      blocks.push({x, y, w, h: Math.min(19,348-y), delay: Math.abs(dir)*0.13 + Math.random()*0.08,
        chip: 0.08 + Math.random()*0.24,
        vx: dir * 132 + Math.random()*64-32, vy: -50 - Math.random()*115, spin: Math.random()*8-4});
      x += w;
    }
  }
  const sparks = Array.from({length:100}, () => ({
    x: 210 + Math.random()*100, y: 205 + Math.random()*78, vx: Math.random()*420-210,
    vy: -Math.random()*300, radius: 0.5 + Math.random()*1.7,
  }));
  let frame;
  const start = performance.now();
  const paint = now => {
    const t = (now-start)/1000 - 0.33;
    if (image.naturalWidth) {
      ctx.setTransform(2,0,0,2,0,0);
      ctx.clearRect(0,0,780,400);
      const shake = t > 0 && (collapse || force) ? 5 * Math.exp(-6*t) : 0;
      ctx.translate(130+Math.sin(79*t)*shake, Math.cos(54*t)*shake);
      const draw = (x,y,w,h,dx=x,dy=y) => ctx.drawImage(image,x,y,w,h,dx,dy,w,h);
      draw(0,0,520,top);
      draw(0,top,left,350-top);
      draw(right,top,left,350-top);
      if (t <= 0) draw(left,top,right-left,350-top);
      else if (collapse || force) {
        for (const b of blocks) {
          const dt = Math.max(0,t-b.delay);
          const y = b.y + b.h/2 + b.vy*dt + 470*dt*dt;
          if (y > 397) continue;
          ctx.save();
          ctx.translate(b.x + b.w/2 + b.vx*dt, y);
          ctx.rotate(b.spin*dt);
          if (dt > 0.02) {
            const w = b.w/2, h = b.h/2, c = b.chip;
            ctx.beginPath();
            ctx.moveTo(-w,-h+c*h);
            ctx.lineTo(w*(1-c),-h);
            ctx.lineTo(w,-h/2);
            ctx.lineTo(w*(1-c/2),h);
            ctx.lineTo(-w*(1-c),h*(1-c));
            ctx.lineTo(-w,0);
            ctx.closePath();
            ctx.fillStyle = '#34261a';
            ctx.translate(0,2);
            ctx.fill();
            ctx.translate(0,-2);
            ctx.clip();
          }
          draw(b.x,b.y,b.w,b.h,-b.w/2,-b.h/2);
          ctx.restore();
        }
        // Suspended dust rolls out along the ground behind the glowing fragments.
        for (let i=0; i<13; i++) {
          const x=260+(i-6)*(9+15*t), y=325-70*t-24*Math.sin(i*7);
          const cloud = ctx.createRadialGradient(x,y,0,x,y,25+60*t);
          cloud.addColorStop(0,'rgba(206,168,119,' + Math.max(0,Math.sin(Math.min(1,t/1.5)*Math.PI)*0.47) + ')');
          cloud.addColorStop(1,'rgba(116,85,59,0)');
          ctx.fillStyle = cloud;
          ctx.fillRect(x-165,y-165,330,330);
        }
        ctx.globalCompositeOperation = 'lighter';
        for (const p of sparks) {
          const x = p.x+p.vx*t, y = p.y+p.vy*t+190*t*t;
          ctx.fillStyle = 'rgba(255,151,58,' + Math.max(0,1-t) + ')';
          ctx.fillRect(x,y,p.radius,p.radius*2);
        }
        ctx.globalCompositeOperation = 'source-over';
      } else {
        // Raise the portcullis intact for an orderly surrender.
        const lift = Math.min(112, Math.round(112 * Math.min(1,t/0.92)**1.6));
        draw(left,top+lift,right-left,350-top-lift,left,top);
      }
    }
    if (t < 2.2) frame = requestAnimationFrame(paint);
  };
  frame = requestAnimationFrame(paint);
  return () => cancelAnimationFrame(frame);
}

export function showConquest(root, s, m, preview, onReady, onExit) {
  const h = HEROINES[m.heroineId], city = s.cities[m.cityId];
  const mode = m.entry || 'open';
  const caption = {breach:'성벽 붕괴', force:'성문 돌파', negotiate:'협상 입성', open:'수비대 항복'}[mode];
  const assets = window.ASSETS;
  const recorded = 'h' + h.id + '_captured';
  // Yeonhwa's verified line addresses the disarmed ruler. Keep her original warning for the decision.
  const disarmed = h.id === 2 && !window.BLOODLINE_AUDIO?.[recorded] && !!window.BLOODLINE_AUDIO?.h2_talk;
  const key = disarmed ? 'h2_talk' : recorded;
  const quote = disarmed ? getBanterScene(h.id).talk.prompt : h.firstCaptured;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wall = new Image();
  wall.src = assets.bg.fortressWall;
  sound.syncCue('');
  sound.stopVoice();
  sound.setScene('silence');
  if (sound.ctx && sound.enabled && window.BLOODLINE_AUDIO?.[key]) sound.clip(key).catch(() => {});
  root.innerHTML = `
    <section class="conquest" role="dialog" aria-modal="true" aria-labelledby="fall-city" data-phase="impact" data-entry="${esc(mode)}">
      <div class="fall-land" style="background-image:url('${assets.bg.war}')"></div>
      <div class="fall-breach" aria-hidden="true">
        <canvas width="1560" height="800"></canvas>
        <div class="fall-dust"></div>
      </div>
      <div class="fall-victory">
        <span>${esc(caption)} &nbsp; ◆ &nbsp; ${esc(city.name)}</span>
        <strong>${esc(city.name)} 함락</strong>
        <small>${preview ? '회상 · 고려군의 승리' : '전리품  +' + Number(m.lootGold).toLocaleString() + '금' + (m.foeDestroyed ? '　·　적국 멸망' : '')}</small>
      </div>
      <div class="fall-meeting" inert>
        <div class="fall-portrait"><img src="${assets.heroines[h.id]}" alt="${esc(h.name)}"></div>
        <article>
          <div class="fall-eyebrow" id="fall-city">${ico('battle',16)} ${esc(city.name)} 함락　/　${preview ? '장면 미리보기' : '금 +' + Number(m.lootGold).toLocaleString()}</div>
          <h2>${esc(h.name)}<small>${esc(h.title)}</small></h2>
          ${disarmed ? '<p class="fall-setting">두 사람은 검을 내려놓고 마주 앉았다.</p>' : ''}
          <blockquote aria-live="polite"></blockquote>
          <div class="fall-decisions" inert>
            ${disarmed ? `<p class="fall-warning">${esc(h.firstCaptured)}</p>` : ''}
            ${preview ? '<button class="btn gold" data-fall="exit">서고로 돌아가기</button>' : `
              <div class="fall-options">
                <button class="choice-btn" data-act="capture-pact" data-hid="${h.id}" data-choice="brutal"><strong>군정으로 제압한다　+600금</strong><span>경계 +24 · 신뢰 −16 · 욕망 +8</span></button>
                <button class="choice-btn" data-act="capture-pact" data-hid="${h.id}" data-choice="bargain"><strong>가문 인장으로 밀약한다　+250금</strong><span>욕망 +16 · 신뢰 +10 · 경계 −10</span></button>
                <button class="choice-btn gold-edge" data-act="capture-pact" data-hid="${h.id}" data-choice="honor"><strong>명예를 지켜 준다　−300금</strong><span>신뢰 +22 · 경계 −22 · 충성 +22</span></button>
              </div>`}
          </div>
        </article>
      </div>
      <div class="fall-tools">
        <button class="btn ghost sm" data-fall="mute"></button>
        <button class="btn ghost sm" data-fall="skip">연출 건너뛰기</button>
      </div>
    </section>`;
  const stage = root.querySelector('.conquest');
  const find = sel => stage.querySelector(sel);
  const timers = new Set();
  let disposed = false, unlocked = false;
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms);
    timers.add(id);
  };
  const stopGate = reduced ? () => {} : animateGate(find('canvas'), wall, mode);
  const mute = find('[data-fall="mute"]'), skip = find('[data-fall="skip"]');
  function updateMute() {
    mute.textContent = sound.enabled ? '음소거' : '소리 켜기';
  }
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    stage.dataset.phase = 'choose';
    find('.fall-decisions').inert = false;
    skip.hidden = true;
    if (document.activeElement === skip) find('.fall-decisions button').focus({preventScroll:true});
  }
  function reveal() {
    stopGate();
    stage.dataset.phase = 'speak';
    find('.fall-meeting').inert = false;
    find('blockquote').textContent = quote;
    // Leave the opening words exposed, then let the court theme enter under the dialogue.
    later(1300, () => sound.setScene('court'));
    later(reduced ? 0 : 1150, unlock);
    sound.playClip(key).then(seconds => {
      if (!disposed && !preview) later(Math.max(3400, (seconds || 0) * 1000 + 350), waitForSpeech);
    });
  }
  function waitForSpeech() {
    if (sound.voiceAudio?.key === key || document.hidden) later(250, waitForSpeech);
    else onReady();
  }
  function skipIntro() {
    if (unlocked) return;
    if (stage.dataset.phase === 'impact') {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      reveal();
    }
    stage.classList.add('instant');
    unlock();
  }
  function toggleMute() {
    sound.setEnabled(!sound.enabled);
    updateMute();
  }
  updateMute();
  mute.onclick = toggleMute;
  skip.onclick = skipIntro;
  if (preview) find('[data-fall="exit"]').onclick = onExit;
  if (reduced) reveal();
  else {
    later(330, () => sound.sfx(mode === 'breach' || mode === 'force' ? 'breach' : 'gate'));
    later(2480, reveal);
  }
  return {
    modal: m, preview, skipIntro, toggleMute,
    dispose() {
      disposed = true;
      for (const id of timers) clearTimeout(id);
      stopGate();
      sound.stopVoice();
    },
  };
}
