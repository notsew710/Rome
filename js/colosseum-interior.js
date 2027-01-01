import * as THREE from 'three';
import {
  OUT, WALL, RIM, DECK, TOP, CAVEA, ATTIC_TOP, ellipseR,
} from './layout.js';
import {
  M4, V3, boxGeo, cylGeo, sphereGeo, coneGeo, stripGeo, ringPts, addMolding, ellipseFrame, scaleUV, UP,
} from './build.js';
import { MAST_BASE_Y, MAST_H, MAST_D } from './colosseum-decor.js';

const DOWN = new THREE.Vector3(0, -1, 0);

// Portico on top of the summa cavea, its roof, and the upper interior wall.
export function buildGallery(B, M) {
  const GA = WALL.a - 1.0, GB = WALL.b - 1.0;
  const y0 = CAVEA.zones[2].y1, colH = 5.6, nCol = 76;
  for (let i = 0; i < nCol; i++) {
    const base = ellipseFrame(GA, GB, (i / nCol) * Math.PI * 2).m;
    B.add(M.travertine, boxGeo(0.78, 0.32, 0.78), base.clone().multiply(M4(0, y0 + 0.16, 0)));
    B.add(M.column, cylGeo(0.24, 0.31, colH - 0.55, 10, { wrap: true, tile: 4 }), base.clone().multiply(M4(0, y0 + 0.32 + (colH - 0.55) / 2, 0)));
    B.add(M.marble, cylGeo(0.34, 0.25, 0.22, 10), base.clone().multiply(M4(0, y0 + colH - 0.34, 0)));
    B.add(M.marble, boxGeo(0.74, 0.23, 0.74), base.clone().multiply(M4(0, y0 + colH - 0.11, 0)));
  }
  const yT = y0 + colH;
  addMolding(B, M.travertine, GA, GB, [
    { d0: -0.1, d1: 0.26, y0: yT, y1: yT + 0.62, front: true, inner: true },
    { d0: -0.1, d1: 0.42, y0: yT + 0.62, y1: yT + 1.25, front: true, top: true, inner: true, bottom: true },
  ], 160);
  // roof ring sloping from the portico out to the facade, with its soffit
  const yEdge = yT + 2.45;
  const yWall = yEdge - 0.38;
  B.add(M.roof, stripGeo(ringPts(GA, GB, 0.1, yT + 1.25, 160), ringPts(OUT.a - 1.0, OUT.b - 1.0, 0, yWall, 160), UP, 4));
  B.add(M.wood, stripGeo(ringPts(GA, GB, 0.1, yT + 1.25, 160), ringPts(OUT.a - 1.0, OUT.b - 1.0, 0, yWall - 0.16, 160), DOWN, 4));
  // inner face of the attic above the roof, closing the view from the arena
  B.add(M.travertine, stripGeo(ringPts(OUT.a - 1.05, OUT.b - 1.05, 0, yWall, 160), ringPts(OUT.a - 1.05, OUT.b - 1.05, 0, ATTIC_TOP - 0.4, 160), 'radialIn'));
}

