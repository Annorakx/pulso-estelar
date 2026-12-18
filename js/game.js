let G = null;
const PARTICLES = [];

// Paletas de escenarios que rotan cada 8 compases
const SCENES = [
  { name: 'Planeta Rosado',  sky: '#2A0F4A', planet: '#7bdff2', ring: '#FFD23F', ground: '#F7A8C4', crater: '#e48aab' },
  { name: 'Planeta Azul',    sky: '#102542', planet: '#FFD23F', ring: '#F7A8C4', ground: '#62b6cb', crater: '#3f8ea1' },
  { name: 'Planeta Dorado',  sky: '#32174D', planet: '#ff6b6b', ring: '#7bdff2', ground: '#f4a261', crater: '#d47f3d' },
  { name: 'Nebulosa Verde',  sky: '#163020', planet: '#c77dff', ring: '#FFD23F', ground: '#7ed957', crater: '#5bb336' }
];

const MAX_LIVES = 3;

function getBest() {
  try { return +(localStorage.getItem('pulso-estelar-best') || 0); } catch (e) { return 0; }
}
function saveBest(val) {
  try { localStorage.setItem('pulso-estelar-best', String(val)); } catch (e) {}
}

function spawnBurst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 60 + Math.random() * 110;
    PARTICLES.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      r: 3 + Math.random() * 4,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
      color
    });
  }
}

function updateHud() {
  if (!G) return;
  const comboTxt = G.combo >= 2 ? ` · x${G.combo}` : '';
  if (G.practice) {
    $('tag').textContent = `PRÁCTICA · ${G.score} pts${comboTxt}`;
  } else {
    const hearts = '♥'.repeat(Math.max(0, G.lives)) + '♡'.repeat(Math.max(0, MAX_LIVES - G.lives));
    $('tag').textContent = `${G.score} pts${comboTxt} · ${hearts}`;
  }
}

// Genera el siguiente compás (audio, cues y objetivos) justo a tiempo
function scheduleMeasure(m) {
  const { beat, T0, practice } = G;
  const base = T0 + (m + 1) * 4 * beat;
  const notes = [55, 55, 65.4, 49];
  const noteBase = notes[m % 4];

  // Batería y bajo del compás (4 tiempos)
  for (let i = 0; i < 4; i++) {
    const t = base + i * beat;
    kick(t);
    hat(t + beat / 2);
    if (i % 2 === 0) bass(t, noteBase * (i === 2 ? 1.5 : 1), beat * 0.9);
  }

  // Cada 8 compases activos (0..7 activos, 8 descanso, etc.)
  const isRest = !practice && ((m + 1) % 9 === 0);

  if (isRest) {
    G.restMeasures.add(m);
    G.subs.push({
      t: base,
      who: 'ZIB',
      txt: '¡Descanso! Cambiamos de planeta.',
      snd: '[♪ pausa musical]'
    });
    return;
  }

  const playedIdx = m - Math.floor((m + 1) / 9);
  const dbl = !practice && (playedIdx % 4 === 3);

  G.cues.push({ t: base, txt: '1', m }, { t: base + beat, txt: '2', m });
  blip(base, 880);
  blip(base + beat, 880);

  const tg = [base + 2 * beat];
  if (dbl) tg.push(base + 3 * beat);
  tg.forEach((tt, i) => {
    G.cues.push({ t: tt, txt: '¡YA!', m, big: true, i });
    G.targets.push({ t: tt, th: tt - beat, m, j: null, jt: 0 });
    fiu(tt - beat, beat * 0.85);
  });

  G.subs.push({ t: base, who: 'ZIB', txt: '¡Uno!', snd: '' });
  G.subs.push({
    t: base + beat,
    who: 'ZIB',
    txt: dbl ? '¡Dos! ¡Van dos discos!' : '¡Dos!',
    snd: '[♪ «¡fiu!» el disco vuela]'
  });
}

