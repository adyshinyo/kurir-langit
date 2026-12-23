// Kurir Langit — antar paket, mendarat tepat.
// Menu pilih pilot/pesawat/rute, terbang chase/kokpit/bandara, skor + leaderboard.
import { AIRPORTS, PILOTS, PLANES, PAINTS, UNIFORMS, dailyMission } from './data.js';
import { createFlight, stepFlight, loadLeaderboard, saveLeaderboard, clamp } from './game.js';
import { drawSky, drawTerrain, drawRunway, drawClouds, drawRings, drawSpeedLines, drawLandmarkLayer, spawnParticles, updateAndDrawParticles } from './world.js';
import { drawChasePlane, drawSidePlane, drawPilot, drawAtcTower } from './art.js';
import { drawFlightHud, drawCockpit } from './hud.js';
import { drawKurirLangitLogo, drawLogoBadge, drawMegaMendungCloud, roundRect } from './logo.js';
import { FlightAudio } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
const statusEl = document.getElementById('status');
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || 7);
// Preferensi lokal ringan: kualitas, teks besar, musik, getar.
const prefs = (() => { try { return JSON.parse(localStorage.getItem('kurir-langit-prefs') || '{}'); } catch { return {}; } })();
function savePrefs() { try { localStorage.setItem('kurir-langit-prefs', JSON.stringify({
  quality: app.quality, bigText: app.bigText, music: app.music, vibrate: app.vibrate,
  tutorialDone: app.tutorialDone })); } catch { /* abaikan */ } }
function applyQuality() {
  // RINGAN: kanvas internal 854x480 (DPR cap) biar HP kentang FPS stabil.
  const scale = app.quality === 'ringan' ? 0.667 : 1;
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  app.renderScale = scale;
}

const app = {
  screen: 'menu', // menu | flying | paused | settings | ended
  menuPanel: null, // null | pilot | plane | route | help | board (satu panel sekali buka)
  pilotIndex: 0,
  planeIndex: 0,
  paintIndex: 0,
  uniformIndex: 0,
  airportIndex: 3, // Ngurah Rai Bali sebagai cover
  night: false,
  view: 'chase',
  autoTower: true,
  flight: null,
  particles: [],
  buttons: [],
  keys: {},
  pointerHold: false,
  pointerX: W / 2,
  time: 0,
  endSaved: false,
  board: loadLeaderboard(window.localStorage),
  daily: dailyMission(),
  shake: 0,
  confettiDone: false,
  quality: prefs.quality || 'ringan',
  bigText: !!prefs.bigText,
  music: prefs.music !== false,
  vibrate: prefs.vibrate !== false,
  tutorialDone: !!prefs.tutorialDone,
  renderScale: 1,
  tutorialTimer: 0,
  touch: { naik: false, turun: false, gas: false, rem: false },
  holdZones: [],
  touchPointers: new Map(),
  viewLabelTimer: 0,
  atcText: '',
  atcTimer: 0,
  stormWarnCooldown: 0,
  pauseTime: 0,
  hideHud: false,
  padPrev: {},
  routeStars: (() => { try { return JSON.parse(localStorage.getItem('kurir-langit-route-stars') || '{}'); } catch { return {}; } })(),
};

function selected() {
  return {
    pilot: PILOTS[app.pilotIndex],
    plane: PLANES[app.planeIndex],
    paint: PAINTS[app.paintIndex],
    uniform: UNIFORMS[app.uniformIndex],
    airport: AIRPORTS[app.airportIndex],
  };
}

function startFlight() {
  const { pilot, plane, airport } = selected();
  app.flight = createFlight({
    airport, pilot, plane, daily: app.daily, seed: seed + app.airportIndex * 13, night: app.night,
  });
  app.screen = 'flying';
  app.view = 'chase';
  app.particles = [];
  app.endSaved = false;
  app.confettiDone = false;
  app.tutorialTimer = app.tutorialDone ? 0 : 6;
  app.touch = { naik: false, turun: false, gas: false, rem: false };
  app.atcText = ''; app.atcTimer = 0; app.hideHud = false;
  audio.ensureStarted();
  if (app.music) audio.startMusic();
  audio.speakPilot(pilot, `${pilot.line} Rute ${airport.name}, paket siap diantar.`);
  setTimeout(() => audio.speakAtc(airport.atc), 2600);
  announce(`Terbang ke ${airport.name}. Tombol NAIK TURUN GAS REM di layar.`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function enterPause() {
  if (app.screen !== 'flying') return;
  app.screen = 'paused';
  app.pauseTime = app.time;
  app.pointerHold = false;
  app.touch = { naik: false, turun: false, gas: false, rem: false };
  audio.setFlightSound(0, 0, false);
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { /* abaikan */ }
}
function resumeFlight() { if (app.screen === 'paused') { app.screen = 'flying'; audio.ensureStarted(); } }
// Auto-pause: tab disembunyikan / pindah aplikasi / jendela blur.
document.addEventListener('visibilitychange', () => { if (document.hidden) enterPause(); });
window.addEventListener('blur', () => enterPause());

// ---------- Input ----------
window.addEventListener('keydown', (e) => {
  app.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  audio.ensureStarted();
  if (e.code === 'KeyV' && app.screen === 'flying') cycleView();
  if ((e.code === 'KeyP' || e.code === 'Escape') && app.screen === 'flying') enterPause();
  else if ((e.code === 'KeyP' || e.code === 'Escape') && app.screen === 'paused') resumeFlight();
  if (e.code === 'Enter' && app.screen === 'menu') startFlight();
  if (e.code === 'Escape' && app.screen === 'menu' && app.menuPanel) app.menuPanel = null;
  if (e.code === 'KeyR' && app.screen === 'ended') startFlight();
  if (e.code === 'KeyM' && (app.screen === 'paused' || app.screen === 'ended')) app.screen = 'menu';
});
window.addEventListener('keyup', (e) => { app.keys[e.code] = false; });

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return {
    x: (cx - rect.left) / rect.width * W,
    y: (cy - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  audio.ensureStarted();
  const p = canvasPoint(e);
  app.pointerX = p.x;
  if (app.screen === 'flying') {
    for (const z of app.holdZones) {
      if (Math.hypot(p.x - z.x, p.y - z.y) <= z.r + 8) {
        app.touch[z.key] = true;
        app.touchPointers.set(e.pointerId, z.key);
        return;
      }
    }
  }
  for (const b of [...app.buttons].reverse()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      audio.click();
      b.action();
      return;
    }
  }
  if (app.screen === 'flying') app.pointerHold = true;
});
function releasePointer(e) {
  app.pointerHold = false;
  const key = app.touchPointers.get(e.pointerId);
  if (key) { app.touch[key] = false; app.touchPointers.delete(e.pointerId); }
}
window.addEventListener('pointerup', releasePointer);
window.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('pointermove', (e) => { app.pointerX = canvasPoint(e).x; });
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

function cycleView() {
  const order = ['chase', 'cockpit', 'tower'];
  app.view = order[(order.indexOf(app.view) + 1) % order.length];
  app.viewLabelTimer = 2; // label POV hanya tampil 2 detik
  audio.click();
}

// Gamepad: stick kiri belok/naik-turun, A naik, B turun, RB gas, LB rem,
// Y ganti POV, Start pause. Edge untuk tombol sekali-tekan.
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = [...pads].find(Boolean);
  if (!gp) return null;
  const btn = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const edge = (name, down) => { const was = !!app.padPrev[name]; app.padPrev[name] = down; return down && !was; };
  if (edge('start', btn(9))) { if (app.screen === 'flying') enterPause(); else if (app.screen === 'paused') resumeFlight(); }
  if (edge('y', btn(3)) && app.screen === 'flying') cycleView();
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  return {
    climb: btn(0) || ay < -0.45,
    dive: btn(1) || ay > 0.45,
    left: btn(14) || ax < -0.45,
    right: btn(15) || ax > 0.45,
    throttleUp: btn(5) || btn(7),
    throttleDown: btn(4) || btn(6),
    boost: btn(2),
  };
}

