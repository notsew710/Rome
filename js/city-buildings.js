import * as THREE from 'three';
import { M4, boxGeo, cylGeo, sphereGeo, coneGeo, stripGeo, scaleUV, UP } from './build.js';
import { mulberry } from './texcore.js';
import { statueGeo } from './build.js';

// --- A Roman apartment block (insula) with shops, shutters, balconies and a tiled roof.
export function insula(B, M, s, colliders) {
  const { x, z, w, d, floors = 3, plaster = 'plasterOchre', yaw = 0, shops = true, seed = 1, balcony = true } = s;
  const rnd = mulberry(seed * 977 + 13);
  const FH = 3.05, H = floors * FH + 0.5, R = yaw;
  const base = M4(x, 0, z, R);
  const P = (lx, ly, lz, ry = 0, rx = 0, rz = 0, sc = 1) => base.clone().multiply(M4(lx, ly, lz, ry, rx, rz, sc));
  const pm = M[plaster] || M.plasterOchre;
  B.add(pm, boxGeo(w, H, d, 3), P(0, H / 2, 0));
  B.add(M.travertine, boxGeo(w + 0.26, 1.25, d + 0.26, 3), P(0, 0.62, 0));
  // string courses between floors and top cornice
  for (let f = 1; f < floors; f++) B.add(M.travertine, boxGeo(w + 0.18, 0.14, d + 0.18, 3), P(0, 0.5 + f * FH, 0));
  B.add(M.travertine, boxGeo(w + 0.5, 0.3, d + 0.5, 3), P(0, H + 0.12, 0));
  B.add(M.marble, boxGeo(w + 0.3, 0.12, d + 0.3, 3), P(0, H + 0.34, 0));

  const nW = Math.max(2, Math.floor((w - 1.4) / 2.25));
  for (let f = 1; f < floors; f++) {
    const yC = 0.5 + f * FH + 1.75;
    for (let i = 0; i < nW; i++) {
      const wx = -w / 2 + (w / nW) * (i + 0.5) + (rnd() - 0.5) * 0.05;
      B.add(M.dark, boxGeo(1.0, 1.45, 0.08), P(wx, yC, d / 2 + 0.01));
      const open = rnd() < 0.25;
      if (open) {
        B.add(M.woodDark, boxGeo(0.48, 1.42, 0.07), P(wx - 0.26, yC, d / 2 + 0.07));
        B.add(M.woodDark, boxGeo(0.48, 1.42, 0.07), P(wx + 0.5, yC, d / 2 + 0.3, 0.9));
      } else {
        B.add(M.woodDark, boxGeo(0.48, 1.42, 0.07), P(wx - 0.26, yC, d / 2 + 0.07));
        B.add(M.woodDark, boxGeo(0.48, 1.42, 0.07), P(wx + 0.26, yC, d / 2 + 0.07));
      }
      B.add(M.travertine, boxGeo(1.34, 0.15, 0.24, 3), P(wx, yC + 0.8, d / 2 + 0.05));
      B.add(M.travertine, boxGeo(1.24, 0.12, 0.22, 3), P(wx, yC - 0.8, d / 2 + 0.06));
      if (balcony && f === 1 && i % 2 === 0) {
        const by = yC - 0.88;
        B.add(M.travertine, boxGeo(1.75, 0.13, 0.62, 3), P(wx, by, d / 2 + 0.34));
        B.add(M.woodDark, boxGeo(1.75, 0.07, 0.07, 3), P(wx, by + 0.86, d / 2 + 0.62));
        for (let k = -2; k <= 2; k++) B.add(M.woodDark, boxGeo(0.06, 0.84, 0.06, 3), P(wx + k * 0.4, by + 0.44, d / 2 + 0.62));
      }
    }
  }
  // Ground floor doors and shops with cloth awnings
  const nO = Math.max(1, Math.floor((w - 0.8) / 4.0));
  const awnMats = [M.clothAwn, M.clothOchre, M.clothRed, M.clothCream];
  for (let j = 0; j < nO; j++) {
    const ox = -w / 2 + (w / nO) * (j + 0.5);
    const isShop = shops && (j % 2 === 0 || nO === 1);
    B.add(M.dark, boxGeo(2.0, 2.75, 0.1), P(ox, 1.4, d / 2 + 0.01));
    B.add(M.travertine, boxGeo(2.36, 0.2, 0.26, 3), P(ox, 2.9, d / 2 + 0.05));
    for (const sx of [-1, 1]) B.add(M.travertine, boxGeo(0.18, 2.8, 0.24, 3), P(ox + sx * 1.14, 1.42, d / 2 + 0.05));
    if (isShop) {
      const aw = awnMats[Math.floor(rnd() * awnMats.length)];
      B.add(aw, boxGeo(2.7, 0.055, 1.95, 4), P(ox, 3.15, d / 2 + 0.78, 0, 0.4, 0));
      B.add(M.woodDark, boxGeo(2.1, 0.95, 0.5, 3), P(ox, 0.5, d / 2 + 0.36));
      B.add(M.wood, boxGeo(2.2, 0.07, 0.58, 3), P(ox, 1.0, d / 2 + 0.36));
      for (const sx of [-1.25, 1.25]) B.add(M.woodDark, cylGeo(0.045, 0.05, 2.45, 5, { tile: 2 }), P(ox + sx, 1.24, d / 2 + 1.62));
      // goods
      for (let k = 0; k < 3; k++) B.add(k % 2 ? M.roof : M.plasterYellow, sphereGeo(0.11, 7, 5), P(ox - 0.6 + k * 0.4, 1.12, d / 2 + 0.34));
    } else {
      B.add(M.woodDark, boxGeo(1.9, 2.6, 0.1, 3), P(ox, 1.32, d / 2 + 0.06));
      B.add(M.gold, sphereGeo(0.06, 6, 5), P(ox + 0.75, 1.35, d / 2 + 0.13));
    }
  }
  // A few windows on the two gable sides
  for (const sx of [-1, 1]) {
    for (let f = 1; f < floors; f++) {
      const yC = 0.5 + f * FH + 1.75;
      B.add(M.dark, boxGeo(0.08, 1.25, 0.9), P(sx * (w / 2 + 0.01), yC, 0));
      B.add(M.travertine, boxGeo(0.2, 0.13, 1.2, 3), P(sx * (w / 2 + 0.04), yC + 0.7, 0));
    }
  }
  // Tiled gable roof (ridge along the facade)
  const roofH = 1.4 + d * 0.16;
  const shp = new THREE.Shape();
  shp.moveTo(-d / 2 - 0.55, 0); shp.lineTo(d / 2 + 0.55, 0); shp.lineTo(0, roofH); shp.closePath();
  const rg = new THREE.ExtrudeGeometry(shp, { depth: w + 0.8, bevelEnabled: false });
  rg.rotateY(Math.PI / 2);
  rg.translate(-(w + 0.8) / 2, 0, 0);
  scaleUV(rg, 0.42, 0.42);
  B.add(M.roof, rg, P(0, H + 0.38, 0));
  colliders.push({ type: 'obb', x, z, hw: w / 2 + 0.18, hd: d / 2 + 0.18, rot: -R });
}

