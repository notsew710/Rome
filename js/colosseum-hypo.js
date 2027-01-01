import * as THREE from 'three';
import { OUT, RIM, WALL, LANE, DECK } from './layout.js';
import { M4, boxGeo, cylGeo, sphereGeo, stripGeo, ringPts, scaleUV } from './build.js';

// Four axial passages from the outer gates to the arena (travertine tunnels).
export function buildTunnels(B, M, extras) {
  const specs = [
    { axis: 'z', sign: 1 }, { axis: 'z', sign: -1 },
    { axis: 'x', sign: 1 }, { axis: 'x', sign: -1 },
  ];
  const SEAM = M.woodDark;
  for (const sp of specs) {
    const rim = sp.axis === 'z' ? RIM.b : RIM.a;
    const out = sp.axis === 'z' ? OUT.b : OUT.a;
    const z0 = rim - 0.55, z1 = out + 0.15, len = z1 - z0, mid = (z0 + z1) / 2;
    const Bm = sp.axis === 'z' ? M4(0, 0, sp.sign * mid) : M4(sp.sign * mid, 0, 0, sp.sign * Math.PI / 2);
    const place = (lx, y, lz = 0) => Bm.clone().multiply(M4(lx, y, lz));
    const H = 4.3;
    for (const sx of [-1, 1]) B.add(M.travertine, boxGeo(0.5, H + 1.0, len), place(sx * (LANE + 0.25), (H + 1.0) / 2));
    B.add(M.travertine, boxGeo(2 * LANE + 1.0, 0.32, len), place(0, H + 0.16));
    B.add(M.slabs, boxGeo(2 * LANE + 0.5, 0.08, len), place(0, 0.04));
    // ribs and transverse beams
    for (let lz = -len / 2 + 3; lz < len / 2 - 2; lz += 6.4) {
      for (const sx of [-1, 1]) B.add(M.travertine, boxGeo(0.44, H, 0.72), place(sx * (LANE - 0.22), H / 2, lz));
      B.add(M.travertine, boxGeo(2 * LANE, 0.42, 0.62), place(0, H - 0.21, lz));
      // oil lamp on alternating sides
      const sx = Math.round(lz) % 2 ? 1 : -1;
      B.add(M.lamp, sphereGeo(0.085, 8, 6), place(sx * (LANE - 0.36), 2.95, lz + 2.0));
      B.add(M.bronzeDark, cylGeo(0.03, 0.05, 0.55, 5, { tile: 2 }), place(sx * (LANE - 0.2), 3.16, lz + 2.0, 0, 0, sx * 0.9));
    }
    // service doors set in the tunnel walls
    for (let lz = -len / 2 + 6, k = 0; lz < len / 2 - 5; lz += 12.8, k++) {
      const sx = k % 2 ? 1 : -1;
      B.add(M.woodDark, boxGeo(0.12, 2.7, 1.5, 3), place(sx * (LANE - 0.05), 1.35, lz));
      B.add(M.marble, boxGeo(0.2, 0.26, 1.92), place(sx * (LANE - 0.08), 2.86, lz));
      for (const dz of [-0.82, 0.82]) B.add(M.marble, boxGeo(0.2, 2.85, 0.2), place(sx * (LANE - 0.08), 1.42, lz + dz));
      B.add(M.gold, sphereGeo(0.055, 6, 5), place(sx * (LANE - 0.14), 1.35, lz + 0.42));
    }
  }
  // two warm lamps light the main south tunnel near the arena mouth
  extras.push({ type: 'point', x: 0, y: 3.1, z: 36, color: 0xffb36b, intensity: 26, distance: 26 });
  extras.push({ type: 'point', x: 0, y: 3.1, z: 58, color: 0xffb36b, intensity: 22, distance: 26 });
}