window.addEventListener('gamepadconnected', () => announce('Controller tersambung. Stick belok, A naik, B turun, RB gas, LB rem, Start pause.'));
function readInput() {
  const k = app.keys;
  const t = app.touch;
  const mouseSteer = app.pointerHold ? (app.pointerX - W / 2) / (W / 2) : 0;
  const gp = pollGamepad() || {};
  return {
    climb: !!(k.Space || k.ArrowUp || k.KeyW || app.pointerHold || t.naik || gp.climb),
    dive: !!(k.ArrowDown || k.KeyS || t.turun || gp.dive),
    left: !!(k.ArrowLeft || k.KeyA || mouseSteer < -0.42 || gp.left),
    right: !!(k.ArrowRight || k.KeyD || mouseSteer > 0.42 || gp.right),
    throttleUp: !!k.ShiftLeft || !!k.ShiftRight || !!k.Equal || t.gas || gp.throttleUp,
    throttleDown: !!k.ControlLeft || !!k.Minus || t.rem || gp.throttleDown,
    boost: !!k.KeyB || gp.boost,
  };
}

// ---------- Tombol ----------
const gradCache = new Map();
function cachedGrad(kind, h) {
  const key = kind + ':' + Math.round(h);
  if (!gradCache.has(key)) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (kind === 'primary') { g.addColorStop(0, '#ffa94d'); g.addColorStop(1, '#f06414'); }
    else if (kind === 'selected') { g.addColorStop(0, '#4db2ff'); g.addColorStop(1, '#1266c9'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.96)'); g.addColorStop(1, 'rgba(219,234,254,0.96)'); }
    gradCache.set(key, g);
  }
  return gradCache.get(key);
}
function button(x, y, w, h, label, action, opts = {}) {
  app.buttons.push({ x, y, w, h, action });
  const r = opts.round ?? Math.min(22, h / 2);
  ctx.save();
  ctx.translate(x, y);
  if (app.screen !== 'flying') { // shadowBlur mahal: matikan saat terbang
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
  }
  ctx.fillStyle = cachedGrad(opts.primary ? 'primary' : opts.selected ? 'selected' : 'plain', h);
  roundRect(ctx, 0, 0, w, h, r);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = opts.selected ? '#ffe066' : 'rgba(8,58,117,0.55)';
  ctx.lineWidth = opts.selected ? 3.4 : 1.8;
  ctx.stroke();
  ctx.fillStyle = opts.primary || opts.selected ? '#ffffff' : '#083a75';
  let fs = Math.round((opts.fontSize || 17) * (app.bigText ? 1.18 : 1));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fs}px Arial`;
  while (ctx.measureText(label).width > w - 16 && fs > 11) { fs -= 1; ctx.font = `900 ${fs}px Arial`; }
  ctx.fillText(label, w / 2, h / 2 + 1);
  ctx.restore();
}

function panelBox(x, y, w, h, fill = 'rgba(255,255,255,0.93)') {
  ctx.save();
  if (app.screen !== 'flying') {
    ctx.shadowColor = 'rgba(6,44,92,0.28)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
  }
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(18,102,201,0.4)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

// ---------- Menu bersih sequential (panel satu-satu) ----------
// Layar utama: scene terlihat, logo + START, ringkasan pilihan, tombol kecil
// Ganti Pilot/Pesawat/Rute. Panel pilihan dibuka satu per satu, tidak bertumpuk.
function drawMenu(t) {
  const { pilot, plane, paint, uniform, airport } = selected();
  const horizon = drawSky(ctx, W, H, airport, app.night, t);
  drawLandmarkLayer(ctx, airport, horizon, W, t * 12, app.night);
  drawTerrain(ctx, W, H, horizon, airport, t * 160, 0, app.night);
  drawMegaMendungCloud(ctx, 180, 84, 0.8, app.night ? '#274b7a' : '#1266c9', '#a8dcff');
  drawMegaMendungCloud(ctx, 1120, 70, 0.65, '#f06414', '#ffc46b');

  if (app.menuPanel) {
    // Scene tetap terlihat di kiri; satu panel saja di kanan.
    drawKurirLangitLogo(ctx, 170, 210, 128, t);
    drawSidePlane(ctx, 185, 470 + Math.sin(t * 2) * 5, 0.72, plane, paint, t);
    button(52, 560, 236, 64, '▶  MULAI TERBANG', startFlight, { primary: true, fontSize: 19 });
    if (app.menuPanel === 'pilot') drawPilotPanel(t);
    else if (app.menuPanel === 'plane') drawPlanePanel(t);
    else if (app.menuPanel === 'route') drawRoutePanel(t);
    else if (app.menuPanel === 'help') drawHelpPanel();
    else if (app.menuPanel === 'board') drawBoardPanel();
    return;
  }

  // --- Layar utama ---
  drawKurirLangitLogo(ctx, 190, 208, 150, t);
  button(46, 392, 288, 74, '▶  MULAI TERBANG', startFlight, { primary: true, fontSize: 23 });
  button(46, 484, 138, 54, app.night ? '☀ Siang' : '🌙 Malam', () => { app.night = !app.night; }, { fontSize: 17 });
  button(196, 484, 138, 54, '⚙ Settings', () => { app.screen = 'settings'; }, { fontSize: 17 });
  button(46, 556, 172, 46, '⬇ APK', () => { window.location.href = 'https://adyshinyo.github.io/kurir-langit/kurir-langit.apk'; }, { fontSize: 17 });

  // Pesawat + pilot besar di tengah scene (POV pemain)
  drawSidePlane(ctx, 730, 300 + Math.sin(t * 2) * 7, 1.85, plane, paint, t);
  drawPilot(ctx, 1062, 348, 1.25, pilot, uniform, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,44,92,0.78)';
  roundRect(ctx, 942, 500, 240, 44, 22); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px Arial';
  ctx.fillText(`${pilot.name} "${pilot.callsign}"`, 1062, 529);

  // Langkah sequential 1-2-3-4: tombol kecil di atas, satu panel sekali buka
  const steps = [
    ['1  PILOT', 'pilot'], ['2  PESAWAT', 'plane'], ['3  RUTE', 'route'],
    ['?  CARA MAIN', 'help'], ['🏆 SKOR', 'board'],
  ];
  steps.forEach(([label, key], i) => {
    button(398 + i * 172, 34, 160, 58, label, () => { app.menuPanel = key; }, { fontSize: 17 });
  });

  // Ringkasan pilihan terpilih (satu baris, tidak menutupi scene)
  ctx.fillStyle = 'rgba(6,44,92,0.82)';
  roundRect(ctx, 398, 596, 844, 62, 31); ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.textAlign = 'center';
  const summary = `4  SIAP: ${pilot.name} • ${plane.name} • ${airport.code} ${airport.name} — ${airport.landmark}`;
  let sfs = 19;
  ctx.font = `900 ${sfs}px Arial`;
  while (ctx.measureText(summary).width > 812 && sfs > 12) { sfs -= 1; ctx.font = `900 ${sfs}px Arial`; }
  ctx.fillText(summary, 820, 635);
}

function panelShell(title) {
  panelBox(352, 28, 896, 664);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 27px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(title, 388, 80);
  button(1052, 44, 168, 56, '✓ SELESAI', () => { app.menuPanel = null; }, { primary: true, fontSize: 18 });
}

function drawPilotPanel(t) {
  const { pilot, uniform } = selected();
  panelShell('1 · PILIH PILOT');
  PILOTS.forEach((p, i) => {
    const gx = 388 + (i % 2) * 196;
    const gy = 108 + Math.floor(i / 2) * 232;
    const sel = i === app.pilotIndex;
    ctx.save();
    ctx.fillStyle = sel ? '#dbeafe' : '#f1f5f9';
    roundRect(ctx, gx, gy, 182, 216, 18); ctx.fill();
    ctx.strokeStyle = sel ? '#ff7a1a' : 'rgba(8,58,117,0.25)';
    ctx.lineWidth = sel ? 4.5 : 2; ctx.stroke();
    ctx.restore();
    drawPilot(ctx, gx + 91, gy + 42, 0.85, p, uniform);
    ctx.fillStyle = '#083a75';
    ctx.font = '900 19px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, gx + 91, gy + 176);
    ctx.font = '800 16px Arial';
    ctx.fillStyle = '#f06414';
    ctx.fillText(`"${p.callsign}"`, gx + 91, gy + 200);
    if (sel) {
      ctx.fillStyle = '#1d8a4c';
      ctx.font = '900 22px Arial';
      ctx.fillText('✓', gx + 158, gy + 34);
    }
    app.buttons.push({
      x: gx, y: gy, w: 182, h: 216,
      action: () => { app.pilotIndex = i; audio.ensureStarted(); audio.speakPilot(p, p.line); },
    });
  });
  // Preview besar pilot terpilih
  const px = 800, py = 108;
  const grad = ctx.createLinearGradient(px, py, px, py + 380);
  grad.addColorStop(0, '#bfe6ff'); grad.addColorStop(1, '#e8f6ff');
  ctx.fillStyle = grad;
  roundRect(ctx, px, py, 412, 380, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(18,102,201,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  drawMegaMendungCloud(ctx, px + 80, py + 58, 0.5, '#1266c9', '#a8dcff');
  drawPilot(ctx, px + 206, py + 84, 1.7, pilot, uniform, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#083a75';
  ctx.font = '900 26px Arial';
  ctx.fillText(pilot.name, px + 206, py + 300);
  ctx.font = '800 19px Arial';
  ctx.fillStyle = '#f06414';
  ctx.fillText(`"${pilot.callsign}" • ${pilot.age} th • ${pilot.skill}`, px + 206, py + 330);
  ctx.font = 'italic 700 18px Arial';
  ctx.fillStyle = '#1e3a5f';
  ctx.fillText(`"${pilot.line}"`, px + 206, py + 358);
  button(px + 106, py + 398, 200, 60, '✓ PILIH', () => {
    audio.speakPilot(pilot, pilot.line);
    app.menuPanel = 'plane'; // lanjut langkah berikutnya
  }, { primary: true, fontSize: 20 });
  // Warna seragam
  ctx.fillStyle = '#083a75';
  ctx.font = '800 19px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('Seragam:', 388, 612);
  UNIFORMS.forEach((u, i) => {
    const sx = 520 + i * 62;
    ctx.fillStyle = u.main;
    ctx.beginPath(); ctx.arc(sx, 604, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = u.accent;
    ctx.beginPath(); ctx.arc(sx, 604, 21, Math.PI * 0.1, Math.PI * 0.9); ctx.fill();
    if (i === app.uniformIndex) {
      ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sx, 604, 25, 0, Math.PI * 2); ctx.stroke();
    }
    app.buttons.push({ x: sx - 26, y: 578, w: 52, h: 52, action: () => { app.uniformIndex = i; } });
  });
  ctx.fillStyle = '#1e3a5f';
  ctx.font = '700 18px Arial';
  ctx.fillText(uniform.name, 388, 656);
}

function drawPlanePanel(t) {
  const { plane, paint } = selected();
  panelShell('2 · PILIH PESAWAT');
  PLANES.forEach((pl, i) => {
    button(388 + i * 282, 108, 268, 64, pl.name, () => { app.planeIndex = i; },
      { selected: i === app.planeIndex, fontSize: 20 });
  });
  const sky = ctx.createLinearGradient(388, 196, 1212, 470);
  sky.addColorStop(0, '#7ec8f7'); sky.addColorStop(1, '#dff4ff');
  ctx.fillStyle = sky;
  roundRect(ctx, 388, 196, 824, 274, 18); ctx.fill();
  drawMegaMendungCloud(ctx, 500, 262, 0.6, '#1266c9', '#a8dcff');
  drawMegaMendungCloud(ctx, 1090, 246, 0.5, '#f06414', '#ffc46b');
  drawSidePlane(ctx, 800, 338 + Math.sin(t * 2) * 5, 1.7, plane, paint, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e3a5f';
  ctx.font = '800 20px Arial';
  ctx.fillText(`${plane.desc}  •  Jelajah ${plane.cruise} kt`, 800, 516);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#083a75';
  ctx.font = '800 19px Arial';
  ctx.fillText('Warna:', 388, 580);
  PAINTS.forEach((p, i) => {
    const sx = 510 + i * 62;
    ctx.fillStyle = p.main;
    ctx.beginPath(); ctx.arc(sx, 572, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.accent;
    ctx.beginPath(); ctx.arc(sx, 572, 21, Math.PI * 0.1, Math.PI * 0.9); ctx.fill();
    if (i === app.paintIndex) {
      ctx.strokeStyle = '#083a75'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sx, 572, 25, 0, Math.PI * 2); ctx.stroke();
    }
    app.buttons.push({ x: sx - 26, y: 546, w: 52, h: 52, action: () => { app.paintIndex = i; } });
  });
  ctx.font = '800 19px Arial';
  ctx.fillText(paint.name, 388, 632);
  button(912, 548, 300, 64, '✓ PILIH → RUTE', () => { app.menuPanel = 'route'; },
    { primary: true, fontSize: 20 });
}

function drawRoutePanel() {
  const { airport } = selected();
  panelShell('3 · RUTE ANTAR PAKET');
  AIRPORTS.forEach((a, i) => {
    const ry = 104 + i * 82;
    const sel = i === app.airportIndex;
    ctx.save();
    ctx.fillStyle = sel ? '#fff1e6' : '#f1f5f9';
    roundRect(ctx, 388, ry, 824, 70, 16); ctx.fill();
    ctx.strokeStyle = sel ? '#ff7a1a' : 'rgba(8,58,117,0.22)';
    ctx.lineWidth = sel ? 4 : 2; ctx.stroke();
    ctx.restore();
    drawLogoBadge(ctx, 430, ry + 35, 22);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#083a75';
    ctx.font = '900 23px Arial';
    ctx.fillText(`${a.code}  ${a.name}`, 466, ry + 32);
    ctx.font = '700 18px Arial';
    ctx.fillStyle = '#475569';
    ctx.fillText(`${a.city} • ${a.landmark} • Level ${i + 1} ${'★'.repeat(i + 1)}${app.routeStars[a.code] ? '  •  Rekormu: ' + '★'.repeat(app.routeStars[a.code]) + '☆'.repeat(3 - app.routeStars[a.code]) : ''}`, 466, ry + 58);
    ctx.textAlign = 'right';
    ctx.font = '800 18px Arial';
    ctx.fillStyle = '#f06414';
    ctx.fillText(`${(a.distance / 1000).toFixed(1)} km`, 1188, ry + 32);
    ctx.fillStyle = '#475569';
    ctx.font = '700 17px Arial';
    ctx.fillText(`angin ${a.wind}kt • ${a.time}`, 1188, ry + 58);
    app.buttons.push({ x: 388, y: ry, w: 824, h: 70, action: () => { app.airportIndex = i; } });
  });
  const daily = app.daily;
  ctx.fillStyle = '#083a75';
  roundRect(ctx, 388, 522, 560, 76, 16); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd43b';
  ctx.font = '900 19px Arial';
  ctx.fillText('⭐ MISI HARIAN', 412, 554);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px Arial';
  ctx.fillText(`${daily.airport.code} ${daily.airport.name}: ${daily.kind.label} (+${daily.reward})`, 412, 582);
  button(972, 528, 240, 64, '✓ PILIH → SIAP', () => { app.menuPanel = null; },
    { primary: true, fontSize: 19 });
  ctx.fillStyle = '#475569';
  ctx.font = '700 18px Arial';
  ctx.fillText(`Terpilih: ${airport.name} (${airport.code}) — ${airport.landmark}`, 388, 648);
}

function drawHelpPanel() {
  panelShell('CARA MAIN');
  const lines = [
    '1. Tombol layar: NAIK / TURUN kiri, GAS / REM kanan',
    '2. Geser jari kiri-kanan = belok (atau tahan layar = naik)',
    '3. Keyboard: Space naik, ↓ menukik, ←→ belok, Shift gas',
    '4. Controller: stick belok, A naik, B turun, RB gas, LB rem',
    '5. Lewati ring bonus, hindari awan petir gelap',
    '6. Final: kecepatan HIJAU, sentuh zona hijau landasan',
    '7. Tombol KAMERA / V = POV, PAUSE / P = jeda',
    '8. Antar paket ke hub, lanjut naik truk!',
  ];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e3a5f';
  ctx.font = '800 24px Arial';
  lines.forEach((line, i) => ctx.fillText(line, 430, 170 + i * 56));
}

function drawBoardPanel() {
  panelShell('🏆 LEADERBOARD PILOT');
  ctx.textAlign = 'left';
  if (!app.board.length) {
    ctx.font = '700 22px Arial';
    ctx.fillStyle = '#475569';
    ctx.fillText('Belum ada penerbangan. Jadilah yang pertama antar paket!', 430, 200);
    ctx.fillText('Skor terbaikmu tersimpan di sini.', 430, 244);
  } else {
    app.board.slice(0, 8).forEach((row, i) => {
      ctx.font = '800 22px Arial';
      ctx.fillStyle = i === 0 ? '#f06414' : '#1e3a5f';
      const stars = row.stars ? ' ' + '★'.repeat(row.stars) + '☆'.repeat(3 - row.stars) : '';
      ctx.fillText(`${i + 1}. ${row.pilot} → ${row.airport}${stars}`, 430, 176 + i * 50);
      ctx.textAlign = 'right';
      ctx.fillText(`${row.score}`, 1170, 176 + i * 50);
      ctx.font = '700 15px Arial';
      ctx.fillStyle = '#64748b';
      if (row.date) ctx.fillText(row.date, 1170, 176 + i * 50 + 20);
      ctx.textAlign = 'left';
    });
    button(430, 596, 240, 52, '🗑 Reset Skor', () => {
      if (app.boardResetArmed) {
        app.board = [];
        try { localStorage.removeItem('kurir-langit-board'); } catch { /* abaikan */ }
        app.boardResetArmed = false;
      } else app.boardResetArmed = true;
    }, { fontSize: 16 });
    if (app.boardResetArmed) {
      ctx.fillStyle = '#c92a2a';
      ctx.font = '800 17px Arial';
      ctx.fillText('Tap sekali lagi untuk menghapus semua skor', 692, 630);
    }
  }
}


// ---------- Terbang ----------
function drawFlightScene(t, dt) {
  const state = app.flight;
  const { plane, paint } = selected();
  const airport = state.airport;
  const night = state.night;
  const horizon = drawSky(ctx, W, H, airport, night, t);
  // Awan mega mendung khas Cirebon melayang di langit penerbangan (parallax).
  const mmOff = (state.travelled * 0.12) % 1500;
  drawMegaMendungCloud(ctx, 1400 - mmOff, 96, 0.85, night ? '#274b7a' : '#1266c9', '#a8dcff');
  drawMegaMendungCloud(ctx, 1400 - ((mmOff + 760) % 1500), 150, 0.6, night ? '#3a2c5a' : '#f06414', '#ffc46b');
  drawLandmarkLayer(ctx, airport, horizon, W, state.travelled, night);
  drawTerrain(ctx, W, H, horizon, airport, state.travelled, state.lateral, night);
  if (app.view !== 'tower') {
    drawRunway(ctx, W, H, horizon, state, night);
    drawRings(ctx, W, horizon, state.rings, state, t);
    drawClouds(ctx, W, H, horizon, state.clouds, state, t, night);
  }
  if (state.weather === 'hujan') drawRain(t);
  if (Math.abs(state.windGust) > 4) drawWindStreaks(t, state.windGust);
  if (state.weather === 'berawan') {
    ctx.fillStyle = night ? 'rgba(20,36,64,0.35)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, W, horizon);
  }

  const frozen = app.hideHud; // pause: frame beku, tanpa shake acak
  const gustShake = frozen ? 0 : Math.min(0.35, Math.abs(state.windGust) / 60) + (state.weather === 'hujan' ? 0.12 : 0);
  const shakeX = frozen ? 0 : (Math.random() - 0.5) * (app.shake * 22 + gustShake * 14);
  const shakeY = frozen ? 0 : (Math.random() - 0.5) * (app.shake * 16 + gustShake * 10);

  if (app.view === 'chase') {
    const px = W / 2 + state.lateral * 90 + shakeX;
    const py = H * 0.62 - clamp(state.altitude - 260, -240, 320) * 0.16 + shakeY;
    // Bayangan pesawat di tanah
    const shadowScale = clamp(1.15 - state.altitude / 620, 0.32, 1.1);
    ctx.fillStyle = 'rgba(6,40,30,0.34)';
    ctx.beginPath();
    ctx.ellipse(px + 26, H * 0.9, 150 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jejak uap sayap
    if (state.speed > plane.cruise * 1.05) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(px + side * 185, py + 8);
        ctx.quadraticCurveTo(px + side * 210, py + 60, px + side * 195, py + 130);
        ctx.stroke();
      }
    }
    drawChasePlane(ctx, px, py, 1.06, plane, paint, state.bank, state.pitch, t, state.throttle);
    drawSpeedLines(ctx, W, H, clamp((state.throttle - 0.68) * 2.4, 0, 1), t);
  } else if (app.view === 'cockpit') {
    // Hidung pesawat terlihat di bawah kaca
    ctx.save();
    ctx.translate(W / 2 + shakeX, H * 0.68 + shakeY);
    ctx.rotate(state.bank * 0.16);
    const nose = ctx.createLinearGradient(0, -30, 0, 60);
    nose.addColorStop(0, paint.body);
    nose.addColorStop(1, paint.main);
    ctx.fillStyle = nose;
    ctx.beginPath();
    ctx.moveTo(-120, 66);
    ctx.quadraticCurveTo(-60, -26, 0, -34);
    ctx.quadraticCurveTo(60, -26, 120, 66);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = paint.accent;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-86, 42); ctx.quadraticCurveTo(0, 14, 86, 42); ctx.stroke();
    drawLogoBadge(ctx, 0, 16, 15, paint.main, paint.accent);
    if (plane.kind === 'prop') {
      ctx.fillStyle = 'rgba(220,240,255,0.3)';
      ctx.beginPath(); ctx.ellipse(0, -38, 130, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawCockpit(ctx, W, H, state, t);
  } else {
    drawTowerView(t, plane, paint);
  }

  updateAndDrawParticles(ctx, app.particles, dt);
  app.holdZones = [];
  if (app.hideHud) return; // pause: HUD + kontrol disembunyikan
  drawFlightHud(ctx, W, H, state, app.view, { viewLabelTimer: app.viewLabelTimer, bigText: app.bigText });
  // Banner radio ATC kecil di bawah kompas
  if (app.atcTimer > 0 && app.atcText) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, app.atcTimer);
    ctx.font = '800 16px "Courier New", monospace';
    const tw = Math.min(760, ctx.measureText(app.atcText).width + 92);
    ctx.fillStyle = 'rgba(4,32,20,0.85)';
    roundRect(ctx, W / 2 - tw / 2, 96, tw, 36, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(46,230,107,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.textAlign = 'center';
    ctx.fillText(`ATC: ${app.atcText}`, W / 2, 120);
    ctx.restore();
  }
  if (app.tutorialTimer > 0) {
    ctx.fillStyle = 'rgba(6,44,92,0.82)';
    roundRect(ctx, W / 2 - 360, H - 196, 720, 54, 27); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = `900 ${app.bigText ? 23 : 19}px Arial`;
    ctx.fillText('NAIK/TURUN kiri • GAS/REM kanan • geser = belok', W / 2, H - 162);
  }
  // Tombol overlay besar berlabel (diameter 68 canvas ≈ 45px di HP)
  overlayButton(58, 176, 34, '❚❚', 'PAUSE', enterPause);
  overlayButton(58, 262, 34, '◉', 'KAMERA', cycleView);
  // Kontrol sentuh transparan bulat berlabel
  touchButton(96, H - 196, 52, 'naik', '▲', 'NAIK', '#2e9e5b');
  touchButton(96, H - 76, 52, 'turun', '▼', 'TURUN', '#1266c9');
  touchButton(W - 96, H - 196, 52, 'gas', '»»', 'GAS', '#f06414');
  touchButton(W - 96, H - 76, 52, 'rem', '■', 'REM', '#c92a2a');
}

function touchButton(x, y, r, key, icon, label, color) {
  app.holdZones.push({ x, y, r, key });
  const active = app.touch[key];
  ctx.save();
  ctx.globalAlpha = active ? 0.92 : 0.58;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = active ? '#ffe066' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = active ? 4.5 : 2.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 24px Arial';
  ctx.fillText(icon, x, y - 2);
  ctx.font = '900 17px Arial';
  ctx.fillText(label, x, y + 24);
  ctx.restore();
}

function overlayButton(x, y, r, icon, label, action) {
  app.buttons.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, action });
  ctx.save();
  ctx.fillStyle = 'rgba(6,44,92,0.66)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 22px Arial';
  ctx.fillText(icon, x, y + 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 11.5px Arial';
  ctx.fillText(label, x, y + 21);
  ctx.restore();
}

function drawWindStreaks(t, gust) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  const dir = gust > 0 ? 1 : -1;
  for (let i = 0; i < 26; i++) {
    const y = ((i * 97 + t * 260) % H);
    const x = ((i * 211 + t * 900 * dir) % (W + 240)) - 120;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * (46 + Math.abs(gust) * 4), y + 6); ctx.stroke();
  }
  ctx.restore();
}
function drawRain(t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(190,225,255,0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const drops = app.quality === 'ringan' ? 80 : 170;
  for (let i = 0; i < drops; i++) {
    const x = ((i * 149 + t * 420) % (W + 80)) - 40;
    const y = ((i * 97 + t * 780) % H);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 26);
    ctx.stroke();
  }
  ctx.restore();
}

// POV bandara: menara ATC, landasan samping, truk + penerima menunggu paket.
function drawTowerView(t, plane, paint) {
  const state = app.flight;
  const airport = state.airport;
  const night = state.night;
  // Landasan horizontal di bawah
  const runwayY = H * 0.78;
  ctx.fillStyle = night ? '#1c3a2a' : '#58a860';
  ctx.fillRect(0, runwayY - 26, W, H - runwayY + 26);
  ctx.fillStyle = night ? '#141b24' : '#2f3542';
  ctx.beginPath();
  ctx.moveTo(0, runwayY);
  ctx.lineTo(W, runwayY - 34);
  ctx.lineTo(W, runwayY + 66);
  ctx.lineTo(0, runwayY + 96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.setLineDash([46, 34]);
  ctx.beginPath();
  ctx.moveTo(0, runwayY + 46);
  ctx.lineTo(W, runwayY + 14);
  ctx.stroke();
  ctx.setLineDash([]);
  // Lampu tepi
  for (let i = 0; i < 14; i++) {
    const lx = 40 + i * 92;
    const ly = runwayY + 92 - i * 2.4;
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Menara + terminal kiri
  drawAtcTower(ctx, 128, runwayY - 18, 1.7, night);
  ctx.fillStyle = night ? '#1d3552' : '#e8eef4';
  ctx.fillRect(196, runwayY - 92, 250, 74);
  ctx.fillStyle = night ? '#ffe9a8' : '#7ec8f7';
  for (let i = 0; i < 7; i++) ctx.fillRect(210 + i * 34, runwayY - 78, 24, 30);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(196, runwayY - 104, 250, 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${airport.code} ${airport.name.toUpperCase()}`, 321, runwayY - 93);
  drawLogoBadge(ctx, 321, runwayY - 52, 19);
  // Truk kurir + penerima melambai di kanan
  drawDeliveryTruck(ctx, 1006, runwayY + 30, 1.15, t);
  drawPilot(ctx, 1148, runwayY - 38, 0.78, PILOTS[1], UNIFORMS[0], t);
  ctx.fillStyle = night ? '#ffffff' : '#083a75';
  ctx.font = '800 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Penerima di hub', 1148, runwayY + 62);
  // Pesawat datang: posisi dari jarak + ketinggian
  const prog = clamp(1 - state.distance / 2400, 0, 1);
  const planeX = 180 + prog * 720;
  const planeY = runwayY - 250 + prog * 196 - clamp(state.altitude, 0, 420) * 0.32;
  const planeScale = 0.42 + prog * 0.95;
  // Bayangan
  ctx.fillStyle = 'rgba(6,40,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(planeX + 20, runwayY + 44 - prog * 18, 110 * planeScale, 13 * planeScale, 0, 0, Math.PI * 2);
  ctx.fill();
  drawSidePlane(ctx, planeX, planeY, planeScale, plane, paint, t);
  // Label jarak
  ctx.fillStyle = 'rgba(6,44,92,0.78)';
  roundRect(ctx, planeX - 92, planeY - 118 * planeScale - 34, 184, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Arial';
  ctx.fillText(state.distance > 60 ? `${Math.round(state.distance)} m • ALT ${Math.round(state.altitude)} ft` : 'MENYENTUH LANDASAN!', planeX, planeY - 118 * planeScale - 13);
}