// --- Market stall with striped awning, amphorae and baskets.
export function stall(B, M, x, z, yaw, colliders, seed = 1) {
  const rnd = mulberry(seed * 331 + 7);
  const base = M4(x, 0, z, yaw);
  const P = (lx, ly, lz, ry = 0, rx = 0, rz = 0) => base.clone().multiply(M4(lx, ly, lz, ry, rx, rz));
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.75, 0.75]) {
    B.add(M.woodDark, cylGeo(0.05, 0.06, 2.45, 5, { tile: 2 }), P(sx, 1.22, sz));
  }
  B.add(M.wood, boxGeo(2.3, 0.1, 1.1, 3), P(0, 0.92, 0));
  B.add(M.woodDark, boxGeo(2.2, 0.88, 0.12, 3), P(0, 0.46, -0.5));
  const awn = rnd() < 0.5 ? M.clothAwn : M.clothOchre;
  B.add(awn, boxGeo(2.9, 0.05, 2.0, 4), P(0, 2.45, 0.05, 0, 0.2, 0));
  // amphorae
  for (let k = 0; k < 3; k++) {
    const ax = -0.85 + k * 0.3, az = 0.15 + (k % 2) * 0.3;
    B.add(M.plasterPink, cylGeo(0.09, 0.19, 0.62, 9), P(ax, 1.28, az));
    B.add(M.plasterPink, cylGeo(0.045, 0.09, 0.2, 8), P(ax, 1.68, az));
    B.add(M.plasterPink, new THREE.TorusGeometry(0.09, 0.025, 5, 10), P(ax + 0.13, 1.52, az, 0, 0, 0));
  }
  // baskets of fruit and bread
  for (let k = 0; k < 2; k++) {
    const bx = 0.25 + k * 0.5, bz = 0.12 + (k % 2) * 0.25;
    B.add(M.wood, cylGeo(0.27, 0.2, 0.2, 10, { tile: 2 }), P(bx, 1.07, bz));
    for (let f = 0; f < 4; f++) B.add(k ? M.roof : M.plasterYellow, sphereGeo(0.085, 6, 5), P(bx + (rnd() - 0.5) * 0.26, 1.2, bz + (rnd() - 0.5) * 0.26));
  }
  // hanging cloth and a small oil lamp
  B.add(M.clothRed, boxGeo(2.4, 0.5, 0.05, 3), P(0, 2.2, 0.96));
  colliders.push({ type: 'circle', x, z, r: 1.55 });
}