function start(practice) {
  initAudio().then(() => {
    if (run) { try { run.disconnect(); } catch (e) {} }
    run = ac.createGain();
    run.connect(master);

    PARTICLES.length = 0;
    const beat = 60 / BPM[S.speed];
    const T0 = ac.currentTime + 0.4;

    // Compás 0: conteo inicial
    const notes = [55, 55, 65.4, 49];
    for (let b = 0; b < 4; b++) {
      const t = T0 + b * beat;
      kick(t);
      hat(t + beat / 2);
      if (b % 2 === 0) bass(t, notes[0] * (b === 2 ? 1.5 : 1), beat * 0.9);
      blip(t, b === 3 ? 1320 : 660);
    }

    G = {
      practice,
      beat,
      T0,
      targets: [],
      cues: [],
      subs: [{ t: T0, who: 'BIT', txt: '¡Prepárate! Toca cuando veas ¡YA!', snd: '' }],
      restMeasures: new Set(),
      scheduledUpTo: -1,
      score: 0,
      combo: 0,
      lives: MAX_LIVES,
      sceneIdx: 0,
      lastRestM: -1,
      lastB: -1,
      fb: null,
      hitT: -9,
      missT: -9,
      shown: null,
      done: false
    };

    for (let m = 0; m < 3; m++) {
      scheduleMeasure(m);
      G.scheduledUpTo = m;
    }

    updateHud();
    $('help').classList.toggle('hide', !practice);
    cv.setAttribute('aria-label', 'Zib, un alien verde, cuenta uno, dos y lanza un disco hacia el puesto de DJ de Bit, el robot.');
    show('hud');
    resize();
    $('sr').textContent = practice ? 'Práctica: toca cuando veas ¡YA!' : 'Comienza el modo infinito. Tienes 3 vidas.';
  });
}

function judge(tg, res, now) {
  tg.j = res;
  tg.jt = now;
  G.fb = { res, t: now };

  if (res === 'fallo') {
    G.missT = now;
    G.combo = 0;
    bonk(ac.currentTime);
    if (!G.practice) G.lives--;
    G.subs.push({ t: now, who: 'BIT', txt: '¡Uy! Se me fue.', snd: '[♪ «bonk»]' });
    updateHud();

    if (!G.practice && G.lives <= 0) {
      G.done = true;
      setTimeout(finish, 450);
    }
  } else {
    G.hitT = now;
    G.combo++;
    scratch(ac.currentTime);
    const pts = res === 'bien' ? 100 : 50;
    G.score += pts;
    spawnBurst(P2[0], P2[1] - 4, res === 'bien' ? '#FFD23F' : '#7bdff2', res === 'bien' ? 14 : 8);
    G.subs.push({
      t: now,
      who: 'BIT',
      txt: res === 'bien' ? `¡Atrapado! (+${pts})` : (tg.d < 0 ? `¡Casi! Te adelantaste (+${pts})` : `¡Casi! Llegaste tarde (+${pts})`),
      snd: '[♪ «scratch» de tornamesa]'
    });
    updateHud();
  }

  if (S.vib && navigator.vibrate && res !== 'fallo') navigator.vibrate(60);
  $('sr').textContent = res === 'bien' ? 'Bien' : res === 'casi' ? 'Casi' : 'Fallo';
}

let lastTap = 0;
function tap() {
  if (!G || screen !== 'hud' || G.done) return;
  if (performance.now() - lastTap < 60) return;
  lastTap = performance.now();
  const now = ac.currentTime, adj = now - S.off / 1000;
  $('tap').classList.add('hit');
  setTimeout(() => $('tap').classList.remove('hit'), 90);
  let best = null, bd = 9;
  for (const tg of G.targets) {
    if (tg.j) continue;
    const d = adj - tg.t;
    if (Math.abs(d) < Math.abs(bd)) { bd = d; best = tg; }
  }
  if (best && Math.abs(bd) <= 0.2) {
    best.d = bd;
    judge(best, Math.abs(bd) <= 0.08 ? 'bien' : 'casi', now);
  } else {
    swish(now);
    G.swT = now;
  }
}

function pause() { if (!G || screen !== 'hud' || G.done) return; ac.suspend(); show('pause'); }
function resume() { show('hud'); ac.resume(); }
function quit() { if (run) { try { run.disconnect(); } catch (e) {} } G = null; if (ac) ac.resume(); show('menu'); }

