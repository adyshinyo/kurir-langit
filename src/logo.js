// Logo Kurir Langit digambar prosedural di sesi build ini: lingkaran biru,
// pesawat kurir membawa paket, awan mega mendung biru-oranye, pita tagline.
// Dipakai di menu, ekor + badan pesawat, dan badge seragam pilot.

export function drawMegaMendungCloud(ctx, x, y, s, main = '#1266c9', light = '#7ec8f7') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  // Badan awan berlapis
  const lobes = [
    [-46, 8, 30], [-18, -8, 36], [18, -12, 34], [48, 4, 27], [8, 12, 38],
  ];
  for (const [lx, ly, r] of lobes) {
    const g = ctx.createRadialGradient(lx - r * 0.3, ly - r * 0.4, r * 0.15, lx, ly, r);
    g.addColorStop(0, light);
    g.addColorStop(0.65, main);
    g.addColorStop(1, shade(main, -28));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spiral mega mendung khas Cirebon
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  for (const [sx, sy, sr] of [[-26, 2, 15], [22, -2, 18], [52, 10, 10]]) {
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.4; a += 0.22) {
      const rr = sr * (1 - a / (Math.PI * 5.2));
      const px = sx + Math.cos(a) * rr;
      const py = sy + Math.sin(a) * rr * 0.82;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt);
  const g = clamp(((n >> 8) & 0xff) + amt);
  const b = clamp((n & 0xff) + amt);
  return `rgb(${r},${g},${b})`;
}