function drawDeliveryTruck(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f4f8ff';
  roundRect(ctx, -86, -64, 116, 66, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,58,117,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawLogoBadge(ctx, -28, -34, 21);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KURIR', -28, -4);
  ctx.fillStyle = '#1266c9';
  ctx.beginPath();
  ctx.moveTo(30, 2); ctx.lineTo(30, -44);
  ctx.quadraticCurveTo(62, -42, 78, -18);
  ctx.lineTo(86, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.moveTo(38, -38); ctx.quadraticCurveTo(60, -36, 70, -20); ctx.lineTo(38, -20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(-86, -12, 172, 9);
  ctx.fillStyle = '#1c2733';
  for (const wx of [-52, 52]) {
    ctx.beginPath(); ctx.arc(wx, 6, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.arc(wx, 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c2733';
  }
  // Lampu strobo
  if (Math.sin(t * 6) > 0.4) {
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(44, -50, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- Pause / Settings / Akhir ----------
function dimOverlay() {
  ctx.fillStyle = 'rgba(6,28,58,0.62)';
  ctx.fillRect(0, 0, W, H);
}

function drawPaused() {
  app.hideHud = true;
  drawFlightScene(app.pauseTime, 0); // frame beku
  app.hideHud = false;
  app.buttons = [];
  app.holdZones = [];
  ctx.setTransform(app.renderScale, 0, 0, app.renderScale, 0, 0);
  dimOverlay();
  panelBox(W / 2 - 220, 118, 440, 484);
  drawKurirLangitLogo(ctx, W / 2, 206, 66, app.pauseTime);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 30px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSE', W / 2, 306);
  button(W / 2 - 150, 330, 300, 54, '▶  LANJUT TERBANG', resumeFlight, { primary: true, fontSize: 18 });
  button(W / 2 - 150, 396, 300, 48, '↻  Ulang Rute', startFlight, { fontSize: 16 });
  button(W / 2 - 150, 454, 300, 48, audio.enabled ? '🔊  Suara: ON' : '🔇  Suara: OFF',
    () => { audio.enabled = !audio.enabled; if (audio.enabled) audio.ensureStarted(); else audio.setFlightSound(0, 0, false); }, { fontSize: 16 });
  button(W / 2 - 150, 512, 300, 48, '🏠  Kembali ke Menu', () => { app.screen = 'menu'; app.menuPanel = null; }, { fontSize: 16 });
}

function drawSettings() {
  const { airport } = selected();
  const horizon = drawSky(ctx, W, H, airport, app.night, app.time);
  drawTerrain(ctx, W, H, horizon, airport, app.time * 120, 0, app.night);
  panelBox(W / 2 - 270, 36, 540, 648);
  drawKurirLangitLogo(ctx, W / 2, 116, 56, app.time);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('⚙ SETTINGS', W / 2, 206);
  const rows = [
    ['Suara mesin & efek', audio.enabled, () => { audio.enabled = !audio.enabled; if (audio.enabled) audio.ensureStarted(); }],
    ['Suara ATC & pilot', audio.voiceEnabled, () => { audio.voiceEnabled = !audio.voiceEnabled; }],
    ['Mode malam', app.night, () => { app.night = !app.night; }],
    ['Otomatis POV bandara saat final', app.autoTower, () => { app.autoTower = !app.autoTower; }],
    ['Mode RINGAN (HP kentang)', app.quality === 'ringan', () => { app.quality = app.quality === 'ringan' ? 'hd' : 'ringan'; applyQuality(); savePrefs(); }],
    ['Musik suasana', app.music, () => { app.music = !app.music; if (app.music) { audio.ensureStarted(); audio.startMusic(); } else audio.stopMusic(); savePrefs(); }],
    ['Getar mendarat', app.vibrate, () => { app.vibrate = !app.vibrate; savePrefs(); }],
    ['Teks besar', app.bigText, () => { app.bigText = !app.bigText; savePrefs(); }],
  ];
  rows.forEach(([label, value, action], i) => {
    const ry = 226 + i * 50;
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '800 17px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(label, W / 2 - 228, ry + 24);
    button(W / 2 + 128, ry, 100, 40, value ? 'ON ✓' : 'OFF', action,
      { selected: value, fontSize: 15 });
  });
  button(W / 2 - 130, 634, 260, 44, '✓  SIMPAN & KEMBALI', () => {
    if (app.flight && app.flight.phase === 'flying') { app.screen = 'paused'; app.pauseTime = app.time; } else app.screen = 'menu';
  }, { primary: true, fontSize: 16 });
}

function drawEnded(t) {
  const state = app.flight;
  const { pilot, plane, paint, uniform, airport } = selected();
  const horizon = drawSky(ctx, W, H, airport, state.night, t);
  drawLandmarkLayer(ctx, airport, horizon, W, 900, state.night);
  drawTerrain(ctx, W, H, horizon, airport, 2400, 0, state.night);
  const landed = state.phase === 'landed';
  if (landed) {
    // POV bandara merayakan: pesawat + truk + pilot + confetti
    ctx.fillStyle = state.night ? '#1c3a2a' : '#58a860';
    ctx.fillRect(0, H * 0.74, W, H * 0.26);
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(0, H * 0.8, W, 74);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.setLineDash([46, 34]);
    ctx.beginPath(); ctx.moveTo(0, H * 0.8 + 37); ctx.lineTo(W, H * 0.8 + 37); ctx.stroke();
    ctx.setLineDash([]);
    drawAtcTower(ctx, 110, H * 0.8, 1.55, state.night);
    drawSidePlane(ctx, 430, H * 0.8 - 62, 1.5, plane, paint, t);
    drawDeliveryTruck(ctx, 760, H * 0.8 + 26, 1.25, t);
    drawPilot(ctx, 930, H * 0.8 - 66, 1.05, pilot, uniform, t);
    drawPilot(ctx, 1040, H * 0.8 - 60, 0.95, PILOTS[1], UNIFORMS[0], t + 2);
    if (!app.confettiDone) {
      app.confettiDone = true;
      spawnParticles(app.particles, 640, 190, 150,
        ['#ff7a1a', '#1266c9', '#ffd43b', '#2ee66b', '#ff6b9d'], 330, 2.4, 300);
    }
  } else {
    drawMegaMendungCloud(ctx, 300, 150, 1.1, '#43536b', '#6b7c94');
    drawMegaMendungCloud(ctx, 980, 130, 0.95, '#43536b', '#6b7c94');
  }
  updateAndDrawParticles(ctx, app.particles, 1 / 60);

  dimOverlay();
  panelBox(W / 2 - 310, 40, 620, landed ? 448 : 366, 'rgba(255,255,255,0.96)');
  drawKurirLangitLogo(ctx, W / 2 - 246, 132, 56, t);
  ctx.textAlign = 'left';
  ctx.fillStyle = landed ? '#1d8a4c' : '#c92a2a';
  ctx.font = '900 34px Arial';
  ctx.fillText(landed ? 'PAKET TERANTAR! 🎉' : 'PENERBANGAN GAGAL', W / 2 - 140, 116);
  ctx.fillStyle = '#1e3a5f';
  ctx.font = '800 17px Arial';
  if (landed) {
    const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
    const grade = state.score >= 3400 ? 'S' : state.score >= 2900 ? 'A' : state.score >= 2400 ? 'B' : state.score >= 1900 ? 'C' : 'D';
    ctx.fillStyle = '#f59f00';
    ctx.font = '900 34px Arial';
    ctx.fillText(stars, W / 2 - 140, 156);
    ctx.fillStyle = grade === 'S' ? '#f06414' : '#1266c9';
    ctx.font = '900 40px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`GRADE ${grade}`, W / 2 + 272, 158);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '800 16.5px Arial';
    const b = state.breakdown;
    const rows = [
      [`Paket sampai hub ${airport.code}`, b.paket],
      [`Sentuhan ${state.touchdown.label.toLowerCase()} (${state.touchdown.score}/100)`, b.sentuhan],
      [`Ring bonus × ${state.ringsTaken}`, b.ring],
      [`Bonus waktu (${Math.round(state.time)} dtk)`, b.waktu],
      [`Sisa bahan bakar ${Math.round(state.fuel)}%`, b.bahanBakar],
      [`Badan pesawat ${Math.round(state.hull)}%`, b.badan],
    ];
    if (state.dailyDone) rows.push([`⭐ Misi harian selesai`, state.daily.reward]);
    rows.forEach(([label, value], i) => {
      ctx.textAlign = 'left';
      ctx.fillText(label, W / 2 - 292, 212 + i * 30);
      ctx.textAlign = 'right';
      ctx.fillText(`+${value}`, W / 2 + 292, 212 + i * 30);
    });
    const totalY = 212 + rows.length * 30 + 10;
    ctx.strokeStyle = 'rgba(8,58,117,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 292, totalY - 22); ctx.lineTo(W / 2 + 292, totalY - 22); ctx.stroke();
    ctx.fillStyle = '#083a75';
    ctx.font = '900 26px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('SKOR AKHIR', W / 2 - 292, totalY + 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.score}`, W / 2 + 292, totalY + 8);
    ctx.font = '700 14px Arial';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText(`${pilot.name} • ${plane.name} • ${airport.name} • paket lanjut naik truk hub.`, W / 2 - 292, totalY + 38);
  } else {
    ctx.font = '800 18px Arial';
    wrapText(state.crashReason || 'Pesawat tidak sampai.', W / 2 - 140, 160, 430, 26);
    ctx.font = '700 15.5px Arial';
    ctx.fillStyle = '#475569';
    wrapText('Tips: kurangi throttle saat final, sejajarkan garis tengah, sentuh zona hijau dengan kecepatan hijau. Hindari awan petir gelap.', W / 2 - 292, 252, 584, 24);
    ctx.fillStyle = '#083a75';
    ctx.font = '900 22px Arial';
    ctx.fillText(`Skor: ${state.score}   Ring: ${state.ringsTaken}/7`, W / 2 - 292, 340);
  }
  const btnY = landed ? 512 : 432;
  button(W / 2 - 300, btnY, 196, 56, '↻  LAGI (R)', startFlight, { primary: true, fontSize: 16 });
  button(W / 2 - 94, btnY, 196, 56, '➡  RUTE BERIKUTNYA', () => {
    app.airportIndex = (app.airportIndex + 1) % AIRPORTS.length;
    startFlight();
  }, { fontSize: 15 });
  button(W / 2 + 112, btnY, 188, 56, '🏠  MENU (M)', () => { app.screen = 'menu'; app.menuPanel = null; }, { fontSize: 16 });
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
}

// ---------- Event penerbangan ----------
function handleFlightEvents() {
  const state = app.flight;
  if (!state) return;
  for (const ev of state.events.splice(0)) {
    if (ev.type === 'ring') {
      audio.ringChime();
      spawnParticles(app.particles, W / 2, H * 0.42, 34,
        ['#ffd43b', '#fff3bf', '#ff7a1a'], 190, 0.9, 160);
    } else if (ev.type === 'storm') {
      audio.stormHit();
      if (app.vibrate && navigator.vibrate) navigator.vibrate(50);
      app.shake = 1;
      spawnParticles(app.particles, W / 2, H * 0.55, 26,
        ['#ffe066', '#6b7c94', '#ffffff'], 240, 0.7, 120);
    } else if (ev.type === 'warning') {
      audio.warning();
    } else if (ev.type === 'atc') {
      const lines = [
        state.airport.atc,
        `${state.airport.code} Tower, paket Kurir Langit, lanjutkan pendekatan.`,
        'Final approach, jaga glide path, kecepatan hijau.',
        'Cleared to land! Landasan bebas, truk hub menunggu.',
      ];
      app.atcText = lines[ev.stage] || lines[0];
      app.atcTimer = 4.5;
      audio.speakAtc(app.atcText);
    } else if (ev.type === 'weather') {
      if (ev.weather === 'hujan') state.message = 'Cuaca berubah: hujan ringan, angin menguat';
      else if (ev.weather === 'berawan') state.message = 'Cuaca berubah: berawan';
      else state.message = 'Cuaca cerah kembali';
      state.messageTimer = 2.4;
    } else if (ev.type === 'touchdown') {
      audio.touchdown(ev.score >= 65);
      if (app.vibrate && navigator.vibrate) navigator.vibrate(ev.score >= 65 ? 35 : [60, 40, 60]);
      app.shake = ev.score >= 65 ? 0.25 : 0.7;
      spawnParticles(app.particles, W / 2, H * 0.78, 44,
        ['#ffffff', '#dbeafe', '#ffd43b'], 170, 0.9, 240);
      if (app.autoTower) app.view = 'tower';
      audio.speakPilot(state.pilot, ev.score >= 85 ? 'Mendarat mulus! Paket aman.' : 'Sudah menyentuh landasan, rem pelan-pelan.');
    } else if (ev.type === 'landed') {
      audio.fanfare();
      finishToEnded();
    } else if (ev.type === 'crash') {
      audio.crash();
      app.shake = 1.2;
      spawnParticles(app.particles, W / 2, H * 0.7, 60,
        ['#ff7a1a', '#6b7c94', '#2f3542'], 260, 1.3, 320);
      setTimeout(finishToEnded, 900);
    }
  }
}

function finishToEnded() {
  const state = app.flight;
  if (!state || app.screen === 'ended') return;
  app.screen = 'ended';
  audio.setFlightSound(0, 0, false);
  if (state.phase === 'landed' && !app.endSaved) {
    app.endSaved = true;
    const prevStars = app.routeStars[state.airport.code] || 0;
    if (state.stars > prevStars) {
      app.routeStars[state.airport.code] = state.stars;
      try { localStorage.setItem('kurir-langit-route-stars', JSON.stringify(app.routeStars)); } catch { /* abaikan */ }
    }
    app.board = saveLeaderboard(window.localStorage, {
      pilot: `${state.pilot.name} "${state.pilot.callsign}"`,
      airport: state.airport.code,
      score: state.score,
      stars: state.stars,
      date: new Date().toISOString().slice(0, 10),
    });
    announce(`Paket terantar ke ${state.airport.name}. Skor akhir ${state.score}.`);
  } else {
    announce(`Penerbangan gagal. ${state.crashReason || ''}`);
  }
}

// ---------- Shot mode untuk screenshot asli ----------
function setupShot() {
  if (!shotMode) return false;
  if (shotMode === 'settings') { app.screen = 'settings'; return true; }
  if (shotMode === 'board') { app.screen='menu'; app.menuPanel='board'; return true; }
  if (shotMode.startsWith('menu')) {
    app.screen = 'menu';
    app.airportIndex = 3;
    const panel = shotMode.split('-')[1];
    if (['pilot', 'plane', 'route', 'help', 'board'].includes(panel)) app.menuPanel = panel;
    return true;
  }
  const { pilot, plane, airport } = selected();
  if (['chase','cockpit','tower','ended','pause'].includes(shotMode)) {
    app.airportIndex = shotMode === 'cockpit' ? 1 : 3;
    const sel = selected();
    app.flight = createFlight({
      airport: sel.airport, pilot: sel.pilot, plane: sel.plane,
      daily: app.daily, seed: 19, night: shotMode === 'tower',
    });
    const s = app.flight;
    if (shotMode === 'chase' || shotMode === 'pause') {
      s.travelled = sel.airport.distance - 980;
      s.distance = 980;
      s.altitude = 78;
      s.speed = 132;
      s.throttle = 0.78;
      s.lateral = -0.14;
      s.bank = -0.24;
      s.pitch = 0.08;
      s.score = 1150;
      s.ringsTaken = 4;
      s.fuel = 68;
      s.message = 'Final Ngurah Rai — zona hijau di depan!';
      s.messageTimer = 99;
      app.view = 'chase';
      app.screen = 'flying';
      app.atcText = 'DPS Tower, paket Kurir Langit, lanjutkan pendekatan.';
      app.atcTimer = 99;
      app.viewLabelTimer = 99;
      if (shotMode === 'pause') { app.screen = 'paused'; app.pauseTime = 3; }
    } else if (shotMode === 'cockpit') {
      s.travelled = sel.airport.distance - 720;
      s.distance = 720;
      s.altitude = 54;
      s.speed = 104;
      s.throttle = 0.52;
      s.lateral = 0.16;
      s.bank = 0.1;
      s.pitch = -0.12;
      s.score = 980;
      s.ringsTaken = 3;
      s.fuel = 54;
      s.message = 'Cleared to land — kecepatan hijau!';
      s.messageTimer = 99;
      app.view = 'cockpit';
      app.screen = 'flying';
    } else if (shotMode === 'tower') {
      s.travelled = sel.airport.distance - 620;
      s.distance = 620;
      s.altitude = 48;
      s.speed = 98;
      s.throttle = 0.48;
      s.lateral = 0.04;
      s.score = 1420;
      s.ringsTaken = 5;
      s.fuel = 61;
      s.message = 'POV bandara: pesawat datang, truk hub siap!';
      s.messageTimer = 99;
      app.view = 'tower';
      app.screen = 'flying';
    } else {
      s.phase = 'landed';
      s.time = 68;
      s.fuel = 57;
      s.hull = 100;
      s.ringsTaken = 5;
      s.touchdown = { sink: 9, speed: 96, center: 6, score: 92, label: 'MENDARAT MULUS!' };
      s.breakdown = { paket: 1000, sentuhan: 1104, ring: 750, waktu: 260, bahanBakar: 228, badan: 300 };
      s.score = 3642;
      s.stars = 3;
      s.dailyDone = false;
      app.screen = 'ended';
      app.endSaved = true;
    }
    return true;
  }
  return false;
}

// ---------- Loop utama ----------
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  app.time += dt;
  app.buttons = [];
  ctx.setTransform(app.renderScale, 0, 0, app.renderScale, 0, 0);
  if (app.shake > 0) app.shake = Math.max(0, app.shake - dt * 2.2);

  if (app.screen === 'menu') {
    drawMenu(app.time);
  } else if (app.screen === 'settings') {
    drawSettings();
  } else if (app.screen === 'flying') {
    const state = app.flight;
    if (!shotMode) {
      if (app.tutorialTimer > 0) { app.tutorialTimer -= dt; if (app.tutorialTimer <= 0 && !app.tutorialDone) { app.tutorialDone = true; savePrefs(); } }
      if (app.viewLabelTimer > 0) app.viewLabelTimer -= dt;
      if (app.atcTimer > 0) app.atcTimer -= dt;
      if (app.stormWarnCooldown > 0) app.stormWarnCooldown -= dt;
      // Peringatan awan petir sebelum kena: awan badai di depan & sejalur.
      const danger = state.clouds.find((c) => c.storm && !c.hit
        && c.z - state.travelled > 260 && c.z - state.travelled < 780
        && Math.abs(c.x / 150 - state.lateral) < 0.75
        && Math.abs(c.alt - state.altitude) < 130);
      if (danger && app.stormWarnCooldown <= 0) {
        app.stormWarnCooldown = 4;
        state.message = '⚠ AWAN PETIR DI DEPAN — belok / ubah ketinggian!';
        state.messageTimer = 2.2;
        audio.warning();
        if (app.vibrate && navigator.vibrate) navigator.vibrate(30);
      }
      stepFlight(state, readInput(), dt);
      handleFlightEvents();
      audio.setFlightSound(state.throttle, state.speed, state.phase === 'flying' || state.phase === 'rolling', state.windGust);
      // Kokpit otomatis saat final bila masih chase dan sangat dekat? Tetap pilihan pilot:
      // hanya POV bandara otomatis setelah touchdown (di event).
    }
    if (app.screen === 'flying') drawFlightScene(app.time, dt);
    else if (app.screen === 'ended') drawEnded(app.time);
  } else if (app.screen === 'paused') {
    if (!shotMode) pollGamepad();
    drawPaused();
  } else if (app.screen === 'ended') {
    drawEnded(app.time);
  }
  requestAnimationFrame(frame);
}

applyQuality();
setupShot();
announce('Kurir Langit: pilih pilot, pesawat, rute, lalu MULAI TERBANG.');
requestAnimationFrame(frame);
