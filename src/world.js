// Dunia Kurir Langit: langit, terrain pseudo-3D, landasan, awan, ring, partikel.
import { drawLandmark, drawAtcTower } from './art.js';
import { drawMegaMendungCloud } from './logo.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const skyCache = new Map();
function skyGradient(ctx, horizon, airport, night) {
  const key = `${night ? 'malam' : airport.time + airport.sky.join()}:${Math.round(horizon)}`;
  if (!skyCache.has(key)) {
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (night) {
      sky.addColorStop(0, '#06122b'); sky.addColorStop(0.7, '#12315e'); sky.addColorStop(1, '#2a4a7a');
    } else if (airport.time === 'senja') {
      sky.addColorStop(0, '#3d7ac2'); sky.addColorStop(0.55, '#f2a65a'); sky.addColorStop(1, '#ffe3b3');
    } else {
      sky.addColorStop(0, airport.sky[0]); sky.addColorStop(1, airport.sky[1]);
    }
    skyCache.set(key, sky);
  }
  return skyCache.get(key);
}
let sunGlow = null, sunGlowKey = '';
export function drawSky(ctx, w, h, airport, night, t) {
  const horizon = h * 0.58;
  const sky = skyGradient(ctx, horizon, airport, night);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 2);
  if (night) {
    const rng = makeRng(4242);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 130; i++) {
      const sx = rng() * w, sy = rng() * horizon * 0.85;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
    // Bulan sabit
    ctx.fillStyle = '#f6ecd2';
    ctx.beginPath(); ctx.arc(w * 0.84, h * 0.13, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a1e40';
    ctx.beginPath(); ctx.arc(w * 0.84 + 15, h * 0.13 - 8, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    const sunX = airport.time === 'senja' ? w * 0.78 : w * 0.84;
    const sunY = airport.time === 'senja' ? horizon - 66 : h * 0.13;
    const gk = Math.round(sunX) + ':' + Math.round(sunY);
    if (sunGlowKey !== gk) {
      sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
      sunGlow.addColorStop(0, 'rgba(255,246,200,0.95)');
      sunGlow.addColorStop(0.25, 'rgba(255,224,140,0.55)');
      sunGlow.addColorStop(1, 'rgba(255,224,140,0)');
      sunGlowKey = gk;
    }
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  }
  return horizon;
}

// Terrain perspektif: petak sawah / kota / laut / danau bergerak mendekat.
export function drawTerrain(ctx, w, h, horizon, airport, scroll, lateral, night) {
  const rows = 15;
  for (let i = rows - 1; i >= 0; i--) {
    const p0 = i / rows, p1 = (i + 1) / rows;
    const y0 = horizon + Math.pow(p0, 1.9) * (h - horizon);
    const y1 = horizon + Math.pow(p1, 1.9) * (h - horizon);
    const band = Math.floor(scroll / 90) + i;
    const cols = 9;
    for (let c = 0; c < cols; c++) {
      const spread0 = 0.16 + p0 * 1.5, spread1 = 0.16 + p1 * 1.5;
      const cx = w / 2 - lateral * (30 + p0 * 160);
      const x0 = cx + (c / cols - 0.5) * w * 2 * spread0;
      const x1 = cx + ((c + 1) / cols - 0.5) * w * 2 * spread0;
      const x2 = cx + ((c + 1) / cols - 0.5) * w * 2 * spread1;
      const x3 = cx + (c / cols - 0.5) * w * 2 * spread1;
      ctx.fillStyle = terrainColor(airport, band, c, night);
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x2, y1); ctx.lineTo(x3, y1);
      ctx.closePath(); ctx.fill();
    }
  }
  // Kilau air untuk rute laut/danau/jembatan
  if (airport.terrain === 'laut' || airport.terrain === 'danau' || airport.terrain === 'jembatan') {
    ctx.strokeStyle = night ? 'rgba(160,210,255,0.35)' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    const rng = makeRng(777);
    for (let i = 0; i < 26; i++) {
      const px = rng() * w;
      const py = horizon + 14 + rng() * (h - horizon - 30);
      const len = 14 + (py - horizon) * 0.16;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + len, py); ctx.stroke();
    }
  }
}

