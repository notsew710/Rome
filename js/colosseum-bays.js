import * as THREE from 'three';
import { OUT, WALL, LANE, PANEL_H, ATTIC_BASE, ATTIC_H, levelBase } from './layout.js';
import {
  M4, boxGeo, cylGeo, coneGeo, ellipseFrame, archPanelGeo, portalPanelGeo, archRingGeo, statueGeo,
} from './build.js';

function addColumn(B, M, mat, base, lx, lz, y0, k) {
  const top = y0 + PANEL_H;
  const mul = (px, py, pz, ry = 0, rx = 0, rz = 0, s = 1) => base.clone().multiply(M4(lx + px, py, lz + pz, ry, rx, rz, s));
  // pedestal block
  B.add(M.travertine, boxGeo(1.15, 0.36, 1.15), mul(0, y0 + 0.18, 0.24));
  const shaftH = PANEL_H - 0.36 - 0.92;
  B.add(M.column, cylGeo(0.31, 0.41, shaftH, 14, { wrap: true, tile: 4 }), mul(0, y0 + 0.36 + shaftH / 2, 0));
  if (k === 0) {
    // Tuscan: simple echinus and abacus
    B.add(mat, cylGeo(0.50, 0.35, 0.34, 14), mul(0, top - 0.54, 0));
    B.add(mat, boxGeo(1.16, 0.2, 1.16), mul(0, top - 0.16, 0.06));
  } else if (k === 1) {
    // Ionic: echinus with two volutes
    B.add(mat, cylGeo(0.46, 0.34, 0.3, 14), mul(0, top - 0.56, 0));
    for (const sx of [-1, 1]) {
      B.add(mat, cylGeo(0.17, 0.17, 0.52, 10), mul(sx * 0.42, top - 0.36, 0.06, 0, Math.PI / 2, 0));
    }
    B.add(mat, boxGeo(1.3, 0.2, 1.22), mul(0, top - 0.15, 0.06));
  } else {
    // Corinthian: bell capital with acanthus tips and abacus
    B.add(mat, cylGeo(0.62, 0.34, 0.72, 12), mul(0, top - 0.52, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      B.add(mat, coneGeo(0.13, 0.58, 5), mul(Math.cos(a) * 0.42, top - 0.62, Math.sin(a) * 0.42 + 0.02));
    }
    B.add(mat, boxGeo(1.36, 0.22, 1.28), mul(0, top - 0.16, 0.06));
  }
}

export function buildBays(B, M) {
  const N = 80, D = (Math.PI * 2) / N;
  for (let i = 0; i < N; i++) {
    const f = ellipseFrame(OUT.a, OUT.b, i * D);
    const w = f.w * 0.995, base = f.m;
    const isGate = i % 20 === 0;
    for (let k = 0; k < 3; k++) {
      const y0 = levelBase(k);
      const m = base.clone().multiply(M4(0, y0, 0));
      if (k === 0 && isGate) {
        B.add(M.travertine, portalPanelGeo(w, PANEL_H, LANE, 4.3, 0.9), m);
        B.add(M.travertine, boxGeo(2 * LANE + 0.75, 0.55, 0.98), base.clone().multiply(M4(0, y0 + 4.3 + 0.275, -0.26)));
        B.add(M.marble, boxGeo(2 * LANE + 0.5, 0.16, 0.62), base.clone().multiply(M4(0, y0 + 4.3 + 0.08, -0.25)));
      } else {
        const aw = Math.min(2.0, w * 0.30);
        const spring = PANEL_H - aw - 1.05;
        B.add(M.travertine, archPanelGeo(w, PANEL_H, aw, spring, 0.9), m);
        B.add(M.travertine, archRingGeo(aw, aw + 0.48, 0.24), base.clone().multiply(M4(0, y0 + spring, -0.24)));
        B.add(M.marble, boxGeo(0.56, 0.9, 0.42), base.clone().multiply(M4(0, y0 + spring + aw + 0.28, -0.2)));
        if (k >= 1) {
          B.add(M.marble, boxGeo(2 * aw, 0.92, 0.36), m.clone().multiply(M4(0, 0.46, 0.3)));
          if (i % 5 === 2) {
            B.add(i % 10 === 2 ? M.bronze : M.marble, statueGeo(), base.clone().multiply(M4(0, y0 + 0.92, 0.34, Math.PI, 0, 0, 0.98)));
          }
        }
      }
      addColumn(B, M, k === 2 ? M.marble : M.travertine, base, -w / 2, -0.42, y0, k);
    }
    // Attic storey: plain wall, pilaster, window or bronze shield
    const midY = ATTIC_BASE + ATTIC_H / 2;
    B.add(M.travertine, boxGeo(w, ATTIC_H, 0.92), base.clone().multiply(M4(0, midY, 0.46)));
    B.add(M.travertine, boxGeo(0.66, ATTIC_H - 0.75, 0.26), base.clone().multiply(M4(-w / 2, midY, -0.12)));
    B.add(M.travertine, boxGeo(0.88, 0.34, 0.4), base.clone().multiply(M4(-w / 2, ATTIC_BASE + 0.17, -0.12)));
    B.add(M.marble, boxGeo(0.94, 0.32, 0.44), base.clone().multiply(M4(-w / 2, ATTIC_BASE + ATTIC_H - 0.22, -0.12)));
    const wy = ATTIC_BASE + 6.3;
    if (i % 2 === 0) {
      B.add(M.dark, boxGeo(1.0, 1.55, 0.1), base.clone().multiply(M4(0, wy, 0.0)));
      B.add(M.marble, boxGeo(1.42, 0.17, 0.36), base.clone().multiply(M4(0, wy - 0.86, -0.07)));
      B.add(M.marble, boxGeo(1.32, 0.15, 0.32), base.clone().multiply(M4(0, wy + 0.86, -0.05)));
      B.add(M.marble, boxGeo(0.14, 1.5, 0.3), base.clone().multiply(M4(-0.58, wy, -0.05)));
      B.add(M.marble, boxGeo(0.14, 1.5, 0.3), base.clone().multiply(M4(0.58, wy, -0.05)));
    } else {
      B.add(M.bronze, cylGeo(0.64, 0.64, 0.1, 20), base.clone().multiply(M4(0, wy, -0.05, 0, Math.PI / 2, 0)));
      B.add(M.gold, cylGeo(0.2, 0.2, 0.16, 12), base.clone().multiply(M4(0, wy, -0.09, 0, Math.PI / 2, 0)));
      B.add(M.bronzeDark, cylGeo(0.56, 0.56, 0.14, 20), base.clone().multiply(M4(0, wy, -0.02, 0, Math.PI / 2, 0)));
    }
  }
}