$('playBtn').onclick = () => start(false);
$('pracBtn').onclick = () => start(true);
$('pauseBtn').onclick = pause;
$('resBtn').onclick = resume;
$('rstBtn').onclick = () => { const p = G && G.practice; ac.resume(); start(p); };
$('menuBtn').onclick = $('rMenuBtn').onclick = quit;
$('againBtn').onclick = () => start(G ? G.practice : false);
$('r2Btn').onclick = () => start(false);
$('tap').addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
$('tap').addEventListener('click', e => { if (e.detail === 0) tap(); });
cv.addEventListener('pointerdown', () => { if (screen === 'hud') tap(); });
$('subs').addEventListener('pointerdown', () => { if (screen === 'hud') tap(); });

addEventListener('keydown', e => {
  if (screen === 'hud') {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); return; }
    if (e.key === 'Tab') return;
    if (document.activeElement === $('pauseBtn') && (e.key === 'Enter' || e.key === ' ')) return;
    if (!e.repeat) { e.preventDefault(); tap(); }
  } else if (screen === 'pause' && e.key === 'Escape') {
    resume();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

function finish() {
  if (!G) return;
  G.done = true;
  if (run) { try { run.disconnect(); } catch (e) {} }

  const b = G.targets.filter(t => t.j === 'bien').length;
  const c = G.targets.filter(t => t.j === 'casi').length;
  const f = G.targets.filter(t => t.j === 'fallo').length;

  $('sB').textContent = '✔ Bien: ' + b;
  $('sC').textContent = '≈ Casi: ' + c;
  $('sF').textContent = '✕ Fallos: ' + f;

  const prevBest = getBest();
  const isNew = !G.practice && G.score > prevBest;
  if (isNew) saveBest(G.score);

  $('rT').textContent = G.practice ? 'Práctica terminada' : '¡Fin del juego!';
  $('rMsg').textContent = `Puntaje final: ${G.score} pts`;
  $('rBest').textContent = G.practice ? '' : (isNew ? `★ ¡Nuevo récord: ${G.score} pts!` : `Récord: ${prevBest} pts`);
  $('againBtn').textContent = G.practice ? '↺ REPETIR PRÁCTICA' : '↺ JUGAR OTRA VEZ';
  $('r2Btn').classList.toggle('hide', !G.practice);

  show('result');
  $('sr').textContent = `${$('rT').textContent}. ${$('rMsg').textContent}. ${$('sB').textContent}, ${$('sC').textContent}, ${$('sF').textContent}`;
}

/* ---------- dibujo ---------- */
const P0 = [156, 198], P1 = [285, 22], P2 = [412, 222];
const qb = u => [
  (1 - u) ** 2 * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0],
  (1 - u) ** 2 * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1]
];
function rr(x, y, w, h, r) { cx.beginPath(); cx.roundRect(x, y, w, h, r); }

function disc(x, y, r, rot) {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot || 0);
  if (ASSETS.disc) {
    cx.drawImage(ASSETS.disc, -r, -r, r * 2, r * 2);
  } else {
    cx.fillStyle = '#111'; cx.strokeStyle = '#fff'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#ff6b6b'; cx.beginPath(); cx.arc(0, 0, r * 0.38, 0, 7); cx.fill();
    cx.fillStyle = '#fff'; cx.fillRect(-1, -r * 0.8, 2, r * 0.3);
  }
  cx.restore();
}

const stars = [[60, 60], [200, 110], [360, 150], [90, 90], [560, 70], [300, 60], [440, 40], [250, 180], [30, 180], [600, 150]];
function bg(ph) {
  const sc = SCENES[(G ? G.sceneIdx : 0) % SCENES.length];
  const bgImg = BG_IMAGES[(G ? G.sceneIdx : 0) % BG_IMAGES.length];

  if (bgImg) {
    cx.drawImage(bgImg, 0, 0, W, H);
  } else {
    cx.fillStyle = sc.sky; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#fff';
    stars.forEach(([x, y], i) => {
      cx.globalAlpha = 0.5 + 0.5 * ((i % 2) ? ph : 1 - ph);
      cx.beginPath(); cx.arc(x, y, 1.8, 0, 7); cx.fill();
    });
    cx.globalAlpha = 1;
  }

  cx.fillStyle = sc.ground;
  cx.beginPath(); cx.moveTo(0, 268); cx.quadraticCurveTo(320, 222, 640, 268); cx.lineTo(640, 360); cx.lineTo(0, 360); cx.fill();
  cx.fillStyle = sc.crater;
  [[270, 300, 18], [430, 322, 12], [560, 292, 14], [120, 330, 16]].forEach(([x, y, r]) => {
    cx.beginPath(); cx.ellipse(x, y, r, r / 3.5, 0, 0, 7); cx.fill();
  });
}

