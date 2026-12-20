// Gambar pesawat (chase, samping, jauh), pilot berseragam, dan landmark bandara.
import { drawLogoBadge, roundRect, shade } from './logo.js';

// Pesawat dari belakang-atas (chase view): sayap, ekor berlogo, paket, prop/jet/float.
export function drawChasePlane(ctx, x, y, s, plane, paint, bank, pitch, t, throttle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.55);
  ctx.scale(s, s * (1 - Math.abs(pitch) * 0.08));
  const { body, main, accent } = paint;
  // Bayangan lembut di badan bawah
  ctx.fillStyle = 'rgba(6,40,80,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 46, 120, 16, 0, 0, Math.PI * 2); ctx.fill();
  // Sayap utama membentang
  const wingGrad = ctx.createLinearGradient(-190, 0, 190, 0);
  wingGrad.addColorStop(0, accent);
  wingGrad.addColorStop(0.18, main);
  wingGrad.addColorStop(0.5, body);
  wingGrad.addColorStop(0.82, main);
  wingGrad.addColorStop(1, accent);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-196, 6 + bank * -26);
  ctx.quadraticCurveTo(-120, -16, -34, -10);
  ctx.lineTo(34, -10);
  ctx.quadraticCurveTo(120, -16, 196, 6 + bank * 26);
  ctx.quadraticCurveTo(198, 16 + bank * 26, 182, 18 + bank * 24);
  ctx.quadraticCurveTo(90, 8, 30, 12);
  ctx.lineTo(-30, 12);
  ctx.quadraticCurveTo(-90, 8, -182, 18 + bank * -24);
  ctx.quadraticCurveTo(-198, 16 + bank * -26, -196, 6 + bank * -26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(6,44,92,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Lampu ujung sayap
  for (const [lx, col] of [[-192, '#ff4040'], [192, '#2ee66b']]) {
    const ly = 12 + (lx < 0 ? bank * -25 : bank * 25);
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 16, 0, Math.PI * 2); ctx.fill();
  }
  // Mesin di sayap (jet) / pelampung (amfibi)
  if (plane.kind === 'jet') {
    for (const ex of [-92, 92]) {
      ctx.fillStyle = shade(main, -18);
      roundRect(ctx, ex - 17, -2, 34, 30, 12); ctx.fill();
      ctx.fillStyle = '#12202e';
      ctx.beginPath(); ctx.ellipse(ex, 26, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (throttle > 0.55) {
        const flame = ctx.createRadialGradient(ex, 34, 1, ex, 34, 26);
        flame.addColorStop(0, 'rgba(160,220,255,0.85)');
        flame.addColorStop(1, 'rgba(160,220,255,0)');
        ctx.fillStyle = flame;
        ctx.beginPath(); ctx.ellipse(ex, 40, 10, 24, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (plane.kind === 'float') {
    for (const fx of [-58, 58]) {
      ctx.strokeStyle = shade(main, -30);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fx * 0.55, 18); ctx.lineTo(fx, 52);
      ctx.moveTo(fx * 1.25, 14); ctx.lineTo(fx, 52);
      ctx.stroke();
      const fg = ctx.createLinearGradient(fx - 14, 48, fx + 14, 72);
      fg.addColorStop(0, body); fg.addColorStop(1, main);
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(fx, 62, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(fx, 56, 15, 5, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
  }
  // Badan belakang
  const fus = ctx.createLinearGradient(-42, -70, 42, 44);
  fus.addColorStop(0, shade(body, -6));
  fus.addColorStop(0.45, body);
  fus.addColorStop(1, shade(main, 26));
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.quadraticCurveTo(40, -70, 42, -18);
  ctx.quadraticCurveTo(42, 30, 20, 46);
  ctx.quadraticCurveTo(0, 54, -20, 46);
  ctx.quadraticCurveTo(-42, 30, -42, -18);
  ctx.quadraticCurveTo(-40, -70, 0, -86);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(6,44,92,0.3)';
  ctx.stroke();
  // Garis aksen badan + logo badge di badan
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-40, 16); ctx.quadraticCurveTo(0, 28, 40, 16); ctx.stroke();
  drawLogoBadge(ctx, 0, -2, 17, main, accent);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 11px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KURIR LANGIT', 0, 40);
  // Kokpit kaca dari belakang-atas
  const glass = ctx.createLinearGradient(-26, -84, 26, -44);
  glass.addColorStop(0, '#bfe6ff'); glass.addColorStop(0.5, '#1b6fc4'); glass.addColorStop(1, '#0b3a6e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.quadraticCurveTo(27, -76, 28, -52);
  ctx.quadraticCurveTo(14, -42, 0, -42);
  ctx.quadraticCurveTo(-14, -42, -28, -52);
  ctx.quadraticCurveTo(-27, -76, 0, -86);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(-11, -68, 6, 13, 0.4, 0, Math.PI * 2); ctx.fill();
  // Sirip ekor vertikal + logo di ekor
  const tail = ctx.createLinearGradient(0, -128, 0, -40);
  tail.addColorStop(0, shade(main, 22)); tail.addColorStop(1, shade(main, -24));
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(-7, -44);
  ctx.lineTo(-9, -122);
  ctx.quadraticCurveTo(-8, -134, 4, -133);
  ctx.lineTo(20, -128);
  ctx.quadraticCurveTo(24, -84, 14, -44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-8, -76); ctx.quadraticCurveTo(6, -70, 19, -78); ctx.stroke();
  drawLogoBadge(ctx, 5, -104, 14, '#ffffff', accent);
  // Sirip horizontal
  ctx.fillStyle = shade(main, -8);
  ctx.beginPath();
  ctx.moveTo(-74, 34); ctx.quadraticCurveTo(0, 22, 74, 34);
  ctx.quadraticCurveTo(76, 44, 62, 45);
  ctx.quadraticCurveTo(0, 36, -62, 45);
  ctx.quadraticCurveTo(-76, 44, -74, 34);
  ctx.closePath(); ctx.fill();
  // Paket kargo tergantung di bawah badan
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-14, 44); ctx.lineTo(-20, 62);
  ctx.moveTo(14, 44); ctx.lineTo(20, 62);
  ctx.stroke();
  const box = ctx.createLinearGradient(-30, 60, 30, 102);
  box.addColorStop(0, '#f2b26b'); box.addColorStop(1, '#c47b35');
  ctx.fillStyle = box;
  roundRect(ctx, -31, 60, 62, 42, 5); ctx.fill();
  ctx.fillStyle = '#a8642a';
  ctx.fillRect(-4, 60, 8, 42);
  ctx.fillRect(-31, 76, 62, 6);
  ctx.fillStyle = '#1266c9';
  ctx.beginPath();
  ctx.moveTo(-20, 94); ctx.lineTo(-4, 86); ctx.lineTo(-12, 99); ctx.lineTo(-14, 94);
  ctx.closePath(); ctx.fill();
  // Baling-baling: blur disk di hidung jauh (terlihat samar di atas kokpit)
  if (plane.kind === 'prop') {
    ctx.save();
    ctx.translate(0, -92);
    ctx.fillStyle = 'rgba(220,240,255,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 0, 58, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(t * 30) * 0.12);
    ctx.fillStyle = 'rgba(30,40,55,0.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, 56, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Roda (turun saat mendekat)
  ctx.fillStyle = '#1c2733';
  for (const wx of [-24, 24]) {
    ctx.beginPath(); ctx.ellipse(wx, 52, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Pesawat samping untuk menu preview dan POV bandara.
export function drawSidePlane(ctx, x, y, s, plane, paint, t, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  const { body, main, accent } = paint;
  // Paket
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, 24); ctx.lineTo(-12, 40); ctx.moveTo(18, 24); ctx.lineTo(22, 40); ctx.stroke();
  const box = ctx.createLinearGradient(-28, 40, 32, 84);
  box.addColorStop(0, '#f2b26b'); box.addColorStop(1, '#c47b35');
  ctx.fillStyle = box;
  roundRect(ctx, -28, 40, 58, 42, 5); ctx.fill();
  ctx.fillStyle = '#a8642a';
  ctx.fillRect(-2, 40, 8, 42); ctx.fillRect(-28, 56, 58, 6);
  // Sayap jauh
  ctx.fillStyle = shade(main, -26);
  ctx.beginPath();
  ctx.moveTo(-2, 6); ctx.lineTo(-52, 24); ctx.quadraticCurveTo(-58, 29, -48, 30);
  ctx.lineTo(6, 20); ctx.closePath(); ctx.fill();
  // Badan
  const fus = ctx.createLinearGradient(0, -34, 0, 30);
  fus.addColorStop(0, '#ffffff'); fus.addColorStop(0.55, body); fus.addColorStop(1, shade(main, 30));
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(-82, -4);
  ctx.quadraticCurveTo(-88, -26, -64, -28);
  ctx.lineTo(30, -30);
  ctx.quadraticCurveTo(76, -26, 88, -4);
  ctx.quadraticCurveTo(90, 16, 62, 24);
  ctx.lineTo(-32, 28);
  ctx.quadraticCurveTo(-76, 24, -82, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(6,44,92,0.3)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = accent; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-70, 12); ctx.quadraticCurveTo(0, 20, 68, 6); ctx.stroke();
  // Hidung
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(54, -24); ctx.quadraticCurveTo(86, -18, 89, -3);
  ctx.quadraticCurveTo(88, 14, 66, 22); ctx.quadraticCurveTo(60, 0, 54, -24);
  ctx.closePath(); ctx.fill();
  // Kokpit + jendela
  const glass = ctx.createLinearGradient(16, -30, 58, -6);
  glass.addColorStop(0, '#bfe6ff'); glass.addColorStop(1, '#0b3a6e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(18, -28); ctx.quadraticCurveTo(52, -27, 58, -12);
  ctx.quadraticCurveTo(38, -6, 18, -9); ctx.closePath(); ctx.fill();
  for (const wx of [-36, -16, 2]) {
    ctx.fillStyle = '#0b3a6e';
    roundRect(ctx, wx, -20, 13, 15, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    roundRect(ctx, wx + 2, -18, 5, 6, 2); ctx.fill();
  }
  drawLogoBadge(ctx, -56, -8, 11, main, accent);
  ctx.fillStyle = '#083a75';
  ctx.font = '900 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KURIR LANGIT', -6, 16);
  // Ekor + logo
  const tail = ctx.createLinearGradient(0, -70, 0, -8);
  tail.addColorStop(0, shade(main, 24)); tail.addColorStop(1, shade(main, -22));
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(-76, -8); ctx.lineTo(-88, -60);
  ctx.quadraticCurveTo(-88, -70, -76, -69);
  ctx.lineTo(-48, -62); ctx.quadraticCurveTo(-42, -34, -46, -12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-84, -36); ctx.quadraticCurveTo(-66, -30, -48, -38); ctx.stroke();
  drawLogoBadge(ctx, -67, -50, 11, '#ffffff', accent);
  ctx.fillStyle = shade(main, -10);
  ctx.beginPath();
  ctx.moveTo(-72, 8); ctx.lineTo(-108, 18); ctx.quadraticCurveTo(-112, 24, -102, 25);
  ctx.lineTo(-60, 20); ctx.closePath(); ctx.fill();
  // Sayap dekat
  const wing = ctx.createLinearGradient(-74, 12, 28, 42);
  wing.addColorStop(0, main); wing.addColorStop(0.75, body); wing.addColorStop(1, accent);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(20, 12); ctx.lineTo(-74, 36);
  ctx.quadraticCurveTo(-86, 40, -74, 46);
  ctx.lineTo(26, 30); ctx.closePath(); ctx.fill();
  // Jenis pesawat
  if (plane.kind === 'prop') {
    ctx.save();
    ctx.translate(92, -2);
    ctx.fillStyle = 'rgba(220,240,255,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(t * 24);
    ctx.fillStyle = accent;
    for (const a of [0, Math.PI]) {
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, -25, 5.5, 25, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(92, -2, 8, 0, Math.PI * 2); ctx.fill();
  } else if (plane.kind === 'jet') {
    ctx.fillStyle = shade(main, -16);
    roundRect(ctx, -16, 26, 44, 17, 8); ctx.fill();
    ctx.fillStyle = '#12202e';
    ctx.beginPath(); ctx.ellipse(28, 34, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
    const flame = ctx.createLinearGradient(-16, 0, -58, 0);
    flame.addColorStop(0, 'rgba(160,220,255,0.8)');
    flame.addColorStop(1, 'rgba(160,220,255,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-16, 29); ctx.lineTo(-58, 34); ctx.lineTo(-16, 40);
    ctx.closePath(); ctx.fill();
  } else {
    for (const fx of [-34, 34]) {
      ctx.strokeStyle = shade(main, -30); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(fx - 8, 24); ctx.lineTo(fx, 52); ctx.stroke();
      const fg = ctx.createLinearGradient(fx - 34, 50, fx + 34, 68);
      fg.addColorStop(0, body); fg.addColorStop(1, main);
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.ellipse(fx, 60, 36, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(fx + 26, 57, 12, 5, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Roda
  if (plane.kind !== 'float') {
    ctx.fillStyle = '#1c2733';
    for (const wx of [-38, 30]) {
      ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(wx, 24); ctx.lineTo(wx, 40); ctx.stroke();
      ctx.beginPath(); ctx.arc(wx, 45, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(wx, 45, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c2733';
    }
  }
  ctx.restore();
}

// Pilot bust proporsi manusia: seragam, topi kapten, badge logo, variasi rambut.
export function drawPilot(ctx, x, y, s, pilot, uniform, wave = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Badan seragam
  const suit = ctx.createLinearGradient(-44, 20, 44, 96);
  suit.addColorStop(0, shade(uniform.main, 26));
  suit.addColorStop(1, shade(uniform.main, -26));
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(-46, 96);
  ctx.quadraticCurveTo(-48, 44, -26, 30);
  ctx.quadraticCurveTo(0, 20, 26, 30);
  ctx.quadraticCurveTo(48, 44, 46, 96);
  ctx.closePath(); ctx.fill();
  // Kerah + kemeja + dasi aksen
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-14, 28); ctx.lineTo(0, 52); ctx.lineTo(14, 28);
  ctx.quadraticCurveTo(0, 22, -14, 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = uniform.accent;
  ctx.beginPath();
  ctx.moveTo(-4, 34); ctx.lineTo(4, 34); ctx.lineTo(6, 62); ctx.lineTo(0, 70); ctx.lineTo(-6, 62);
  ctx.closePath(); ctx.fill();
  // Garis aksen bahu + epaulet
  ctx.fillStyle = uniform.accent;
  roundRect(ctx, -46, 38, 22, 8, 4); ctx.fill();
  roundRect(ctx, 24, 38, 22, 8, 4); ctx.fill();
  // Badge logo di dada kiri
  drawLogoBadge(ctx, -24, 62, 10, uniform.main, uniform.accent);
  // Sayap pilot emas di dada kanan
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.moveTo(14, 60); ctx.lineTo(34, 54); ctx.lineTo(30, 62); ctx.lineTo(36, 60);
  ctx.lineTo(28, 68); ctx.lineTo(14, 66);
  ctx.closePath(); ctx.fill();
  // Lengan melambai (preview besar)
  if (wave) {
    const a = -0.9 + Math.sin(wave * 5) * 0.22;
    ctx.save();
    ctx.translate(42, 48);
    ctx.rotate(a);
    ctx.fillStyle = suit;
    roundRect(ctx, -8, -46, 16, 48, 8); ctx.fill();
    ctx.fillStyle = pilot.skin;
    ctx.beginPath(); ctx.arc(0, -52, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Leher + wajah
  ctx.fillStyle = shade(pilot.skin, -18);
  roundRect(ctx, -8, 8, 16, 20, 6); ctx.fill();
  const face = ctx.createRadialGradient(-8, -22, 6, 0, -12, 34);
  face.addColorStop(0, shade(pilot.skin, 22));
  face.addColorStop(1, pilot.skin);
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.ellipse(0, -14, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
  // Telinga
  ctx.fillStyle = pilot.skin;
  ctx.beginPath(); ctx.ellipse(-24, -12, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(24, -12, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Rambut / hijab
  if (pilot.hairStyle === 'hijab') {
    ctx.fillStyle = uniform.main;
    ctx.beginPath();
    ctx.ellipse(0, -20, 29, 33, 0, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(30, 16, 18, 30);
    ctx.lineTo(-18, 30);
    ctx.quadraticCurveTo(-30, 16, -29, -18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = uniform.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -16, 25, 29, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    // Wajah di dalam bingkai hijab
    const faceIn = ctx.createRadialGradient(-7, -24, 5, 0, -13, 30);
    faceIn.addColorStop(0, shade(pilot.skin, 22));
    faceIn.addColorStop(1, pilot.skin);
    ctx.fillStyle = faceIn;
    ctx.beginPath(); ctx.ellipse(0, -13, 19.5, 24, 0, 0, Math.PI * 2); ctx.fill();
  } else if (pilot.hairStyle === 'ponytail') {
    ctx.fillStyle = pilot.hair;
    ctx.beginPath(); ctx.ellipse(0, -30, 25, 17, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -34);
    ctx.quadraticCurveTo(40, -10, 34, 30);
    ctx.quadraticCurveTo(24, 34, 22, 8);
    ctx.quadraticCurveTo(18, -16, 14, -30);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = pilot.hair;
    ctx.beginPath(); ctx.ellipse(0, -31, 24, 15, 0, Math.PI * 0.98, Math.PI * 2.02); ctx.fill();
    if (pilot.hairStyle === 'grey') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(-10, -38, 10, 5, -0.4, 0, Math.PI * 2); ctx.fill();
      // Kumis + garis senyum senior
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath(); ctx.ellipse(0, 2, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Mata, alis, hidung, senyum
  ctx.fillStyle = '#241a14';
  for (const ex of [-9, 9]) {
    ctx.beginPath(); ctx.ellipse(ex, -16, 3.2, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + 1, -17.5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241a14';
  }
  ctx.strokeStyle = pilot.hairStyle === 'grey' ? '#cfcfcf' : pilot.hair;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -24); ctx.quadraticCurveTo(-9, -26, -4, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -24); ctx.quadraticCurveTo(9, -26, 14, -24); ctx.stroke();
  ctx.strokeStyle = shade(pilot.skin, -42);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(2.5, -6, 0, -4); ctx.stroke();
  ctx.strokeStyle = '#8a4b2a';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,110,0.35)';
  ctx.beginPath(); ctx.ellipse(-15, -4, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(15, -4, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Topi kapten di atas rambut/hijab
  ctx.save();
  ctx.translate(0, pilot.hairStyle === 'hijab' ? -50 : -42);
  ctx.fillStyle = uniform.main;
  ctx.beginPath();
  ctx.moveTo(-25, 4);
  ctx.quadraticCurveTo(-24, -14, 0, -15);
  ctx.quadraticCurveTo(24, -14, 25, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#12202e';
  ctx.beginPath(); ctx.ellipse(0, 6, 27, 6.5, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = uniform.accent;
  ctx.fillRect(-25, -1, 50, 4);
  drawLogoBadge(ctx, 0, -7, 6.5, uniform.main, uniform.accent);
  ctx.restore();
  ctx.restore();
}

// Landmark tiap bandara digambar di horizon: sawah, ATC+kota, Suramadu, pura+laut, Toba.
export function drawLandmark(ctx, airport, horizonY, w, scroll, night) {
  const ink = night ? 'rgba(10,22,44,0.92)' : 'rgba(16,64,110,0.55)';
  const ink2 = night ? 'rgba(16,34,66,0.95)' : 'rgba(20,90,130,0.45)';
  ctx.save();
  if (airport.terrain === 'sawah') {
    // Gubuk sawah + pohon kelapa + gunung jauh
    ctx.fillStyle = ink2;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, horizonY); ctx.lineTo(w * 0.2, horizonY - 74); ctx.lineTo(w * 0.34, horizonY);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const px = ((i * 197 - scroll * 0.12) % (w + 160) + w + 160) % (w + 160) - 80;
      drawPalm(ctx, px, horizonY + 4, 0.8 + (i % 3) * 0.22, ink);
    }
  } else if (airport.terrain === 'kota') {
    // Gedung kota + menara ATC besar di kanan
    for (let i = 0; i < 14; i++) {
      const bw = 34 + (i * 37) % 42;
      const bh = 40 + (i * 53) % 96;
      const bx = ((i * 113 - scroll * 0.1) % (w + 140) + w + 140) % (w + 140) - 70;
      ctx.fillStyle = i % 2 ? ink : ink2;
      ctx.fillRect(bx, horizonY - bh, bw, bh);
      ctx.fillStyle = night ? 'rgba(255,220,130,0.95)' : 'rgba(255,255,255,0.55)';
      for (let wy = 0; wy < bh - 14; wy += 15) {
        for (let wx = 6; wx < bw - 8; wx += 13) {
          if ((i * 7 + wx + wy) % 3) ctx.fillRect(bx + wx, horizonY - bh + 8 + wy, 6, 8);
        }
      }
    }
    drawAtcTower(ctx, w * 0.86, horizonY, 1.25, night);
  } else if (airport.terrain === 'jembatan') {
    // Jembatan Suramadu: dua menara + kabel pancang di atas laut
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, horizonY - 26); ctx.lineTo(w, horizonY - 26); ctx.stroke();
    for (const tx of [w * 0.3, w * 0.68]) {
      ctx.fillStyle = ink;
      ctx.fillRect(tx - 7, horizonY - 118, 14, 118);
      ctx.strokeStyle = night ? 'rgba(160,210,255,0.8)' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      for (let i = -5; i <= 5; i++) {
        if (!i) continue;
        ctx.beginPath();
        ctx.moveTo(tx, horizonY - 112);
        ctx.lineTo(tx + i * 44, horizonY - 26);
        ctx.stroke();
      }
    }
    ctx.fillStyle = night ? 'rgba(255,220,130,0.95)' : 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 22; i++) ctx.fillRect((i * 61) % w, horizonY - 33, 5, 5);
  } else if (airport.terrain === 'laut') {
    // Gerbang pura candi bentar + palm + laut berkilau
    drawPuraGate(ctx, w * 0.13, horizonY, 1.15, ink);
    drawPuraGate(ctx, w * 0.9, horizonY, 0.8, ink2);
    for (let i = 0; i < 6; i++) {
      const px = w * (0.24 + i * 0.12);
      drawPalm(ctx, px, horizonY + 4, 0.9 + (i % 2) * 0.3, ink);
    }
  } else {
    // Danau Toba: bukit berlapis + pulau + rumah adat atap melengkung
    ctx.fillStyle = ink2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.quadraticCurveTo(w * 0.22, horizonY - 96, w * 0.46, horizonY - 34);
    ctx.quadraticCurveTo(w * 0.68, horizonY - 110, w, horizonY - 20);
    ctx.lineTo(w, horizonY);
    ctx.closePath(); ctx.fill();
    for (const hx of [w * 0.16, w * 0.8]) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(hx - 34, horizonY - 26);
      ctx.quadraticCurveTo(hx, horizonY - 58, hx + 34, horizonY - 26);
      ctx.quadraticCurveTo(hx, horizonY - 38, hx - 34, horizonY - 26);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(hx - 20, horizonY - 26, 40, 26);
    }
  }
  ctx.restore();
}

export function drawAtcTower(ctx, x, baseY, s, night) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = night ? '#16283f' : '#e8eef4';
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-8, -96); ctx.lineTo(8, -96); ctx.lineTo(13, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(-10, -58, 20, 9);
  ctx.fillStyle = night ? '#1d3552' : '#d4dee8';
  roundRect(ctx, -26, -122, 52, 28, 6); ctx.fill();
  const glass = ctx.createLinearGradient(-24, -120, 24, -96);
  glass.addColorStop(0, night ? '#ffe9a8' : '#bfe6ff');
  glass.addColorStop(1, night ? '#ffb84d' : '#1b6fc4');
  ctx.fillStyle = glass;
  roundRect(ctx, -22, -118, 44, 18, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,55,0.6)';
  ctx.lineWidth = 2;
  for (const mx of [-11, 0, 11]) {
    ctx.beginPath(); ctx.moveTo(mx, -118); ctx.lineTo(mx, -100); ctx.stroke();
  }
  ctx.fillStyle = '#2f3542';
  ctx.fillRect(-28, -128, 56, 7);
  ctx.strokeStyle = '#2f3542';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(0, -146); ctx.stroke();
  ctx.fillStyle = '#ff4040';
  ctx.beginPath(); ctx.arc(0, -149, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPalm(ctx, x, baseY, s, ink) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(7, -34, 16, -58);
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    ctx.beginPath();
    ctx.moveTo(16, -58);
    ctx.quadraticCurveTo(16 + Math.cos(a) * 26, -58 - Math.sin(a) * 22, 16 + Math.cos(a) * 44, -50 - Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPuraGate(ctx, x, baseY, s, ink) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    let px = side * 10;
    ctx.moveTo(px, 0);
    for (let i = 0; i < 6; i++) {
      const wdt = 30 - i * 4.4;
      ctx.lineTo(px + side * wdt, -i * 17);
      ctx.lineTo(px + side * wdt, -(i + 1) * 17);
      ctx.lineTo(px + side * (wdt - 6), -(i + 1) * 17);
    }
    ctx.lineTo(px, -108);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
