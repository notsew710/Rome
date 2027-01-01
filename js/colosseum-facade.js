import * as THREE from 'three';
import {
  OUT, WALL, LANE, PLINTH, PANEL_H, ENTAB, ATTIC_BASE, ATTIC_TOP, ROOF_TOP, ATTIC_H,
  levelBase, levelTop, ellipseR,
} from './layout.js';
import {
  M4, boxGeo, cylGeo, sphereGeo, coneGeo, stripGeo, ringPts, addMolding, ellipseFrame,
  archPanelGeo, portalPanelGeo, archRingGeo, statueGeo, scaleUV, UP,
} from './build.js';

// Elliptical arc between two angles (used where rings must skip the gateways).
export function ringArc(a, b, d, y, t0, t1, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n);
    const r = ellipseR(a, b, t) + d;
    pts.push(new THREE.Vector3(r * Math.cos(t), y, r * Math.sin(t)));
  }
  return pts;
}

// Angular half-width of the four gate openings on the facade.
const GATE_ANGLES = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
function gateHalfAngle() {
  return Math.asin(Math.min(0.9, (LANE + 0.55) / Math.max(OUT.a, OUT.b)));
}

// Base steps and roof parapet.
export function addFacadeTrims(B, M) {
  const skip = gateHalfAngle();
  // Base steps, interrupted at the four gate portals.
  const stepBands = [
    { d0: -0.2, d1: 1.15, y0: 0, y1: 0.27, front: true, top: true },
    { d0: -0.2, d1: 0.62, y0: 0.27, y1: PLINTH, front: true, top: true },
  ];
  const segN = 160, gapW = skip;
  for (let g = 0; g < 4; g++) {
    const t0 = GATE_ANGLES[g] + gapW;
    const tt1 = (g === 3 ? GATE_ANGLES[0] + Math.PI * 2 : GATE_ANGLES[g + 1]) - gapW;
    const n = Math.max(8, Math.round((tt1 - t0) / (Math.PI * 2) * segN));
    for (const bd of stepBands) {
      B.add(M.travertine, stripGeo(ringArc(OUT.a, OUT.b, bd.d1, bd.y0, t0, tt1, n), ringArc(OUT.a, OUT.b, bd.d1, bd.y1, t0, tt1, n), 'radial'));
      B.add(M.travertine, stripGeo(ringArc(OUT.a, OUT.b, bd.d0, bd.y1, t0, tt1, n), ringArc(OUT.a, OUT.b, bd.d1, bd.y1, t0, tt1, n), UP));
    }
  }
  // Threshold slabs at each gate.
  for (const t of GATE_ANGLES) {
    const f = ellipseFrame(OUT.a, OUT.b, t);
    const w = 2 * LANE + 0.5;
    B.add(M.slabs, boxGeo(w, 0.12, 2.6, 4), M4(f.m.elements[12], 0.06, f.m.elements[14], Math.atan2(f.T.x, f.T.z) + Math.PI / 2));
  }
  // Entablatures above each arcade storey.
  for (let k = 0; k < 3; k++) {
    const yT = levelTop(k);
    addMolding(B, M.travertine, OUT.a, OUT.b, [
      { d0: -0.05, d1: 0.30, y0: yT - ENTAB, y1: yT - 1.08, front: true },
      { d0: -0.05, d1: 0.24, y0: yT - 1.08, y1: yT - 0.56, front: true },
      { d0: -0.05, d1: 0.86, y0: yT - 0.56, y1: yT - 0.24, front: true, top: true, bottom: true },
      { d0: -0.05, d1: 1.0, y0: yT - 0.24, y1: yT, front: true, top: true },
    ]);
  }
  // Attic cornice and parapet.
  addMolding(B, M.travertine, OUT.a, OUT.b, [
    { d0: -0.05, d1: 0.42, y0: ATTIC_TOP - 0.55, y1: ATTIC_TOP, front: true },
    { d0: -0.05, d1: 1.12, y0: ATTIC_TOP, y1: ATTIC_TOP + 0.62, front: true, top: true, bottom: true },
    { d0: -0.05, d1: 1.24, y0: ATTIC_TOP + 0.62, y1: ATTIC_TOP + 0.95, front: true, top: true },
  ]);
  addMolding(B, M.travertine, OUT.a, OUT.b, [
    { d0: 0.15, d1: 0.55, y0: ROOF_TOP, y1: ROOF_TOP + 0.85, front: true, top: true, inner: true },
  ]);
  // Dark wall of the inner ambulatory, seen through the ground-floor arcade.
  const A2 = OUT.a - 4.8, B2 = OUT.b - 4.8;
  const H2 = levelTop(2);
  const gA2 = Math.asin(Math.min(0.9, (LANE + 0.15) / A2));
  // lower part is cut at the four gate passages; the upper storeys stay closed
  for (let g = 0; g < 4; g++) {
    const t0 = GATE_ANGLES[g] + gA2;
    const tt1 = (g === 3 ? GATE_ANGLES[0] + Math.PI * 2 : GATE_ANGLES[g + 1]) - gA2;
    B.add(M.shadowStone, stripGeo(ringArc(A2, B2, 0, 0, t0, tt1, 40), ringArc(A2, B2, 0, 4.9, t0, tt1, 40), 'radial'));
  }
  B.add(M.shadowStone, stripGeo(ringArc(A2, B2, 0, 4.9, 0, Math.PI * 2, 120), ringArc(A2, B2, 0, H2, 0, Math.PI * 2, 120), 'radial'));
  // Ambulatory floor (so the arcade openings do not show bare ground).
  B.add(M.slabs, stripGeo(ringPts(A2, B2, -0.2, 0.03, 120), ringPts(OUT.a, OUT.b, 0.2, 0.03, 120), UP, 4));
}