function zib(dy, arm, look, happy, throwProg) {
  if (ASSETS.zibSheet) {
    const totalFrames = 6;
    const fw = ASSETS.zibSheet.width / totalFrames;
    const fh = ASSETS.zibSheet.height;
    const idx = arm ? Math.min(4, Math.floor((throwProg || 0) * 5)) : 5;

    const drawH = 178;
    const drawW = drawH * (fw / fh);
    const x = 112 - drawW / 2;
    const y = 304 - drawH;

    cx.save();
    cx.translate(0, dy);
    cx.drawImage(ASSETS.zibSheet, idx * fw, 0, fw, fh, x, y, drawW, drawH);
    cx.restore();
    return [arm ? 156 : 162, (arm ? 198 : 242) + dy];
  }

  cx.save(); cx.translate(0, dy);
  cx.strokeStyle = '#7ED957'; cx.lineWidth = 4; cx.lineCap = 'round';
  [[106, 96], [134, 144]].forEach(([a, b]) => { cx.beginPath(); cx.moveTo(a, 184); cx.lineTo(b, 156); cx.stroke(); cx.fillStyle = '#FFD23F'; cx.strokeStyle = '#2A0F4A'; cx.lineWidth = 2; cx.beginPath(); cx.arc(b, 154, 5, 0, 7); cx.fill(); cx.stroke(); cx.strokeStyle = '#7ED957'; cx.lineWidth = 4; });
  cx.fillStyle = '#7ED957'; cx.strokeStyle = '#2A0F4A'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(120, 220, 44, 42, 0, 0, 7); cx.fill(); cx.stroke();
  cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(120, 208, 17, 0, 7); cx.fill(); cx.stroke();
  cx.fillStyle = '#2A0F4A'; cx.beginPath(); cx.arc(120 + look[0] * 7, 208 + look[1] * 7, 7, 0, 7); cx.fill();
  cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(104, 234); cx.quadraticCurveTo(120, happy ? 252 : 240, 136, 234); cx.closePath(); cx.fill(); cx.stroke();
  const hx = arm ? 172 : 178, hy = arm ? 168 : 236;
  cx.strokeStyle = '#7ED957'; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(156, 214); cx.lineTo(hx, hy); cx.stroke();
  cx.restore();
  cx.fillStyle = '#2A0F4A'; cx.beginPath(); cx.ellipse(102, 264, 12, 5, 0, 0, 7); cx.ellipse(140, 264, 12, 5, 0, 0, 7); cx.fill();
  return [hx, hy + dy];
}

