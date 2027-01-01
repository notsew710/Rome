import * as THREE from 'three';
import { canvasTex, fbm, mulberry } from './texcore.js';

// Painted cloth banner (red/gold SPQR or purple/gold for the imperial box).
export function makeBannerTexture(style = 'spqr') {
  return canvasTex(256, 512, (ctx, w, h) => {
    const rnd = mulberry(style === 'spqr' ? 811 : 823);
    const red = style === 'spqr';
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (red) { g.addColorStop(0, '#8a231b'); g.addColorStop(0.5, '#741b15'); g.addColorStop(1, '#5c1411'); }
    else { g.addColorStop(0, '#4b1b52'); g.addColorStop(0.5, '#3a1441'); g.addColorStop(1, '#2a0f30'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // cloth weave and light fold shading
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 220 : 0},${rnd() > 0.5 ? 190 : 0},${0.02 + rnd() * 0.035})`;
      ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 6 + rnd() * 18);
    }
    for (let x = 0; x < w; x += 36) {
      ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(x + 12, 0, 8, h);
      ctx.fillStyle = 'rgba(255,220,170,0.05)'; ctx.fillRect(x + 26, 0, 5, h);
    }
    const gold = '#d9b25c';
    ctx.strokeStyle = gold; ctx.lineWidth = 7; ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.lineWidth = 2; ctx.strokeRect(28, 28, w - 56, h - 56);
    // laurel wreath
    ctx.strokeStyle = gold; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(w / 2, 205, 76, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = gold;
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2;
      ctx.save(); ctx.translate(w / 2 + Math.cos(a) * 84, 205 + Math.sin(a) * 84); ctx.rotate(a + 1.1);
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 56px Georgia, "Times New Roman", serif';
    ctx.fillText('SPQR', w / 2, 207);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('SENATVS', w / 2, 335);
    ctx.fillText('POPVLVSQVE', w / 2, 367);
    ctx.fillText('ROMANVS', w / 2, 399);
    // swallowtail cut at the bottom
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.moveTo(w / 2, h); ctx.lineTo(w, h - 70); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w / 2, h); ctx.lineTo(0, h - 70); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = gold;
    ctx.fillRect(30, h - 42, 42, 8); ctx.fillRect(w - 72, h - 42, 42, 8);
  });
}

// Engraved marble plaque for the main entrance.
export function makePlaqueTexture() {
  return canvasTex(1024, 256, (ctx, w, h) => {
    const rnd = mulberry(907);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d9cfba'); g.addColorStop(0.5, '#cfc2a8'); g.addColorStop(1, '#d6cab3');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(120,110,95,${0.05 + rnd() * 0.08})`; ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath(); let x = rnd() * w, y = rnd() * h; ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.3) * 90; y += (rnd() - 0.5) * 16; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90,74,52,0.75)'; ctx.lineWidth = 6; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px Georgia, "Times New Roman", serif';
    const draw = (txt, x, y) => {
      ctx.fillStyle = 'rgba(255,248,225,0.55)'; ctx.fillText(txt, x + 3, y + 4);
      ctx.fillStyle = '#4b3719'; ctx.fillText(txt, x, y);
    };
    draw('IMP · CAESARI · TITO', w / 2, 78);
    draw('VESPASIANO · AVGVSTO', w / 2, 162);
    ctx.font = '34px Georgia, serif';
    draw('SENATVS · POPVLVSQVE · ROMANVS', w / 2, 222);
  });
}

// Small painted frieze strip for the podium wall.
export function makePodiumTexture() {
  return canvasTex(512, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7f2a1f'); g.addColorStop(0.5, '#6b2018'); g.addColorStop(1, '#4f1712');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d8b25e';
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      ctx.fillRect(x + 4, 10, 56, 6); ctx.fillRect(x + 4, h - 16, 56, 6);
      ctx.beginPath(); ctx.arc(x + 32, h / 2, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b2018'; ctx.beginPath(); ctx.arc(x + 32, h / 2, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8b25e';
    }
  });
}

// Equirectangular sky used for reflections and indirect light (PMREM source).
export function makeEnvironmentTexture(sunDir) {
  const w = 512, h = 256;
  const data = new Float32Array(w * h * 4);
  const zen = [0.20, 0.40, 0.68], mid = [0.55, 0.70, 0.85], hor = [0.98, 0.80, 0.60], gnd = [0.38, 0.30, 0.22];
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const el = (0.5 - v) * Math.PI; // +pi/2 up
    for (let x = 0; x < w; x++) {
      const az = (x / w - 0.5) * Math.PI * 2;
      const dx = Math.cos(el) * Math.cos(az), dy = Math.sin(el), dz = Math.cos(el) * Math.sin(az);
      let r, g, b;
      if (dy >= 0) {
        const t = Math.pow(dy, 0.55);
        r = hor[0] + (zen[0] - hor[0]) * t; g = hor[1] + (zen[1] - hor[1]) * t; b = hor[2] + (zen[2] - hor[2]) * t;
        const m = Math.sin(Math.min(1, dy * 2.2) * Math.PI * 0.5);
        r = r * (1 - m * 0.35) + mid[0] * m * 0.35; g = g * (1 - m * 0.35) + mid[1] * m * 0.35; b = b * (1 - m * 0.35) + mid[2] * m * 0.35;
        const s = Math.max(0, dx * sunDir.x + dy * sunDir.y + dz * sunDir.z);
        const glow = Math.pow(s, 12) * 0.9 + Math.pow(s, 120) * 8 + Math.pow(s, 2000) * 40;
        r += glow * 1.0; g += glow * 0.78; b += glow * 0.48;
      } else {
        const t = Math.min(1, -dy * 3.0);
        r = hor[0] * (1 - t) + gnd[0] * t; g = hor[1] * (1 - t) + gnd[1] * t; b = hor[2] * (1 - t) + gnd[2] * t;
      }
      const j = (y * w + x) * 4;
      data[j] = r; data[j + 1] = g; data[j + 2] = b; data[j + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