function terrainColor(airport, band, col, night) {
  const hash = ((band * 31 + col * 17) % 7 + 7) % 7;
  let palette;
  if (airport.terrain === 'sawah') {
    palette = ['#7cc24f', '#69b84e', '#93d35e', '#4f9e46', '#a8dc6e', '#5cab52', '#86c957'];
  } else if (airport.terrain === 'kota') {
    palette = ['#7fae56', '#8a9a5b', '#6f9e52', '#97a86a', '#7aa95c', '#87a05e', '#749e57'];
  } else if (airport.terrain === 'laut') {
    palette = ['#2e8fb8', '#35a3c9', '#58a860', '#2b84ad', '#3fae6b', '#2e97bd', '#4aa864'];
    if (col > 2 && col < 6) palette = ['#2e8fb8', '#35a3c9', '#2b84ad', '#3db1d6', '#2e97bd', '#35a3c9', '#2b84ad'];
  } else if (airport.terrain === 'danau') {
    palette = ['#5da457', '#2e7fa8', '#6db35f', '#3589b5', '#4f9e57', '#2b76a0', '#65aa5c'];
    if (col >= 3 && col <= 5) palette = ['#2e7fa8', '#3589b5', '#2b76a0', '#3d94c2', '#2e7fa8', '#3589b5', '#2b76a0'];
  } else {
    palette = ['#4f9e57', '#2e8fb8', '#5cab62', '#35a3c9', '#57a86a', '#2b84ad', '#63b36e'];
  }
  const base = palette[hash];
  if (!night) return base;
  const n = parseInt(base.slice(1), 16);
  const dim = (v) => Math.round(v * 0.34);
  return `rgb(${dim(n >> 16)},${dim((n >> 8) & 0xff)},${dim(n & 0xff)})`;
}

