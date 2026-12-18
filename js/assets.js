const PIXEL_ART = false;

const ASSETS = {};
const ANIMS = {};
const BG_IMAGES = [];

// Carga una sola imagen
function loadImg(key, src) {
  const img = new Image();
  img.src = src;
  img.onload = () => { ASSETS[key] = img; };
}

// Carga los 4 fondos que rotan cada 8 compases
const BG_FILES = [
  'assets/bg/Purple_Nebula_08-1024x1024.png',
  'assets/bg/Blue_Nebula_06-1024x1024.png',
  'assets/bg/Starfield_05-1024x1024.png',
  'assets/bg/Green_Nebula_03-1024x1024.png'
];
BG_FILES.forEach((src, i) => {
  const img = new Image();
  img.src = src;
  img.onload = () => { BG_IMAGES[i] = img; };
});

// Carga la tira horizontal de 6 poses de Zib
loadImg('zibSheet', 'assets/zibThrow/image.png');

// Carga secuencias de frames numerados
function loadSequence(key, folder, prefix, count, pad = 2, ext = '.png') {
  ANIMS[key] = [];
  for (let i = 0; i < count; i++) {
    const num = String(i).padStart(pad, '0');
    const img = new Image();
    img.src = `${folder}/${prefix}${num}${ext}`;
    img.onload = () => { ANIMS[key][i] = img; };
  }
}

function getAnimFrame(key, timeSec, fps = 16, loop = true) {
  const arr = ANIMS[key];
  if (!arr || !arr.length) return null;
  let idx = Math.floor(timeSec * fps);
  idx = loop ? (idx % arr.length) : Math.min(idx, arr.length - 1);
  return arr[idx] || null;
}

// --- Animaciones de Bit ---
loadSequence('bitIdle',    'assets/bitIdle',    'Armature_Idle_Nomal_',   21, 2, '.png');
loadSequence('bitHappy',   'assets/bitHappy',   'Armature_Idle_Hello_',   41, 2, '.png');
loadSequence('bitSad',     'assets/bitSad',     'Armature_Hit_',          21, 2, '.png');
loadSequence('bitScratch', 'assets/bitScratch', 'Armature_Idle_Fatigue_', 41, 2, '.png');