// Underground service level below the arena (hypogeum), seen through the cutaway.
export function buildHypogeum(B, M) {
  const FLOOR = -4.4, TOPY = -0.25, H = TOPY - FLOOR;
  // dim floor and outer wall
  const fl = new THREE.CircleGeometry(1, 48);
  fl.scale(RIM.a - 0.9, RIM.b - 0.9, 1); fl.rotateX(-Math.PI / 2);
  scaleUV(fl, 16, 10);
  B.add(M.earth, fl, M4(0, FLOOR, 0));
  B.add(M.shadowStone, stripGeo(ringPts(RIM.a - 1.0, RIM.b - 1.0, 0, FLOOR, 96), ringPts(RIM.a - 1.0, RIM.b - 1.0, 0, TOPY, 96), 'radialIn'));
  B.add(M.shadowStone, stripGeo(ringPts(RIM.a - 1.0, RIM.b - 1.0, 0, TOPY, 96), ringPts(RIM.a - 0.2, RIM.b - 0.2, 0, TOPY, 96), M0Down()));
  const height = H - 0.9;
  // central gallery walls (parallel to the major axis)
  for (const sz of [-1, 1]) {
    B.add(M.shadowStone, boxGeo(80, height, 0.8, 6), M4(0, FLOOR + height / 2, sz * 3.3));
    B.add(M.shadowStone, boxGeo(80, 0.28, 1.1, 6), M4(0, FLOOR + height - 0.14, sz * 3.3));
  }
  // transverse chamber walls with doorways
  for (let x = -39.6; x <= 40; x += 7.2) {
    for (const sz of [-1, 1]) {
      for (const seg of [[4.0, 10.5], [12.6, 25.0]]) {
        const len = seg[1] - seg[0], cz = sz * (seg[0] + len / 2);
        if (Math.abs(x) > RIM.a * Math.sqrt(Math.max(0.05, 1 - Math.pow(cz / RIM.b, 2))) - 1.5) continue;
        B.add(M.shadowStone, boxGeo(0.62, height, len, 6), M4(x, FLOOR + height / 2, cz));
      }
    }
  }
  // wooden hoists and platforms
  const liftX = [-36, -29.5, -23, -16.5, -10, -3.5, 3.5, 10, 23];
  for (let i = 0; i < liftX.length; i++) {
    const x = liftX[i], sz = i % 2 ? 1 : -1, zc = sz * 8.0;
    const py = FLOOR + 1.6 + (i % 3) * 0.75;
    B.add(M.wood, boxGeo(2.6, 0.22, 5.6, 2), M4(x, py, zc));
    for (const dz of [-2.5, 2.5]) {
      B.add(M.woodDark, cylGeo(0.11, 0.13, TOPY - FLOOR - 0.4, 6, { tile: 2 }), M4(x + dz * 0.42, FLOOR + (TOPY - FLOOR - 0.4) / 2, zc + dz));
    }
    // ropes
    for (const dz of [-2.2, 2.2]) B.add(M.iron, cylGeo(0.025, 0.025, TOPY - py - 0.3, 4, { tile: 2 }), M4(x - 0.9, (TOPY + py) / 2, zc + dz));
  }
  // cages and props near the cutaway
  for (const x of [-31, -24.6, -18.2]) {
    B.add(M.woodDark, boxGeo(2.2, 1.6, 2.2, 2), M4(x, FLOOR + 0.8, -14.2));
    B.add(M.iron, boxGeo(2.3, 0.1, 2.3, 2), M4(x, FLOOR + 1.62, -14.2));
    for (let k = 0; k < 4; k++) B.add(M.iron, boxGeo(0.05, 1.55, 0.05, 2), M4(x - 0.8 + k * 0.53, FLOOR + 0.8, -13.08));
  }
  // a warm glow in the underground passages
  return { lights: [{ x: -24, y: FLOOR + 2.2, z: 0, color: 0xffa257, intensity: 48, distance: 46 }, { x: 16, y: FLOOR + 2.2, z: 0, color: 0xffa257, intensity: 26, distance: 36 }] };
}

function M0Down() { return new THREE.Vector3(0, -1, 0); }
