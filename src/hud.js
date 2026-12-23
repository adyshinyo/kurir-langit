// HUD penerbangan + kokpit: instrumen menyala ALT/SPD/HDG, fuel, hull, kompas.
import { headingLabel } from './data.js';
import { roundRect } from './logo.js';
import { clamp } from './game.js';

export function drawFlightHud(ctx, w, h, state, view, opts = {}) {
  const airport = state.airport;
  // Panel kiri atas: ALT / SPD / HDG besar terbaca
  panel(ctx, 16, 14, 276, 104);
  ctx.textAlign = 'left';
  hudValue(ctx, 30, 44, 'ALT', `${Math.round(state.altitude)}`, 'ft');
  // SPD zona aman saat final: hijau pas, kuning hati-hati, merah bahaya.
  const ideal = state.plane.cruise * 0.78;
  const spdDiff = Math.abs(state.speed - ideal);
  const spdColor = state.distance >= 2600 ? '#ffffff'
    : spdDiff <= 18 ? '#2ee66b' : spdDiff <= 38 ? '#ffd43b' : '#ff5a5a';
  hudValue(ctx, 118, 44, 'SPD', `${Math.round(state.speed)}`, 'kt', spdColor);
  hudValue(ctx, 202, 44, 'HDG', `${String(Math.round((state.heading % 360 + 360) % 360)).padStart(3, '0')}°`, headingLabel(state.heading));
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = `800 ${opts.bigText ? 16 : 14}px Arial`;
  ctx.fillText(`VS ${state.verticalSpeed >= 0 ? '+' : ''}${Math.round(state.verticalSpeed * 6)}`, 30, 80);
  ctx.fillText('GAS', 138, 80);
  bar(ctx, 182, 69, 92, 12, state.throttle, '#ffb020');
  ctx.fillText(`ANGIN ${state.windGust > 2 ? '→' : state.windGust < -2 ? '←' : '•'} ${Math.round(state.wind)}kt`, 30, 104);
  ctx.fillText(state.weather === 'hujan' ? 'HUJAN' : state.weather === 'berawan' ? 'BERAWAN' : 'CERAH', 138, 104);

  // Panel kanan atas: tujuan, jarak, skor, ring
  panel(ctx, w - 268, 14, 252, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd43b';
  ctx.font = '900 19px Arial';
  ctx.fillText(`${airport.code} • ${airport.name}`, w - 30, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px Arial';
  const distText = state.distance >= 1000
    ? `${(state.distance / 1000).toFixed(1)} km ke landasan`
    : `${Math.round(state.distance)} m — FINAL!`;
  ctx.fillText(distText, w - 30, 66);
  ctx.font = '700 14px Arial';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Skor ${state.score}   Ring ${state.ringsTaken}/7`, w - 30, 88);
  ctx.fillText(`Paket: ${state.phase === 'landed' ? 'TERANTAR ✓' : 'di pesawat'}`, w - 30, 108);

  // Fuel + hull kiri bawah (di kokpit cukup instrumen dashboard)
  if (view !== 'cockpit') {
  panel(ctx, 176, h - 76, 216, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Arial';
  ctx.fillText('BBM', 184, h - 46);
  bar(ctx, 226, h - 58, 120, 12, state.fuel / 100, state.fuel < 22 ? '#ff4040' : '#2ee66b');
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(state.fuel)}%`, 382, h - 46);
  ctx.textAlign = 'left';
  ctx.fillText('BDN', 184, h - 22);
  bar(ctx, 226, h - 34, 120, 12, state.hull / state.plane.hull, state.hull < 40 ? '#ff4040' : '#4db2ff');
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(state.hull)}%`, 382, h - 22);
  ctx.textAlign = 'left';
  }

  // Kompas strip tengah atas (ramping)
  drawCompassStrip(ctx, w / 2, 28, state.heading);
  // Progress rute: garis + pesawat bergerak + bandara tujuan
  {
    const px0 = w / 2 - 210, px1 = w / 2 + 210, py = 66;
    const prog = Math.max(0, Math.min(1, state.travelled / airport.distance));
    ctx.fillStyle = 'rgba(6,34,72,0.66)';
    roundRect(ctx, px0 - 14, py - 13, (px1 - px0) + 28, 26, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px1, py); ctx.stroke();
    ctx.strokeStyle = '#2ee66b';
    ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px0 + (px1 - px0) * prog, py); ctx.stroke();
    ctx.font = '15px Arial'; ctx.textAlign = 'center';
    ctx.fillText('✈', px0 + (px1 - px0) * prog, py + 5);
    ctx.fillStyle = '#ffd43b'; ctx.font = '900 13px Arial';
    ctx.fillText(airport.code, px1 + 2, py - 16 + 13);
  }

  // Indikator glide path + garis tengah saat final
  if (state.distance < 2600 && state.phase === 'flying') {
    const idealAlt = state.distance * 0.055;
    const diff = clamp((state.altitude - idealAlt) / 160, -1, 1);
    const gx = w - 62, gy = h * 0.46;
    panel(ctx, gx - 46, gy - 92, 92, 184);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '800 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GLIDE', gx, gy - 72);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx, gy - 58); ctx.lineTo(gx, gy + 58); ctx.stroke();
    ctx.fillStyle = '#2ee66b';
    ctx.fillRect(gx - 14, gy - 3, 28, 6);
    const dotY = gy - diff * 54;
    ctx.fillStyle = Math.abs(diff) < 0.22 ? '#2ee66b' : '#ffd43b';
    ctx.beginPath(); ctx.arc(gx, dotY, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#083a75'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11.5px Arial';
    ctx.fillText(diff > 0.22 ? 'TINGGI' : diff < -0.22 ? 'RENDAH' : 'PAS!', gx, gy + 80);
  }

  // Pesan tengah
  if (state.message && state.messageTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.font = '900 23px Arial';
    ctx.textAlign = 'center';
    const tw = Math.min(w - 80, ctx.measureText(state.message).width + 40);
    panel(ctx, w / 2 - tw / 2, 142, tw, 42, 'rgba(6,44,92,0.82)');
    ctx.fillStyle = '#ffe066';
    ctx.fillText(state.message, w / 2, 170);
    ctx.restore();
  }

  // Label view: hanya 2 detik setelah ganti POV
  if (!(opts.viewLabelTimer > 0)) return;
  ctx.fillStyle = 'rgba(6,44,92,0.72)';
  roundRect(ctx, w / 2 - 118, h - 44, 236, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px Arial';
  ctx.textAlign = 'center';
  const viewLabel = view === 'chase' ? '📷 CHASE VIEW (V ganti)' : view === 'cockpit' ? '🛩 POV KOKPIT (V ganti)' : '🗼 POV BANDARA (V ganti)';
  ctx.fillText(viewLabel, w / 2, h - 23);
}

function panel(ctx, x, y, w, h, fill = 'rgba(6,34,72,0.78)') {
  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126,200,247,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function hudValue(ctx, x, y, label, value, unit, color = '#ffffff') {
  ctx.fillStyle = '#7ec8f7';
  ctx.font = '800 12px Arial';
  ctx.fillText(label, x, y - 18);
  ctx.fillStyle = color;
  ctx.font = '900 24px "Courier New", monospace';
  ctx.fillText(value, x, y + 8);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '700 11px Arial';
  const vw = ctx.measureText(value).width;
  ctx.fillText(unit, x + vw * 0.62 + 4, y + 8);
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    roundRect(ctx, x, y, fw, h, h / 2);
    ctx.fill();
  }
}

function drawCompassStrip(ctx, cx, cy, heading) {
  ctx.save();
  panel(ctx, cx - 140, cy - 16, 280, 36, 'rgba(6,34,72,0.66)');
  ctx.beginPath();
  roundRect(ctx, cx - 140, cy - 16, 280, 36, 14);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = Math.round((heading + d) / 15) * 15;
    const x = cx + (deg - heading) * 2.6;
    const norm = ((deg % 360) + 360) % 360;
    const label = norm === 0 ? 'U' : norm === 90 ? 'T' : norm === 180 ? 'S' : norm === 270 ? 'B'
      : norm % 45 === 0 ? headingLabel(norm) : String(Math.round(norm / 10));
    ctx.fillStyle = norm % 90 === 0 ? '#ffd43b' : 'rgba(255,255,255,0.85)';
    ctx.font = norm % 90 === 0 ? '900 17px Arial' : '700 13px Arial';
    ctx.fillText(label, x, cy + 8);
    ctx.fillRect(x - 1, cy + 12, 2, 7);
  }
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 18); ctx.lineTo(cx + 8, cy - 18); ctx.lineTo(cx, cy - 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Kokpit: dashboard instrumen menyala, yoke, kaca depan.
export function drawCockpit(ctx, w, h, state, t) {
  const dashTop = h * 0.66;
  // Pilar kaca
  ctx.fillStyle = '#16283f';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w * 0.13, 0); ctx.lineTo(w * 0.2, dashTop); ctx.lineTo(0, dashTop + 40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w * 0.87, 0); ctx.lineTo(w * 0.8, dashTop); ctx.lineTo(w, dashTop + 40);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, 26);
  // Dashboard
  const dash = dashGradient(ctx, dashTop, h);
  ctx.fillStyle = dash;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, dashTop + 46);
  ctx.quadraticCurveTo(w / 2, dashTop - 34, w, dashTop + 46);
  ctx.lineTo(w, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(126,200,247,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dashTop + 46);
  ctx.quadraticCurveTo(w / 2, dashTop - 34, w, dashTop + 46);
  ctx.stroke();
  // Glareshield lampu
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#ffd43b' : '#2ee66b';
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3 + i);
    ctx.beginPath();
    ctx.arc(w * 0.3 + i * w * 0.05, dashTop + 8 - Math.sin(i / 8 * Math.PI) * 16, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Enam instrumen utama
  const cy = dashTop + (h - dashTop) * 0.46;
  gauge(ctx, w * 0.3, cy, 56, 'SPD', state.speed, 0, 240, 'kt', '#4db2ff');
  gauge(ctx, w * 0.42, cy, 62, 'ALT', state.altitude, 0, 600, 'ft', '#2ee66b');
  attitudeIndicator(ctx, w * 0.545, cy, 62, state.bank, state.pitch);
  gauge(ctx, w * 0.67, cy, 56, 'HDG', ((state.heading % 360) + 360) % 360, 0, 360, '°', '#ffd43b');
  // Layar GPS rute kanan
  gpsScreen(ctx, w * 0.79, cy - 52, 168, 104, state);
  // Panel throttle kiri
  throttleQuadrant(ctx, w * 0.13, cy, state.throttle);
  // Yoke bergerak mengikuti bank/pitch
  drawYoke(ctx, w * 0.485, h - 34, state.bank, state.pitch);
  // Radio ATC teks
  ctx.fillStyle = 'rgba(46,230,107,0.14)';
  roundRect(ctx, w * 0.6, dashTop + 22, 300, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#7dffb0';
  ctx.font = '700 14px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`ATC ${state.airport.code} ${state.distance < 1200 ? 'CLEARED TO LAND' : 'CONTACT TOWER'}`, w * 0.6 + 14, dashTop + 42);
}

function gauge(ctx, x, y, r, label, value, min, max, unit, color) {
  ctx.save();
  ctx.translate(x, y);
  const face = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  face.addColorStop(0, '#2c405e');
  face.addColorStop(1, '#0a1424');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5a6b7a';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13));
    ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
    ctx.stroke();
  }
  const frac = clamp((value - min) / (max - min), 0, 1);
  const needle = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.cos(needle) * -r * 0.18, Math.sin(needle) * -r * 0.18);
  ctx.lineTo(Math.cos(needle) * (r - 15), Math.sin(needle) * (r - 15));
  ctx.stroke();
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ec8f7';
  ctx.font = '800 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.4);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px "Courier New", monospace';
  ctx.fillText(`${Math.round(value)}${unit}`, 0, r * 0.4 + 20);
  ctx.restore();
}

function attitudeIndicator(ctx, x, y, r, bank, pitch) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(-bank * 0.8);
  const off = pitch * r * 0.55;
  ctx.fillStyle = '#2e8fb8';
  ctx.fillRect(-r * 1.4, -r * 1.4 + off, r * 2.8, r * 1.4);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-r * 1.4, off, r * 2.8, r * 1.4);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r * 1.4, off); ctx.lineTo(r * 1.4, off); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5a6b7a';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, 0); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(0, r * 0.14);
  ctx.lineTo(r * 0.2, 0); ctx.lineTo(r * 0.62, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('ATT', 0, r * 0.72);
  ctx.restore();
}

function gpsScreen(ctx, x, y, w, h, state) {
  ctx.save();
  ctx.fillStyle = '#071a12';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#2ee66b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(46,230,107,0.75)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x + 18, y + h - 16);
  ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.3, x + w - 26, y + 24);
  ctx.stroke();
  ctx.setLineDash([]);
  const prog = 1 - state.distance / state.airport.distance;
  const px = x + 18 + (w - 44) * prog;
  const py = y + h - 16 - (h - 40) * prog;
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7dffb0';
  ctx.font = '800 13px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`GPS → ${state.airport.code}`, x + 12, y + 20);
  ctx.fillText(`${(state.distance / 1000).toFixed(1)} km`, x + w - 62, y + h - 12);
  ctx.restore();
}

function throttleQuadrant(ctx, x, y, throttle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0a1424';
  roundRect(ctx, -44, -58, 88, 116, 12);
  ctx.fill();
  ctx.strokeStyle = '#5a6b7a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 42); ctx.lineTo(0, -42); ctx.stroke();
  const ly = 42 - throttle * 84;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, ly); ctx.stroke();
  ctx.fillStyle = '#ff7a1a';
  roundRect(ctx, -17, ly - 11, 34, 22, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('THR', 0, 56);
  ctx.restore();
}

function drawYoke(ctx, x, y, bank, pitch) {
  ctx.save();
  ctx.translate(x, y + pitch * 18);
  ctx.rotate(bank * 0.55);
  ctx.strokeStyle = '#0a1424';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-86, -26);
  ctx.quadraticCurveTo(-40, 12, 0, 8);
  ctx.quadraticCurveTo(40, 12, 86, -26);
  ctx.stroke();
  ctx.strokeStyle = '#24344d';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-86, -26);
  ctx.quadraticCurveTo(-40, 12, 0, 8);
  ctx.quadraticCurveTo(40, 12, 86, -26);
  ctx.stroke();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath(); ctx.arc(0, 8, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

let _dashGrad = null, _dashKey = '';
function dashGradient(ctx, top, h) {
  const key = top + ':' + h;
  if (_dashKey !== key) {
    _dashGrad = ctx.createLinearGradient(0, top, 0, h);
    _dashGrad.addColorStop(0, '#24344d');
    _dashGrad.addColorStop(1, '#0d1828');
    _dashKey = key;
  }
  return _dashGrad;
}
