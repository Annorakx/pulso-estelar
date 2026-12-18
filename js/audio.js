let ac = null, master = null, run = null, noiseBuf = null;

function initAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = (typeof S !== 'undefined' && S.vol != null) ? S.vol : 0.8;

    // Compresor suave para que todo suene potente y sin saturar
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;

    master.connect(comp);
    comp.connect(ac.destination);

    // Buffer de ruido blanco reutilizable para hi-hat, scratch y swish
    const len = ac.sampleRate * 0.5;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') return ac.resume();
  return Promise.resolve();
}

function dest() { return run || master; }

function kick(t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(165, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  g.gain.setValueAtTime(0.85, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(g); g.connect(dest());
  o.start(t); o.stop(t + 0.19);
}

function hat(t) {
  if (!noiseBuf) return;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.setValueAtTime(6500, t);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.16, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
  s.connect(f); f.connect(g); g.connect(dest());
  s.start(t); s.stop(t + 0.06);
}

function bass(t, freq, dur) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(340, t);
  f.frequency.exponentialRampToValueAtTime(120, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.24, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f); f.connect(g); g.connect(dest());
  o.start(t); o.stop(t + dur + 0.02);
}

function blip(t, freq) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.22, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  o.connect(g); g.connect(dest());
  o.start(t); o.stop(t + 0.1);
}

function fiu(t, dur) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(520, t);
  o.frequency.exponentialRampToValueAtTime(1240, t + dur * 0.5);
  o.frequency.exponentialRampToValueAtTime(420, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.14, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest());
  o.start(t); o.stop(t + dur + 0.02);
}

function scratch(t) {
  if (!noiseBuf) return;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 5;
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(2400, t + 0.05);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.12);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.32, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
  s.connect(f); f.connect(g); g.connect(dest());
  s.start(t); s.stop(t + 0.14);

  // Pequeño chime brillante de confirmación
  const o = ac.createOscillator(), og = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(880, t);
  o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
  og.gain.setValueAtTime(0.16, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(og); og.connect(dest());
  o.start(t); o.stop(t + 0.15);
}

function swish(t) {
  if (!noiseBuf) return;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(1400, t);
  f.frequency.exponentialRampToValueAtTime(450, t + 0.09);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  s.connect(f); f.connect(g); g.connect(dest());
  s.start(t); s.stop(t + 0.11);
}

function bonk(t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(75, t + 0.16);
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(520, t);
  g.gain.setValueAtTime(0.32, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(f); f.connect(g); g.connect(dest());
  o.start(t); o.stop(t + 0.19);
}

function sceneChime(t) {
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t + i * 0.06);
    g.gain.setValueAtTime(0.001, t + i * 0.06);
    g.gain.linearRampToValueAtTime(0.12, t + i * 0.06 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.35);
    o.connect(g); g.connect(dest());
    o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.36);
  });
}