function djBooth(spin) {
  const X = 374, Y = 222;
  cx.save();
  cx.translate(X, Y);

  cx.fillStyle = 'rgba(26,7,48,.32)';
  cx.beginPath(); cx.ellipse(84, 62, 92, 10, 0, 0, 7); cx.fill();

  cx.fillStyle = '#4b1f7a';
  cx.strokeStyle = '#fff';
  cx.lineWidth = 2.5;
  rr(0, 0, 168, 60, 10);
  cx.fill();
  cx.stroke();

  cx.fillStyle = '#2A0F4A';
  rr(6, -6, 156, 14, 6);
  cx.fill();
  cx.stroke();

  [[38, 0], [130, 0]].forEach(([tx, ty]) => {
    cx.fillStyle = '#111';
    cx.strokeStyle = '#7bdff2';
    cx.lineWidth = 2;
    cx.beginPath(); cx.ellipse(tx, ty, 24, 6.5, 0, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#ff6b6b';
    cx.beginPath(); cx.ellipse(tx, ty, 7, 2.5, 0, 0, 7); cx.fill();
  });

  for (let i = 0; i < 4; i++) {
    const h = 4 + ((i + Math.floor(spin.ph * 8)) % 3) * 3;
    cx.fillStyle = i % 2 ? '#FFD23F' : '#7bdff2';
    cx.fillRect(70 + i * 7, 14 - h, 4, h);
  }

  [[30, 34], [138, 34]].forEach(([sx, sy]) => {
    const r = 13 + (1 - spin.ph) ** 3 * 3.5;
    cx.fillStyle = '#2A0F4A';
    cx.strokeStyle = '#fff';
    cx.lineWidth = 1.5;
    cx.beginPath(); cx.arc(sx, sy, r, 0, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#7bdff2';
    cx.beginPath(); cx.arc(sx, sy, 5.5, 0, 7); cx.fill();
  });

  cx.fillStyle = '#fff';
  cx.font = '800 13px "Baloo 2",sans-serif';
  cx.textAlign = 'center';
  cx.fillText('BIT', 84, 36);
  cx.fillStyle = '#FFD23F';
  cx.font = '800 9px sans-serif';
  cx.fillText('DJ', 84, 48);

  cx.restore();
}

function bit(dy, mood, scr, spin, t) {
  const X = 368, Y = 18;
  let custom = getAnimFrame('bitIdle', t, 16, true);
  if (mood === 'happy') custom = getAnimFrame('bitHappy', t, 20, true) || custom;
  else if (mood === 'sad') custom = getAnimFrame('bitSad', t, 20, true) || custom;
  else if (scr) custom = getAnimFrame('bitScratch', t, 20, true) || custom;

  if (custom) {
    cx.save();
    cx.translate(X, Y + dy);
    cx.drawImage(custom, 26, 62, 188, 188);
    cx.restore();
    djBooth(spin);
    return;
  }

  cx.save(); cx.translate(X, Y + dy);
  cx.strokeStyle = '#d9d9e8'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(120, 104); cx.lineTo(120, 92); cx.stroke();
  cx.fillStyle = '#ff6b6b'; cx.beginPath(); cx.arc(120, 89, 5, 0, 7); cx.fill();
  cx.fillStyle = '#d9d9e8'; rr(88, 104, 64, 50, 12); cx.fill();
  cx.strokeStyle = '#FFD23F'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(84, 120); cx.quadraticCurveTo(120, 86, 156, 120); cx.stroke();
  cx.fillStyle = '#FFD23F'; rr(78, 118, 12, 22, 4); cx.fill(); rr(150, 118, 12, 22, 4); cx.fill();
  cx.fillStyle = '#2A0F4A'; rr(96, 114, 48, 24, 8); cx.fill();
  cx.strokeStyle = '#7bdff2'; cx.lineWidth = 3; cx.lineCap = 'round';
  if (mood === 'sad') { [[104, 122], [124, 122]].forEach(([x, y]) => { cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 12, y + 10); cx.moveTo(x + 12, y); cx.lineTo(x, y + 10); cx.stroke(); }); }
  else { [104, 124].forEach(x => { cx.beginPath(); cx.moveTo(x, 130); cx.quadraticCurveTo(x + 6, mood === 'happy' ? 119 : 126, x + 12, 130); cx.stroke(); }); }
  cx.strokeStyle = '#2A0F4A'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(110, 145); cx.quadraticCurveTo(120, mood === 'sad' ? 140 : 152, 130, 145); cx.stroke();
  cx.fillStyle = '#d9d9e8'; rr(98, 156, 44, 44, 8); cx.fill();
  cx.fillStyle = '#7bdff2'; cx.beginPath(); cx.arc(120, 176, 8, 0, 7); cx.fill();
  cx.strokeStyle = '#d9d9e8'; cx.lineWidth = 8;
  cx.beginPath(); cx.moveTo(100, 166); cx.lineTo(scr ? 68 : 72, scr ? 192 : 196 - dy); cx.stroke();
  cx.beginPath(); cx.moveTo(140, 166); cx.lineTo(168, 190 - dy); cx.stroke();
  cx.restore();
  djBooth(spin);
}

function bubble(x, y, r, txt, on, big) {
  cx.lineWidth = on ? 3 : 2; cx.strokeStyle = '#fff'; cx.fillStyle = on ? '#FFD23F' : 'rgba(42,15,74,.65)';
  cx.beginPath(); cx.arc(x, y, r * (on ? 1.12 : 1), 0, 7); cx.fill(); cx.stroke();
  cx.fillStyle = on ? '#2A0F4A' : '#fff'; cx.font = `800 ${big ? 15 : 16}px "Baloo 2",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, x, y + 1); cx.textBaseline = 'alphabetic';
}

function star(x, y, r) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; cx.lineTo(x + rr2 * Math.cos(a), y + rr2 * Math.sin(a)); }
  cx.closePath(); cx.fill();
}

function updateAndDrawParticles(dt) {
  for (let i = PARTICLES.length - 1; i >= 0; i--) {
    const p = PARTICLES[i];
    p.life -= dt;
    if (p.life <= 0) { PARTICLES.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
    cx.save();
    cx.globalAlpha = Math.max(0, p.life / p.maxLife);
    cx.fillStyle = p.color;
    star(p.x, p.y, p.r);
    cx.restore();
  }
}

let lastFrameTs = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const nowMs = performance.now();
  const dt = Math.min(0.05, (nowMs - lastFrameTs) / 1000);
  lastFrameTs = nowMs;

  // Resetea siempre la matriz al tamaño real del canvas para evitar que se encoja
  cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  cx.imageSmoothingEnabled = !PIXEL_ART;

  const idle = nowMs / 1000;
  let t, beat, ph, b;
  if (G && ac) { t = ac.currentTime; beat = G.beat; const x = (t - G.T0) / beat; b = Math.floor(x); ph = x - b; if (x < 0) { b = -1; ph = 0; } }
  else { beat = 0.6; const x = idle / beat; b = Math.floor(x); ph = x - b; t = idle; }
  const bounce = -5 * (1 - ph) ** 3;
  bg(ph);
  const ifl = (S.flash && G && b >= 0) ? (1 - ph) ** 2 : 0;
  let look = [0.3, -0.2], zArm = false, mood = 'normal', scr = false;

  if (G) {
    const m = Math.floor((t - G.T0) / (4 * beat)) - 1;

    if (!G.done && m + 2 > G.scheduledUpTo) {
      G.scheduledUpTo++;
      scheduleMeasure(G.scheduledUpTo);
    }

    if (!G.done && G.restMeasures.has(m) && G.lastRestM !== m) {
      G.lastRestM = m;
      G.sceneIdx = (G.sceneIdx + 1) % SCENES.length;
      if (typeof sceneChime === 'function') sceneChime(ac.currentTime);
    }

    if (b !== G.lastB && b >= 0 && !G.done) {
      G.lastB = b;
      if (S.vib && navigator.vibrate) navigator.vibrate(25);
      $('pulse').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i === b % 4));
    }

    if (m >= 0) {
      if (G.restMeasures.has(m)) {
        cx.fillStyle = '#fff'; rr(200, 62, 240, 32, 16); cx.fill();
        cx.fillStyle = '#2A0F4A'; cx.font = '800 13px "Baloo 2",sans-serif'; cx.textAlign = 'center';
        cx.fillText('♪ DESCANSO · ' + SCENES[G.sceneIdx].name.toUpperCase(), 320, 82);
      } else {
        const cs = G.cues.filter(c => c.m === m);
        const pos = [[66, 112, 15], [104, 112, 15], [160, 108, 24], [214, 108, 24]];
        cs.forEach((c, i) => bubble(pos[i][0], pos[i][1], pos[i][2], c.txt, t >= c.t - 0.02 && t < c.t + beat * 0.9, c.big));
        cx.setLineDash([3, 7]); cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(...P0); cx.quadraticCurveTo(...P1, ...P2); cx.stroke(); cx.setLineDash([]);
        cx.setLineDash([6, 4]); cx.strokeStyle = '#FFD23F'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(P2[0], P2[1], 30, 10, 0, 0, 7); cx.stroke(); cx.setLineDash([]);
      }
    }

    if (!G.done) {
      for (const tg of G.targets) if (!tg.j && t - S.off / 1000 > tg.t + 0.2) { tg.d = 1; judge(tg, 'fallo', t); }
    }

    for (const tg of G.targets) {
      if (t >= tg.th - beat && t < tg.th) zArm = true;
      if (t >= tg.th && t < tg.t + 0.3) { const u = Math.min(1, (t - tg.th) / beat); const p = qb(u); look = [(p[0] - 120) / 400, (p[1] - 208) / 200]; }
    }
    if (t - G.hitT < 0.35) { mood = 'happy'; scr = true; }
    else if (t - G.missT < 0.6) mood = 'sad';
    else if (t - (G.swT || -9) < 0.2) scr = true;
  } else {
    zArm = Math.floor(idle / 1.2) % 2 === 0;
    mood = 'happy';
  }

  const hand = zib(bounce, zArm, look, mood === 'happy', ph);
  bit(bounce, mood, scr, { ph }, t);

  if (G) {
    for (const tg of G.targets) {
      if (t >= tg.th - beat && t < tg.th) disc(hand[0], hand[1] - 4, 11, 0);
      else if (t >= tg.th) {
        const u = (t - tg.th) / beat;
        if (tg.j && tg.j !== 'fallo') {
          if (t < tg.jt + beat * 1.2) disc(P2[0], P2[1] - 2, 14, (t - tg.jt) * 12);
          else continue;
          if (t < tg.jt) continue;
        } else if (u <= 1.6) {
          let p;
          if (u <= 1) p = qb(u);
          else { const e = qb(1); p = [e[0] + (u - 1) * 180, e[1] + (u - 1) ** 2 * 500]; }
          if (tg.j === 'fallo' || u <= 1) disc(p[0], p[1], 14, u * 8);
          else if (!tg.j) disc(P2[0], P2[1] - 2, 14, u * 8);
          if (u < 1) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; const q = qb(Math.max(0, u - 0.08)); cx.beginPath(); cx.moveTo(q[0] - 6, q[1]); cx.lineTo(q[0] - 20, q[1] + 2); cx.stroke(); }
        }
      }
    }
    if (G.fb && t - G.fb.t < 0.8) {
      const k = G.fb.res, txt = k === 'bien' ? '✔ ¡BIEN!' : k === 'casi' ? '≈ ¡CASI!' : '✕ ¡UPS!';
      const y = 96 - (t - G.fb.t) * 20;
      cx.fillStyle = '#fff'; rr(500, y - 18, 108, 32, 16); cx.fill();
      cx.fillStyle = '#2A0F4A'; cx.font = '800 16px "Baloo 2",sans-serif'; cx.textAlign = 'center'; cx.fillText(txt, 554, y + 4);
      if (k === 'bien') { cx.fillStyle = '#FFD23F'; star(496, y - 14, 9); }
    }
    if (S.subs) {
      let cur = null;
      for (const s of G.subs) if (s.t <= t && (!cur || s.t >= cur.t)) cur = s;
      if (cur !== G.shown) { G.shown = cur; $('subs').innerHTML = cur ? `<b>${cur.who}:</b> ${cur.txt}${cur.snd ? '<br>' + cur.snd : ''}` : ''; }
    }
  }

  updateAndDrawParticles(dt);

  cx.strokeStyle = '#FFD23F'; cx.lineWidth = 7 + ifl * 10; cx.globalAlpha = G ? 0.55 + 0.45 * (S.flash ? ifl : 1) : 0;
  rr(4, 4, W - 8, H - 8, 14); cx.stroke(); cx.globalAlpha = 1;
}

function resize() {
  const rect = stage.getBoundingClientRect();
  const w = rect.width || W;
  const h = rect.height || H;
  const d = window.devicePixelRatio || 1;
  cv.width = Math.round(w * d);
  cv.height = Math.round(h * d);
  cx.setTransform((w * d) / W, 0, 0, (h * d) / H, 0, 0);
  stage.style.setProperty('--u', (w / 100) + 'px');
}

new ResizeObserver(resize).observe(stage);
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
applyS();
resize();
frame();