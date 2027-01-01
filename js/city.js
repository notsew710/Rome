import * as THREE from 'three';
import { Builder, M4, boxGeo, stripGeo, ringPts, coneGeo, scaleUV, UP } from './build.js';
import { OUT, ellipseR } from './layout.js';
import { insula, stall, treePine, treeCypress, colossus } from './city-buildings.js';
import { temple, aqueduct, hill } from './city-buildings2.js';
import { mulberry } from './texcore.js';

const PLAZA = { a: 122, b: 106 };
const RING = { a: 138, b: 122 };
const COLOSSUS = { x: 128, z: 34 };
const TEMPLE = { x: 60, z: -178, yaw: -0.294 };
const HILL = { x: -152, z: 130 };

export function buildCity(M) {
  const group = new THREE.Group();
  group.name = 'city';
  const colliders = [];
  const B = new Builder();
  const rnd = mulberry(2024);
  const plasters = ['plasterOchre', 'plasterRed', 'plasterCream', 'plasterYellow', 'plasterPink', 'plasterGrey'];
  const pick = () => plasters[Math.floor(rnd() * plasters.length)];
  const TAU = Math.PI * 2;

  // ---- Paving: travertine plaza, cobbled ring, four avenues ----------------
  B.add(M.slabs, stripGeo(ringPts(OUT.a + 1.3, OUT.b + 1.3, 0, 0.03, 180), ringPts(PLAZA.a, PLAZA.b, 0, 0.03, 180), UP, 6));
  B.add(M.cobble, stripGeo(ringPts(PLAZA.a, PLAZA.b, 0, 0.016, 180), ringPts(RING.a, RING.b, 0, 0.016, 180), UP, 5));
  B.add(M.cobble, boxGeo(15, 0.04, 168, 5), M4(0, 0.022, 188));
  B.add(M.cobble, boxGeo(15, 0.04, 168, 5), M4(0, 0.022, -188));
  B.add(M.cobble, boxGeo(168, 0.04, 15, 5), M4(188, 0.022, 0));
  B.add(M.cobble, boxGeo(168, 0.04, 15, 5), M4(-188, 0.022, 0));
  // paved apron in front of the temple
  B.add(M.slabs, boxGeo(36, 0.05, 26, 5), M4(TEMPLE.x, 0.025, TEMPLE.z + 22, TEMPLE.yaw));

  // ---- Insulae along the four avenues --------------------------------------
  let seed = 1;
  for (const row of [{ axis: 'z', sign: 1 }, { axis: 'z', sign: -1 }, { axis: 'x', sign: 1 }, { axis: 'x', sign: -1 }]) {
    for (const side of [-1, 1]) {
      // keep the court of the Colossus open on the east avenue
      let along = (row.axis === 'x' && row.sign > 0 && side > 0) ? 146 : 112;
      while (along < 244) {
        const w = 10.5 + rnd() * 5.5, d = 8.5 + rnd() * 4;
        if (along + w > 246) break;
        const cAlong = along + w / 2, off = 10.6 + d / 2;
        const floors = 2 + Math.floor(rnd() * 3);
        const opt = { w, d, floors, plaster: pick(), seed: seed++, shops: true, balcony: rnd() < 0.75 };
        if (row.axis === 'z') {
          opt.x = side * off; opt.z = row.sign * cAlong;
          opt.yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        } else {
          opt.x = row.sign * cAlong; opt.z = side * off;
          opt.yaw = side > 0 ? Math.PI : 0;
        }
        insula(B, M, opt, colliders);
        along += w + 1.0 + rnd() * 1.8;
      }
    }
  }

  // ---- Buildings around the plaza in two loose rings ------------------------
  const skips = [[0, 0.25], [Math.PI / 2, 0.27], [Math.PI, 0.25], [Math.PI * 1.5, 0.27], [2.435, 0.52], [0.26, 0.22], [5.007, 0.32]];
  const skipped = t => {
    const tt = ((t % TAU) + TAU) % TAU;
    for (const [c, h] of skips) {
      const d = Math.abs(Math.atan2(Math.sin(tt - c), Math.cos(tt - c)));
      if (d < h) return true;
    }
    return false;
  };
  for (const [ringOff, count, baseSeed] of [[13, 42, 300], [46, 36, 500]]) {
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count) * TAU + (rnd() - 0.5) * 0.035;
      if (skipped(t)) continue;
      const w = 11 + rnd() * 5, d = 9 + rnd() * 4, floors = 2 + Math.floor(rnd() * 3);
      const rr = ellipseR(PLAZA.a + ringOff + d / 2, PLAZA.b + ringOff + d / 2, t);
      const cx = Math.cos(t) * rr, cz = Math.sin(t) * rr;
      if (ringOff > 30 && Math.hypot(cx - COLOSSUS.x, cz - COLOSSUS.z) < 14) continue;
      const yaw = Math.atan2(-Math.cos(t), -Math.sin(t));
      insula(B, M, { x: cx, z: cz, w, d, floors, plaster: pick(), seed: baseSeed + i, shops: ringOff < 20, balcony: true, yaw }, colliders);
    }
  }

  // ---- Landmarks -------------------------------------------------------------
  temple(B, M, TEMPLE.x, TEMPLE.z, TEMPLE.yaw, colliders);
  colossus(B, M, COLOSSUS.x, COLOSSUS.z, Math.atan2(-COLOSSUS.x, -COLOSSUS.z), colliders);
  aqueduct(B, M, 158, 150, 300, 22);
  aqueduct(B, M, -300, -70, -164, -142);
  hill(B, M, HILL.x, HILL.z, colliders);

  // ---- Market stalls along the main south avenue ----------------------------
  let si = 1;
  for (let z = 113; z <= 196; z += 11.6) {
    const side = si % 2 ? 1 : -1;
    stall(B, M, side * 8.7, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, colliders, si++);
  }

  // ---- Umbrella pines and cypresses around the plaza and near the temple ----
  const pineAngles = [0.62, 0.95, 1.2, 1.95, 2.15, 3.55, 3.85, 5.2, 5.5, 5.85];
  for (let i = 0; i < pineAngles.length; i++) {
    const t = pineAngles[i], r = ellipseR(110, 94, t);
    treePine(B, M, Math.cos(t) * r, Math.sin(t) * r, 0.9 + (i % 3) * 0.12, colliders);
  }
  for (const [ox, oz, s] of [[-20, 4, 1], [20, 4, 1.05], [-22, -6, 0.9], [23, -6, 0.95]]) {
    treeCypress(B, M, TEMPLE.x + ox, TEMPLE.z + oz + 6, s, colliders);
  }
  for (const [x, z, s] of [[-9.2, 108, 1], [9.2, 148, 1], [-9.2, 176, 0.95]]) treeCypress(B, M, x, z, s, colliders);

  // ---- Distant city blocks and hills (outside the walkable area) ------------
  for (let i = 0; i < 110; i++) {
    const t = rnd() * TAU, r = 160 + rnd() * 165;
    const x = Math.cos(t) * r, z = Math.sin(t) * r;
    if (Math.abs(x) < 14 || Math.abs(z) < 14) continue;
    if (Math.hypot(x - HILL.x, z - HILL.z) < 66) continue;
    if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 34) continue;
    if (Math.hypot(x - COLOSSUS.x, z - COLOSSUS.z) < 24) continue;
    const w = 9 + rnd() * 8, d = 8 + rnd() * 6, h = 7 + rnd() * 13;
    B.add(M[pick()], boxGeo(w, h, d, 5), M4(x, h / 2, z));
    B.add(M.roof, boxGeo(w + 0.8, 1.6, d + 0.8, 4), M4(x, h + 0.8, z));
  }
  for (const [hx, hz, hr, hh] of [[330, 250, 170, 66], [-350, -40, 190, 50], [-90, -440, 240, 62], [380, -190, 160, 46]]) {
    const g = coneGeo(hr, hh, 26, 8);
    scaleUV(g, 4, 2);
    B.add(M.grass, g, M4(hx, hh / 2 - 3, hz));
  }

  B.build(group, { name: 'city-merged' });
  return { group, colliders, update() {} };
}