// Imperial box (pulvinar) on the north side of the podium.
export function buildPulvinar(B, M, colliders) {
  const f = ellipseFrame(RIM.a, RIM.b, Math.PI * 1.5);
  const base = f.m;
  const P = (lx, ly, lz) => base.clone().multiply(M4(lx, ly, lz));
  const top = DECK + 1.35;
  // platform
  B.add(M.marble, boxGeo(10.2, 1.35, 4.3), P(0, DECK + 0.675, -2.55));
  B.add(M.marble, boxGeo(10.5, 0.16, 4.55), P(0, top, -2.55));
  B.add(M.podiumFrieze, boxGeo(10.24, 0.7, 0.06), P(0, DECK + 0.72, -0.38));
  // columns and gilded capitals
  const colH = 3.5;
  const cols = [[-3.9, -0.75], [-1.3, -0.75], [1.3, -0.75], [3.9, -0.75], [-3.9, -4.45], [3.9, -4.45]];
  for (const [cx, cz] of cols) {
    B.add(M.marble, boxGeo(0.52, 0.3, 0.52), P(cx, top + 0.31, cz));
    B.add(M.marble, cylGeo(0.16, 0.21, colH - 0.5, 12, { wrap: true, tile: 4 }), P(cx, top + 0.3 + (colH - 0.5) / 2, cz));
    B.add(M.gold, cylGeo(0.24, 0.17, 0.2, 10), P(cx, top + colH - 0.2, cz));
    B.add(M.gold, boxGeo(0.56, 0.16, 0.56), P(cx, top + colH - 0.06, cz));
  }
  // entablature above the columns
  B.add(M.marble, boxGeo(10.0, 0.42, 4.3), P(0, top + colH + 0.18, -2.6));
  B.add(M.gold, boxGeo(10.25, 0.1, 4.55), P(0, top + colH + 0.44, -2.6));
  // purple canopy cloth with gold fringe
  const can = new THREE.PlaneGeometry(9.6, 5.0, 12, 8);
  can.rotateX(-Math.PI / 2);
  const cp = can.attributes.position;
  for (let j = 0; j < cp.count; j++) {
    const x = cp.getX(j), z = cp.getZ(j);
    cp.setY(j, 0.28 - 0.28 * Math.pow(Math.abs(x) / 4.8, 2) + 0.22 * Math.sin((z / 5.0 + 0.5) * Math.PI));
  }
  can.computeVertexNormals();
  scaleUV(can, 1.5, 1.0);
  B.add(M.clothPurple, can, P(0, top + colH + 0.62, -2.55));
  B.add(M.gold, boxGeo(9.7, 0.08, 0.08), P(0, top + colH + 0.72, -0.03));
  B.add(M.gold, boxGeo(9.7, 0.08, 0.08), P(0, top + colH + 0.72, -5.07));
  for (let k = -4; k <= 4; k++) B.add(M.gold, coneGeo(0.07, 0.34, 5), P(k * 1.08, top + colH + 0.52, -0.03));
  // hanging imperial banners
  for (const sx of [-1, 1]) {
    const g = new THREE.PlaneGeometry(1.15, 2.6, 4, 6);
    const gp = g.attributes.position;
    for (let j = 0; j < gp.count; j++) {
      const u = gp.getX(j) / 1.15 + 0.5, v = gp.getY(j) / 2.6 + 0.5;
      gp.setZ(j, Math.sin(u * Math.PI) * 0.07 + Math.sin(v * 4 + u * 2) * 0.03);
    }
    g.computeVertexNormals();
    B.add(M.bannerPurple, g, P(sx * 4.55, top + colH - 0.85, -0.5));
  }
  // gilded throne and the emperor in a purple toga
  B.add(M.gold, boxGeo(1.5, 0.7, 0.9), P(0, top + 0.5, -3.7));
  B.add(M.gold, boxGeo(1.5, 1.5, 0.16), P(0, top + 1.35, -4.12));
  for (const sx of [-0.76, 0.76]) B.add(M.gold, boxGeo(0.14, 1.0, 0.86), P(sx, top + 1.05, -3.68));
  B.add(M.clothPurple, cylGeo(0.26, 0.4, 1.15, 12), P(0, top + 1.35, -3.55, 0, -0.1, 0));
  B.add(M.clothPurple, boxGeo(0.72, 0.34, 0.62), P(0, top + 1.05, -3.45));
  B.add(M.marble, sphereGeo(0.19, 12, 10), P(0, top + 2.12, -3.5));
  const wreath = new THREE.TorusGeometry(0.2, 0.035, 6, 14);
  B.add(M.gold, wreath, P(0, top + 2.2, -3.5, 0, Math.PI / 2.6, 0));
  B.add(M.gold, sphereGeo(0.075, 8, 6), P(0, top + colH + 1.0, -2.5));
  // marble balustrade panels at the sides of the box
  for (const sx of [-1, 1]) B.add(M.marble, boxGeo(0.35, 1.0, 3.6), P(sx * 5.0, top + 0.5, -2.55));
  const wp = f.p.clone().addScaledVector(f.In, -2.55);
  colliders.push({ type: 'obb', x: wp.x, z: wp.z, hw: 5.35, hd: 2.35, rot: 0 });
}

// Velarium: linen awning stretched from the masts over the south-west half.
export function buildVelarium(G, M, B) {
  const innerA = RIM.a + 0.66 * (WALL.a - RIM.a), innerB = RIM.b + 0.66 * (WALL.b - RIM.b);
  const yIn = TOP + 9.6, yOut = MAST_BASE_Y + MAST_H - 0.25;
  const outA = OUT.a + MAST_D, outB = OUT.b + MAST_D;
  const t0 = 0.14, t1 = Math.PI + 0.34;
  const n = 96, A = [], Bo = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n);
    const rIn = ellipseR(innerA, innerB, t), rOut = ellipseR(outA, outB, t);
    A.push(V3(rIn * Math.cos(t), yIn, rIn * Math.sin(t)));
    Bo.push(V3(rOut * Math.cos(t), yOut, rOut * Math.sin(t)));
  }
  B.add(M.clothAwn, stripGeo(A, Bo, UP, 6, false));
  // scalloped valance hanging from the inner edge
  const n2 = 240, A2 = [], B2 = [];
  for (let i = 0; i <= n2; i++) {
    const t = t0 + (t1 - t0) * (i / n2);
    const rIn = ellipseR(innerA, innerB, t);
    const sag = 0.5 + 0.75 * Math.pow(Math.abs(Math.sin(t * 40)), 1.2);
    A2.push(V3(rIn * Math.cos(t), yIn, rIn * Math.sin(t)));
    B2.push(V3((rIn - 0.25) * Math.cos(t), yIn - sag, (rIn - 0.25) * Math.sin(t)));
  }
  B.add(M.clothAwn, stripGeo(A2, B2, 'radialIn', 6, false));
  // rigging: radial ropes to the masts and a rope around the inner ring
  const pts = [];
  const Dm = (Math.PI * 2) / 80;
  for (let k = 0; k < 80; k++) {
    const t = k * Dm;
    let tt = t; if (tt < t0) tt += Math.PI * 2;
    if (tt > t0 && tt < t1) {
      const rIn = ellipseR(innerA, innerB, t), rOut = ellipseR(outA, outB, t);
      pts.push(rIn * Math.cos(t), yIn + 0.05, rIn * Math.sin(t), rOut * Math.cos(t), yOut, rOut * Math.sin(t));
    }
  }
  for (let i = 0; i < 96; i++) {
    const ta = t0 + (t1 - t0) * (i / 96), tb = t0 + (t1 - t0) * ((i + 1) / 96);
    const ra = ellipseR(innerA, innerB, ta), rb = ellipseR(innerA, innerB, tb);
    pts.push(ra * Math.cos(ta), yIn + 0.05, ra * Math.sin(ta), rb * Math.cos(tb), yIn + 0.05, rb * Math.sin(tb));
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3c2c1e }));
  G.add(lines);
}