// Landasan tujuan: trapesium perspektif, marka, lampu, threshold, nomor landasan.
export function drawRunway(ctx, w, h, horizon, state, night) {
  const dist = Math.max(0, state.distance);
  const closeness = Math.max(0, Math.min(1, 1 - dist / 2600));
  if (closeness <= 0.01) return;
  const scale = 0.12 + Math.pow(closeness, 1.6) * 1.15;
  const cx = w / 2 - state.lateral * (60 + closeness * 420);
  const topY = horizon + 6 + closeness * 30;
  const botY = Math.min(h + 90, topY + scale * (h - horizon) * 1.35);
  const topHalf = 16 * scale + 6;
  const botHalf = (150 + closeness * 210) * scale;
  // Apron rumput terang di sekeliling
  ctx.fillStyle = night ? 'rgba(24,64,40,0.9)' : 'rgba(120,200,90,0.85)';
  ctx.beginPath();
  ctx.moveTo(cx - topHalf * 2.4, topY);
  ctx.lineTo(cx + topHalf * 2.4, topY);
  ctx.lineTo(cx + botHalf * 1.7, botY);
  ctx.lineTo(cx - botHalf * 1.7, botY);
  ctx.closePath(); ctx.fill();
  // Aspal
  const asphalt = ctx.createLinearGradient(0, topY, 0, botY);
  asphalt.addColorStop(0, night ? '#232c38' : '#4a5568');
  asphalt.addColorStop(1, night ? '#141b24' : '#2f3542');
  ctx.fillStyle = asphalt;
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, topY);
  ctx.lineTo(cx + topHalf, topY);
  ctx.lineTo(cx + botHalf, botY);
  ctx.lineTo(cx - botHalf, botY);
  ctx.closePath(); ctx.fill();
  // Garis tepi + lampu landasan
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, scale * 4);
    ctx.beginPath();
    ctx.moveTo(cx + side * topHalf * 0.92, topY);
    ctx.lineTo(cx + side * botHalf * 0.94, botY);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const p = i / 8;
      const ly = topY + (botY - topY) * p;
      const lx = cx + side * (topHalf + (botHalf - topHalf) * p) * 1.06;
      const r = 1.6 + p * scale * 5;
      const glow = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, r * 3.2);
      glow.addColorStop(0, night ? '#ffe9a8' : '#fff7cc');
      glow.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, r * 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Marka tengah putus-putus
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    const p0 = 0.1 + i * 0.13, p1 = p0 + 0.065;
    const y0 = topY + (botY - topY) * p0, y1 = topY + (botY - topY) * p1;
    const hw0 = (topHalf + (botHalf - topHalf) * p0) * 0.045 + 1;
    const hw1 = (topHalf + (botHalf - topHalf) * p1) * 0.045 + 1;
    ctx.beginPath();
    ctx.moveTo(cx - hw0, y0); ctx.lineTo(cx + hw0, y0);
    ctx.lineTo(cx + hw1, y1); ctx.lineTo(cx - hw1, y1);
    ctx.closePath(); ctx.fill();
  }
  // Threshold piano keys + zona sentuh hijau
  const thY = topY + (botY - topY) * 0.06;
  const thHalf = topHalf + (botHalf - topHalf) * 0.06;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i++) {
    const kx = cx - thHalf * 0.82 + i * thHalf * 0.235;
    ctx.fillRect(kx, thY, thHalf * 0.13, Math.max(3, scale * 20));
  }
  if (closeness > 0.35) {
    const zoneY = topY + (botY - topY) * 0.24;
    const zoneHalf = topHalf + (botHalf - topHalf) * 0.24;
    ctx.fillStyle = 'rgba(46,230,107,0.4)';
    ctx.beginPath();
    ctx.moveTo(cx - zoneHalf * 0.8, zoneY);
    ctx.lineTo(cx + zoneHalf * 0.8, zoneY);
    ctx.lineTo(cx + zoneHalf * 0.92, zoneY + scale * 46);
    ctx.lineTo(cx - zoneHalf * 0.92, zoneY + scale * 46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(11, scale * 30)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(state.runwayNumber, cx, zoneY + scale * 86);
  }
  // PAPI lights: merah/putih menunjukkan glide path
  if (closeness > 0.25) {
    const papiY = topY + (botY - topY) * 0.2;
    const papiX = cx - (topHalf + (botHalf - topHalf) * 0.2) * 1.28;
    const idealAlt = dist * 0.055;
    const diff = state.altitude - idealAlt;
    for (let i = 0; i < 4; i++) {
      const white = diff > (i - 1.5) * 14;
      ctx.fillStyle = white ? '#ffffff' : '#ff4040';
      ctx.beginPath();
      ctx.arc(papiX + i * (7 + scale * 9), papiY, 3 + scale * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Terminal + menara di sisi landasan saat dekat
  if (closeness > 0.3) {
    const tx = cx + botHalf * 1.55;
    const ty = topY + (botY - topY) * 0.32;
    drawAtcTower(ctx, tx, ty, 0.55 + closeness * 0.75, night);
    ctx.fillStyle = night ? '#1d3552' : '#e8eef4';
    const tw2 = 120 * scale + 30, th2 = 30 * scale + 10;
    ctx.fillRect(tx - tw2 - 26 * scale, ty - th2, tw2, th2);
    ctx.fillStyle = night ? '#ffe9a8' : '#7ec8f7';
    for (let i = 0; i < 6; i++) ctx.fillRect(tx - tw2 - 18 * scale + i * tw2 / 6, ty - th2 + 6, tw2 / 9, th2 * 0.45);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(tx - tw2 - 26 * scale, ty - th2 - 7, tw2, 7);
  }
  return { cx, topY, botY, closeness };
}

// Awan mega mendung parallax + awan petir gelap dengan kilat.
export function drawClouds(ctx, w, h, horizon, clouds, state, t, night) {
  const sorted = [...clouds].sort((a, b) => b.z - a.z);
  for (const cloud of sorted) {
    const rel = cloud.z - state.travelled;
    if (rel < -120 || rel > 3200) continue;
    const p = 1 - rel / 3200;
    const scale = 0.1 + Math.pow(Math.max(0, p), 2.1) * 0.82;
    const cx = w / 2 + (cloud.x - state.lateral * 90) * (0.25 + p * 1.5);
    const cy = horizon - 40 - cloud.alt * (0.25 + p) + (state.altitude - 260) * p * 0.22;
    if (cx < -260 || cx > w + 260 || cy < -180 || cy > h + 80) continue;
    if (cloud.storm) {
      drawStormCloud(ctx, cx, cy, scale, t, cloud.seed, night);
    } else {
      ctx.globalAlpha = night ? 0.55 : 0.92;
      const main = cloud.orange ? '#f06414' : '#1266c9';
      const light = cloud.orange ? '#ffc46b' : '#a8dcff';
      drawMegaMendungCloud(ctx, cx, cy, scale * (night ? 0.8 : 1), night ? '#274b7a' : main, night ? '#3d6396' : light);
      ctx.globalAlpha = 1;
    }
  }
}

function drawStormCloud(ctx, x, y, s, t, seed, night) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const lobes = [[-52, 10, 34], [-18, -14, 42], [24, -18, 40], [56, 6, 30], [4, 16, 44]];
  for (const [lx, ly, r] of lobes) {
    const g = ctx.createRadialGradient(lx - r * 0.3, ly - r * 0.45, r * 0.12, lx, ly, r);
    g.addColorStop(0, night ? '#3a4a63' : '#6b7c94');
    g.addColorStop(0.65, night ? '#232f45' : '#43536b');
    g.addColorStop(1, '#1c2733');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill();
  }
  // Spiral mega mendung gelap
  ctx.strokeStyle = 'rgba(190,215,245,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4.2; a += 0.22) {
    const rr = 20 * (1 - a / (Math.PI * 5));
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr * 0.82;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Hujan miring
  ctx.strokeStyle = 'rgba(160,210,255,0.5)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const rx = -56 + i * 14;
    const ry = 34 + ((t * 260 + seed * 37 + i * 23) % 30);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20); ctx.stroke();
  }
  // Kilat berkala
  const flash = Math.sin(t * 2.7 + seed * 9) > 0.86;
  if (flash) {
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 26); ctx.lineTo(-8, 62); ctx.lineTo(2, 62);
    ctx.lineTo(-12, 98); ctx.lineTo(16, 54); ctx.lineTo(5, 54);
    ctx.lineTo(18, 26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Ring bonus target di jalur terbang.
export function drawRings(ctx, w, horizon, rings, state, t) {
  for (const ring of rings) {
    if (ring.taken) continue;
    const rel = ring.z - state.travelled;
    if (rel < -60 || rel > 3000) continue;
    const p = 1 - rel / 3000;
    const scale = 0.14 + Math.pow(Math.max(0, p), 2) * 1.05;
    const cx = w / 2 + (ring.x - state.lateral * 90) * (0.25 + p * 1.5);
    const cy = horizon - 30 - ring.alt * (0.25 + p) + (state.altitude - 260) * p * 0.22;
    const r = 46 * scale;
    if (cx < -140 || cx > w + 140) continue;
    const pulse = 1 + Math.sin(t * 4 + ring.z) * 0.05;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.5);
    glow.addColorStop(0, 'rgba(255,212,59,0)');
    glow.addColorStop(0.75, 'rgba(255,212,59,0.35)');
    glow.addColorStop(1, 'rgba(255,212,59,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(3, 9 * scale);
    ctx.strokeStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, 3.5 * scale);
    ctx.strokeStyle = '#fff3bf';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
    // Paket kecil di tengah ring
    if (scale > 0.4) {
      ctx.fillStyle = '#f2b26b';
      const bs = 17 * scale;
      ctx.fillRect(-bs / 2, -bs / 2, bs, bs);
      ctx.fillStyle = '#a8642a';
      ctx.fillRect(-2 * scale, -bs / 2, 4 * scale, bs);
    }
    ctx.restore();
  }
}

export function spawnParticles(list, x, y, count, colors, speed = 160, life = 0.9, gravity = 220) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    list.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.45,
      life: life * (0.6 + Math.random() * 0.7),
      age: 0,
      size: 3 + Math.random() * 6,
      color: colors[i % colors.length],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
      gravity,
    });
  }
}

export function updateAndDrawParticles(ctx, list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) { list.splice(i, 1); continue; }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Garis kecepatan di tepi layar saat throttle tinggi.
export function drawSpeedLines(ctx, w, h, intensity, t) {
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.32 * intensity})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const rng = makeRng(Math.floor(t * 18) + 5);
  for (let i = 0; i < 22; i++) {
    const side = rng() < 0.5 ? 0 : 1;
    const y = rng() * h;
    const len = 50 + rng() * 130 * intensity;
    const x = side ? w - rng() * w * 0.16 : rng() * w * 0.16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (side ? len : -len), y + (rng() - 0.5) * 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLandmarkLayer(ctx, airport, horizon, w, scroll, night) {
  drawLandmark(ctx, airport, horizon, w, scroll, night);
}