// Badge mini: spiral mega mendung dalam lingkaran — untuk ekor, badan, seragam.
export function drawLogoBadge(ctx, x, y, r, main = '#1266c9', accent = '#ff7a1a') {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#bfe6ff');
  g.addColorStop(0.6, main);
  g.addColorStop(1, '#083a75');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  // Spiral putih
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.6, r * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4.6; a += 0.2) {
    const rr = r * 0.58 * (1 - a / (Math.PI * 5.6));
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr * 0.85;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// Logo utama menu. (cx, cy) pusat, r jari-jari lingkaran.
export function drawKurirLangitLogo(ctx, cx, cy, r, t = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  // Lingkaran luar
  const sky = ctx.createLinearGradient(0, -r, 0, r);
  sky.addColorStop(0, '#1b8fe0');
  sky.addColorStop(0.55, '#7ec8f7');
  sky.addColorStop(1, '#dff4ff');
  ctx.fillStyle = sky;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  // Matahari + landasan di bawah
  const sun = ctx.createRadialGradient(r * 0.55, -r * 0.5, 2, r * 0.55, -r * 0.5, r * 0.42);
  sun.addColorStop(0, 'rgba(255,244,190,0.95)');
  sun.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = '#4c9a4c';
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.72); ctx.lineTo(r, r * 0.72); ctx.lineTo(r, r); ctx.lineTo(-r, r);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f3542';
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, r); ctx.lineTo(r * 0.28, r * 0.72); ctx.lineTo(r * 0.52, r * 0.72); ctx.lineTo(r * 0.62, r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.018;
  ctx.setLineDash([r * 0.07, r * 0.06]);
  ctx.beginPath(); ctx.moveTo(r * 0.26, r); ctx.lineTo(r * 0.4, r * 0.72); ctx.stroke();
  ctx.setLineDash([]);
  // Awan mega mendung biru + oranye
  drawMegaMendungCloud(ctx, -r * 0.62, r * 0.34, r / 95, '#0d5cb8', '#7ec8f7');
  drawMegaMendungCloud(ctx, r * 0.66, r * 0.18, r / 120, '#f06414', '#ffc46b');
  drawMegaMendungCloud(ctx, -r * 0.55, -r * 0.62, r / 190, '#ffffff', '#ffffff');
  // Pesawat kurir + paket gantung (melayang pelan)
  const bob = Math.sin(t * 1.6) * r * 0.012;
  drawLogoPlane(ctx, -r * 0.05, -r * 0.34 + bob, r / 105, t);
  ctx.restore();
  // Ring luar biru-oranye
  ctx.lineWidth = r * 0.045;
  ctx.strokeStyle = '#083a75';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.985, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.02;
  ctx.strokeStyle = '#ff7a1a';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.945, Math.PI * 0.05, Math.PI * 0.75); ctx.stroke();
  // Tulisan KURIR LANGIT
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const title = (text, y, size, fill) => {
    ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    ctx.lineWidth = size * 0.16;
    ctx.strokeStyle = '#062c5c';
    ctx.lineJoin = 'round';
    ctx.strokeText(text, 0, y);
    const grad = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, fill);
    ctx.fillStyle = grad;
    ctx.fillText(text, 0, y);
  };
  title('KURIR', r * 0.16, r * 0.34, '#bfe6ff');
  title('LANGIT', r * 0.47, r * 0.38, '#4db2ff');
  // Pita tagline
  const bw = r * 1.28, bh = r * 0.17, by = r * 0.78;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(-bw / 2 - r * 0.1, by - bh / 2);
  ctx.lineTo(-bw / 2, by); ctx.lineTo(-bw / 2 - r * 0.1, by + bh / 2);
  ctx.lineTo(bw / 2 + r * 0.1, by + bh / 2); ctx.lineTo(bw / 2, by);
  ctx.lineTo(bw / 2 + r * 0.1, by - bh / 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0d4f9e';
  roundRect(ctx, -bw / 2, by - bh / 2, bw, bh, bh * 0.32);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${r * 0.105}px Arial, sans-serif`;
  ctx.fillText('ANTAR PAKET • MENDARAT TEPAT', 0, by + r * 0.008);
  ctx.restore();
}

function drawLogoPlane(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Paket gantung
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 26); ctx.lineTo(-16, 44);
  ctx.moveTo(16, 26); ctx.lineTo(20, 44);
  ctx.stroke();
  const box = ctx.createLinearGradient(-30, 44, 34, 92);
  box.addColorStop(0, '#f2b26b'); box.addColorStop(1, '#c47b35');
  ctx.fillStyle = box;
  roundRect(ctx, -30, 44, 64, 48, 5); ctx.fill();
  ctx.fillStyle = '#a8642a';
  ctx.fillRect(-4, 44, 9, 48);
  ctx.fillRect(-30, 62, 64, 7);
  // Ikon pesawat kertas di paket
  ctx.fillStyle = '#1266c9';
  ctx.beginPath();
  ctx.moveTo(-20, 78); ctx.lineTo(-2, 70); ctx.lineTo(-12, 86); ctx.lineTo(-14, 80);
  ctx.closePath(); ctx.fill();
  // Sayap jauh
  ctx.fillStyle = '#0d4f9e';
  ctx.beginPath();
  ctx.moveTo(-6, 8); ctx.lineTo(-58, 26); ctx.quadraticCurveTo(-64, 30, -54, 32);
  ctx.lineTo(4, 22); ctx.closePath(); ctx.fill();
  // Badan
  const body = ctx.createLinearGradient(0, -34, 0, 30);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.6, '#dbeafe'); body.addColorStop(1, '#9fc7ee');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-78, -6);
  ctx.quadraticCurveTo(-84, -26, -62, -28);
  ctx.lineTo(28, -30);
  ctx.quadraticCurveTo(74, -26, 86, -4);
  ctx.quadraticCurveTo(88, 16, 62, 24);
  ctx.lineTo(-30, 28);
  ctx.quadraticCurveTo(-72, 24, -78, -6);
  ctx.closePath(); ctx.fill();
  // Garis oranye + hidung biru
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-66, 12); ctx.quadraticCurveTo(0, 20, 66, 6); ctx.stroke();
  ctx.fillStyle = '#1266c9';
  ctx.beginPath();
  ctx.moveTo(52, -24); ctx.quadraticCurveTo(84, -18, 87, -3);
  ctx.quadraticCurveTo(86, 14, 64, 22); ctx.quadraticCurveTo(58, 0, 52, -24);
  ctx.closePath(); ctx.fill();
  // Kokpit + jendela
  ctx.fillStyle = '#0b3a6e';
  ctx.beginPath();
  ctx.moveTo(18, -28); ctx.quadraticCurveTo(50, -27, 56, -12);
  ctx.quadraticCurveTo(38, -6, 18, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(26, -25); ctx.quadraticCurveTo(42, -24, 48, -15);
  ctx.quadraticCurveTo(36, -13, 27, -15); ctx.closePath(); ctx.fill();
  for (const wx of [-34, -14, 4]) {
    ctx.fillStyle = '#0b3a6e';
    roundRect(ctx, wx, -20, 13, 15, 4); ctx.fill();
  }
  // Logo paket kecil di badan
  ctx.fillStyle = '#ff7a1a';
  roundRect(ctx, -58, -16, 17, 17, 3); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 7px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KURIR', -49.5, 8);
  // Ekor biru + badge mega mendung
  ctx.fillStyle = '#1266c9';
  ctx.beginPath();
  ctx.moveTo(-74, -10); ctx.lineTo(-84, -58);
  ctx.quadraticCurveTo(-84, -68, -72, -67);
  ctx.lineTo(-46, -60); ctx.quadraticCurveTo(-40, -34, -44, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-80, -34); ctx.quadraticCurveTo(-62, -28, -46, -36); ctx.stroke();
  drawLogoBadge(ctx, -63, -47, 11);
  // Sirip horizontal
  ctx.fillStyle = '#0d4f9e';
  ctx.beginPath();
  ctx.moveTo(-70, 8); ctx.lineTo(-104, 18); ctx.quadraticCurveTo(-108, 24, -98, 25);
  ctx.lineTo(-58, 20); ctx.closePath(); ctx.fill();
  // Sayap dekat
  const wing = ctx.createLinearGradient(-70, 14, 30, 40);
  wing.addColorStop(0, '#1266c9'); wing.addColorStop(0.75, '#dbeafe'); wing.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(18, 12); ctx.lineTo(-72, 34);
  ctx.quadraticCurveTo(-84, 38, -72, 44);
  ctx.lineTo(24, 30); ctx.closePath(); ctx.fill();
  // Baling-baling berputar
  ctx.save();
  ctx.translate(90, -2);
  ctx.fillStyle = 'rgba(220,240,255,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, 7, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(t * 22);
  ctx.fillStyle = '#f06414';
  for (const a of [0, Math.PI]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, -24, 5.5, 24, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath(); ctx.arc(90, -2, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
