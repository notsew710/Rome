import * as THREE from 'three';
import { M4, boxGeo, cylGeo, sphereGeo, coneGeo, stripGeo, ellipseFrame, archPanelGeo, statueGeo, scaleUV, UP } from './build.js';
import { ellipseR } from './layout.js';

// --- A grand Roman temple: podium, stairs, columned porch, pediment and tiled roof.
export function temple(B, M, x, z, yaw, colliders) {
  const base = M4(x, 0, z, yaw);
  const P = (lx, ly, lz, ry = 0, rx = 0, rz = 0, sc = 1) => base.clone().multiply(M4(lx, ly, lz, ry, rx, rz, sc));
  const PZ = 4.2;
  // podium
  B.add(M.travertine, boxGeo(30, PZ, 20, 4), P(0, PZ / 2, 0));
  B.add(M.marble, boxGeo(30.6, 0.34, 20.6, 4), P(0, PZ + 0.17, 0));
  // front stairs (descending toward +z)
  for (let s = 0; s < 8; s++) {
    const h = (s + 1) * (PZ / 8);
    B.add(M.travertine, boxGeo(17, h, 0.62, 4), P(0, h / 2, 10.3 + (7 - s) * 0.62));
  }
  // columns
  const colH = 8.8, yCol = PZ + 0.34;
  const colPos = [];
  for (let i = 0; i < 6; i++) colPos.push([-12 + i * 4.8, 8.2]);
  for (const sx of [-1, 1]) for (const zz of [3.6, -2.0]) colPos.push([sx * 12.2, zz]);
  for (const [cx, cz] of colPos) {
    B.add(M.marble, boxGeo(1.5, 0.35, 1.5, 4), P(cx, yCol + 0.175, cz));
    B.add(M.column, cylGeo(0.5, 0.64, colH - 0.95, 14, { wrap: true, tile: 4 }), P(cx, yCol + 0.35 + (colH - 0.95) / 2, cz));
    B.add(M.marble, cylGeo(0.72, 0.5, 0.38, 14), P(cx, yCol + colH - 0.42, cz));
    B.add(M.gold, boxGeo(1.38, 0.22, 1.38), P(cx, yCol + colH - 0.12, cz));
  }
  // inner cella with doorway
  B.add(M.marble, boxGeo(17.4, colH, 10.0, 4), P(0, yCol + colH / 2, -2.4));
  B.add(M.dark, boxGeo(3.6, 6.2, 0.12), P(0, yCol + 3.1, 2.62));
  B.add(M.gold, boxGeo(4.2, 0.3, 0.2), P(0, yCol + 6.4, 2.66));
  for (const sx of [-2.0, 2.0]) B.add(M.gold, boxGeo(0.34, 6.3, 0.22), P(sx, yCol + 3.2, 2.66));
  // entablature
  const yE = yCol + colH;
  B.add(M.marble, boxGeo(29.4, 1.1, 20.2, 4), P(0, yE + 0.55, 0));
  B.add(M.travertine, boxGeo(30.2, 0.5, 21.0, 4), P(0, yE + 1.35, 0));
  B.add(M.gold, boxGeo(30.4, 0.1, 21.2), P(0, yE + 1.64, 0));
  // pediment and roof
  const pedH = 4.4;
  const shp = new THREE.Shape();
  shp.moveTo(-15.4, 0); shp.lineTo(15.4, 0); shp.lineTo(0, pedH); shp.closePath();
  const rg = new THREE.ExtrudeGeometry(shp, { depth: 21.0, bevelEnabled: false });
  rg.rotateY(0); // shape x = width, z = depth
  rg.translate(0, 0, -10.5);
  scaleUV(rg, 0.3, 0.3);
  B.add(M.roof, rg, P(0, yE + 1.7, 0));
  // marble pediment face at the front
  const tri = new THREE.Shape();
  tri.moveTo(-14.6, 0); tri.lineTo(14.6, 0); tri.lineTo(0, pedH - 0.5); tri.closePath();
  const tg = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false });
  scaleUV(tg, 0.25, 0.25);
  B.add(M.marble, tg, P(0, yE + 1.72, 10.48));
  B.add(M.gold, sphereGeo(0.55, 10, 8), P(0, yE + 1.72 + pedH - 0.3, 10.75));
  for (const sx of [-1, 1]) B.add(M.gold, sphereGeo(0.42, 8, 6), P(sx * 14.6, yE + 2.15, 10.75));
  // colliders: podium, stairs
  colliders.push({ type: 'obb', x, z, hw: 15.4, hd: 10.4, rot: -yaw });
  const sw = new THREE.Vector3(0, 0, 13.1).applyMatrix4(base);
  colliders.push({ type: 'obb', x: sw.x, z: sw.z, hw: 8.6, hd: 2.8, rot: -yaw });
}

