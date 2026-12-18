const $ = id => document.getElementById(id);
const cv = $('cv');
const cx = cv.getContext('2d');
const stage = $('stage');
const W = 640, H = 360;

const BPM = { lenta: 90, normal: 112, rapida: 132 };
const SPEEDS = ['lenta', 'normal', 'rapida'];

let screen = 'menu';

const S = {
  font: 1,
  subs: true,
  speed: 'normal',
  flash: true,
  vib: true,
  vol: 0.8,
  off: 0
};

try {
  const saved = JSON.parse(localStorage.getItem('pulso-estelar-cfg') || 'null');
  if (saved) Object.assign(S, saved);
} catch (e) {}

function saveS() {
  try { localStorage.setItem('pulso-estelar-cfg', JSON.stringify(S)); } catch (e) {}
}

function show(id) {
  screen = id;
  ['menu', 'hud', 'pause', 'result'].forEach(s => {
    const el = $(s);
    if (el) el.classList.toggle('hide', s !== id);
  });
}

function applyS() {
  // Tamaño de texto
  if (stage) stage.style.fontSize = (S.font * 100) + '%';

  // Botón de subtítulos (CC)
  const ccBtn = $('ccBtn');
  if (ccBtn) {
    ccBtn.textContent = 'CC Subtítulos: ' + (S.subs ? 'Sí' : 'No');
    ccBtn.setAttribute('aria-pressed', String(S.subs));
    ccBtn.classList.toggle('chip-on', S.subs);
  }

  // Etiqueta de velocidad
  const speedLbl = $('speedLbl');
  if (speedLbl) speedLbl.textContent = 'Velocidad: ' + S.speed;

  // Volumen de audio
  if (typeof master !== 'undefined' && master) master.gain.value = S.vol;

  saveS();
}

// --- Controles del menú (protegidos con if para evitar errores null) ---
if ($('fontMinus')) {
  $('fontMinus').onclick = () => {
    S.font = Math.max(0.85, +(S.font - 0.1).toFixed(2));
    applyS();
  };
}

if ($('fontPlus')) {
  $('fontPlus').onclick = () => {
    S.font = Math.min(1.3, +(S.font + 0.1).toFixed(2));
    applyS();
  };
}

if ($('ccBtn')) {
  $('ccBtn').onclick = () => {
    S.subs = !S.subs;
    applyS();
  };
}

if ($('speedBtn')) {
  $('speedBtn').onclick = () => {
    const i = SPEEDS.indexOf(S.speed);
    S.speed = SPEEDS[(i + 1) % SPEEDS.length];
    applyS();
  };
}

if ($('accBtn')) {
  $('accBtn').onclick = () => {
    S.flash = !S.flash;
    S.vib = S.flash;
    applyS();
    const sr = $('sr');
    if (sr) sr.textContent = 'Destello de ritmo: ' + (S.flash ? 'activado' : 'desactivado');
  };
}

if ($('exitBtn')) {
  $('exitBtn').onclick = () => {
    const sr = $('sr');
    if (sr) sr.textContent = 'Gracias por jugar Pulso Estelar.';
  };
}