// --- Trees: umbrella pine and cypress.
export function treePine(B, M, x, z, s = 1, colliders = null) {
  const lean = (x * 0.013) % 0.08;
  B.add(M.bark, cylGeo(0.2 * s, 0.34 * s, 6.4 * s, 7, { tile: 2 }), M4(x, 3.2 * s, z, 0, 0, lean));
  const c = [[0, 7.5 * s, 0, 3.7, 0.44], [1.7 * s, 7.1 * s, 0.6 * s, 2.7, 0.42], [-1.5 * s, 7.2 * s, -0.8 * s, 2.6, 0.4], [0.3 * s, 8.2 * s, -0.4 * s, 2.5, 0.4]];
  for (const [ox, oy, oz, r, fy] of c) {
    B.add(M.foliage, sphereGeo(r * s, 10, 7, 3), M4(x + ox, oy, z + oz, ox, 0, 0, [1, fy, 1]));
  }
  if (colliders) colliders.push({ type: 'circle', x, z, r: 0.5 * s });
}
export function treeCypress(B, M, x, z, s = 1, colliders = null) {
  B.add(M.bark, cylGeo(0.16 * s, 0.24 * s, 2.2 * s, 6, { tile: 2 }), M4(x, 1.1 * s, z));
  B.add(M.foliageDark, coneGeo(1.15 * s, 9.0 * s, 8, 2.5), M4(x, 6.0 * s, z));
  if (colliders) colliders.push({ type: 'circle', x, z, r: 0.45 * s });
}

// --- Colossus of Nero: a colossal gilded bronze figure on a marble pedestal.
export function colossus(B, M, x, z, yaw, colliders) {
  B.add(M.travertine, boxGeo(10, 0.8, 10, 4), M4(x, 0.4, z, yaw));
  B.add(M.marble, boxGeo(8.2, 1.0, 8.2, 4), M4(x, 1.3, z, yaw));
  B.add(M.travertine, boxGeo(7.2, 5.6, 7.2, 4), M4(x, 4.6, z, yaw));
  B.add(M.marble, boxGeo(8.4, 0.5, 8.4, 4), M4(x, 7.65, z, yaw));
  // a marble tablet on the front of the pedestal
  B.add(M.plaque, boxGeo(4.6, 1.15, 0.12), M4(x, 4.9, z + 0, yaw).multiply(M4(0, 0, 3.68)));
  const sc = 8.6, headY = 7.9 + 2.42 * sc;
  B.add(M.bronze, statueGeo(), M4(x, 7.9, z, yaw, 0, 0, sc));
  B.add(M.gold, cylGeo(1.25, 1.45, 0.42, 16), M4(x, headY + 0.3, z, yaw));
  for (let k = 0; k < 7; k++) {
    const a = -0.9 + k * 0.3;
    B.add(M.gold, coneGeo(0.17, 2.1, 5), M4(x + Math.sin(a) * 1.35, headY + 1.5, z + Math.cos(a) * 1.35));
  }
  colliders.push({ type: 'circle', x, z, r: 6.4 });
}