// --- Distant aqueduct arcade (Arcus Neroniani style), outside the walkable area.
export function aqueduct(B, M, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len;
  const n = Math.max(3, Math.floor(len / 8.2)), bw = len / n, H = 19;
  const base = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), UP.clone(), new THREE.Vector3(uz, 0, -ux));
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * bw;
    const m = base.clone(); m.setPosition(x0 + ux * s, 0, z0 + uz * s);
    B.add(M.travertine, archPanelGeo(bw + 0.05, H, 2.7, 10.8, 2.6), m);
    B.add(M.travertine, boxGeo(bw + 0.1, 2.0, 3.4, 4), m.clone().multiply(M4(0, H + 1.0, 1.3)));
    B.add(M.travertine, boxGeo(1.1, H, 1.2, 4), m.clone().multiply(M4(-bw / 2, H / 2, -0.35)));
  }
}

// --- Palatine Hill with terraces, retaining walls, pines and a palace on top.
export function hill(B, M, cx, cz, colliders) {
  const tiers = [
    { rx: 54, rz: 46, y0: 0, y1: 9 },
    { rx: 41, rz: 34, y0: 9, y1: 18 },
    { rx: 27, rz: 22, y0: 18, y1: 27 },
  ];
  for (const t of tiers) {
    const h = t.y1 - t.y0;
    const g = cylGeo(1, 1.04, h, 40, { wrap: true, tile: 4 });
    // UVs: wrap u around the ellipse perimeter, v in metres
    scaleUV(g, Math.PI * (t.rx + t.rz) / 4, 1);
    B.add(M.travertine, g, M4(cx, t.y0 + h / 2, cz, 0, 0, 0, [t.rx, 1, t.rz]));
    const cap = new THREE.CircleGeometry(1, 36);
    cap.scale(t.rx, t.rz, 1); cap.rotateX(-Math.PI / 2);
    scaleUV(cap, t.rx * 1.6, t.rz * 1.6);
    B.add(M.grass, cap, M4(cx, t.y1 + 0.02, cz));
  }
  // pines and cypresses on the terraces
  const trees = [[-30, 10, 1, 'p'], [26, -8, 1.05, 'p'], [-6, -24, 0.95, 'c'], [30, 18, 1.0, 'c'], [-18, 22, 1.1, 'c']];
  for (const [ox, oz, s, k] of trees) {
    const r = Math.hypot(ox, oz);
    const ty = r < 27 ? 27 : r < 41 ? 18 : 9;
    if (k === 'p') B.add(M.foliage, sphereGeo(4.2 * s, 9, 6, 3), M4(cx + ox, ty + 8.4 * s, cz + oz, 0, 0, 0, [1, 0.42, 1]));
    else B.add(M.foliageDark, coneGeo(1.2 * s, 9 * s, 7, 2.5), M4(cx + ox, ty + 4.8 * s, cz + oz));
    if (k === 'p') B.add(M.bark, cylGeo(0.25 * s, 0.38 * s, 6.4 * s, 6, { tile: 2 }), M4(cx + ox, ty + 3.2 * s, cz + oz));
    else B.add(M.bark, cylGeo(0.16 * s, 0.24 * s, 1.6 * s, 5, { tile: 2 }), M4(cx + ox, ty + 0.8 * s, cz + oz));
  }
  // imperial palace on the summit
  const yT = 27;
  B.add(M.travertine, boxGeo(34, 2.2, 22, 4), M4(cx, yT + 1.1, cz));
  B.add(M.plasterCream, boxGeo(26, 9.5, 15, 4), M4(cx - 2, yT + 2.2 + 4.75, cz - 2));
  B.add(M.plasterPink, boxGeo(11, 12.5, 13, 4), M4(cx + 14, yT + 2.2 + 6.25, cz - 1));
  B.add(M.marble, boxGeo(27.5, 0.5, 16.5, 4), M4(cx - 2, yT + 12.2, cz - 2));
  // mock portico along the palace front
  for (let i = 0; i < 8; i++) {
    B.add(M.marble, cylGeo(0.36, 0.46, 6.8, 10, { wrap: true, tile: 4 }), M4(cx - 13 + i * 3.5, yT + 2.2 + 3.4, cz + 6.3));
  }
  B.add(M.travertine, boxGeo(27, 0.9, 3.4, 4), M4(cx - 2, yT + 9.6, cz + 6.0));
  B.add(M.roof, boxGeo(29, 1.6, 18, 4), M4(cx - 2, yT + 12.9, cz - 2));
  B.add(M.roof, boxGeo(13, 2.0, 15, 4), M4(cx + 14, yT + 14.9, cz - 1));
  colliders.push({ type: 'circle', x: cx, z: cz, r: 57 });
}
