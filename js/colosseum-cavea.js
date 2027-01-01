import * as THREE from 'three';
import {
  RIM, WALL, LANE, DECK, CAVEA, STAIRS, STAIR_HW, STAIR_PRO, STAIR_RUN, ellipseR,
} from './layout.js';
import { M4, V3, boxGeo, stripGeo, ellipseFrame, scaleUV, UP } from './build.js';
import { ringArc } from './colosseum-facade.js';

export const HYPO_HOLE = { x0: -34, x1: -15, z0: -6.5, z1: 6.5 };
export const WALL_H = DECK + 0.45;

function remapV(g, f) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * f);
  return g;
}

// Strip along the seating between radial fractions fIn..fOut (0 = rim, 1 = WALL).
function fStrip(fIn, yIn, fOut, yOut, t0, t1, n, hint, tile = 4) {
  const A = [], B = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n);
    const r0 = ellipseR(RIM.a, RIM.b, t), r1 = ellipseR(WALL.a, WALL.b, t);
    const ra = r0 + fIn * (r1 - r0), rb = r0 + fOut * (r1 - r0);
    A.push(V3(ra * Math.cos(t), yIn, ra * Math.sin(t)));
    B.push(V3(rb * Math.cos(t), yOut, rb * Math.sin(t)));
  }
  return stripGeo(A, B, hint, tile, false);
}

// Wall cap at a radial cut through the podium wall, facing along the tangent.
function wallCap(te, sign) {
  const rI = ellipseR(RIM.a, RIM.b, te), rO = rI + 0.52;
  const c = Math.cos(te), s = Math.sin(te);
  const A = [V3(rI * c, 0, rI * s), V3(rO * c, 0, rO * s)];
  const B = [V3(rI * c, WALL_H, rI * s), V3(rO * c, WALL_H, rO * s)];
  return stripGeo(A, B, V3(-s * sign, 0, c * sign), 4, false);
}

export function buildCavea(B, M, colliders) {
  const seg = 180;
  // ---- Podium wall, cut at the four gates and the eight arena stairs ----
  const gaps = [];
  for (const t of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    gaps.push({ t, h: (LANE + 0.05) / ellipseR(RIM.a, RIM.b, t), gate: true });
  }
  for (const st of STAIRS) gaps.push({ t: st.t, h: (st.hw + 0.1) / ellipseR(RIM.a, RIM.b, st.t) });
  let ints = [];
  for (const g of gaps) {
    let a = g.t - g.h, b = g.t + g.h;
    if (a < 0) { ints.push([a + Math.PI * 2, Math.PI * 2]); ints.push([0, b]); }
    else if (b > Math.PI * 2) { ints.push([a, Math.PI * 2]); ints.push([0, b - Math.PI * 2]); }
    else ints.push([a, b]);
  }
  ints.sort((p, q) => p[0] - q[0]);
  const merged = [];
  for (const iv of ints) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1] + 1e-4) last[1] = Math.max(last[1], iv[1]);
    else merged.push([iv[0], iv[1]]);
  }
  const arcs = [];
  for (let i = 0; i < merged.length; i++) {
    const a = merged[i][1];
    const b = i === merged.length - 1 ? merged[0][0] + Math.PI * 2 : merged[i + 1][0];
    if (b - a > 1e-3) arcs.push([a, b]);
  }
  for (const [a, b] of arcs) {
    const n = Math.max(6, Math.round((b - a) / (Math.PI * 2) * seg));
    // marble face toward the arena
    B.add(M.marble, stripGeo(ringArc(RIM.a, RIM.b, 0, 0, a, b, n), ringArc(RIM.a, RIM.b, 0, WALL_H, a, b, n), 'radialIn'));
    // painted podium frieze
    B.add(M.podiumFrieze, remapV(stripGeo(ringArc(RIM.a, RIM.b, -0.035, 2.55, a, b, n), ringArc(RIM.a, RIM.b, -0.035, 3.5, a, b, n), 'radialIn', 8), 8 / 0.95));
    // parapet top and inner face
    B.add(M.marble, stripGeo(ringArc(RIM.a, RIM.b, -0.05, WALL_H, a, b, n), ringArc(RIM.a, RIM.b, 0.52, WALL_H, a, b, n), UP));
    B.add(M.marble, stripGeo(ringArc(RIM.a, RIM.b, 0.52, DECK, a, b, n), ringArc(RIM.a, RIM.b, 0.52, WALL_H, a, b, n), 'radial'));
    B.add(M.marble, wallCap(a, -1));
    B.add(M.marble, wallCap(b, 1));
  }
  // Gate lintels above the four tunnel mouths into the arena
  for (const t of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const f = ellipseFrame(RIM.a, RIM.b, t);
    const m = f.m.clone().multiply(M4(0, DECK + 0.45, 0.1));
    B.add(M.marble, boxGeo(2 * LANE + 0.9, 0.72, 1.0), m);
  }
  // ---- Arena stairs (stepped blocks climbing from the sand to the podium) ----
  const steps = 20, rise = DECK / steps, tread = STAIR_RUN / steps;
  for (const st of STAIRS) {
    const f = ellipseFrame(RIM.a, RIM.b, st.t);
    const base = f.m;
    for (let s = 0; s < steps; s++) {
      const d = -STAIR_PRO + (s + 0.5) * tread; // outward distance from the rim
      const top = (s + 1) * rise;
      B.add(M.marble, boxGeo(2 * STAIR_HW, top, tread + 0.02), base.clone().multiply(M4(0, top / 2, -d)));
    }
    // low cheek walls
    for (const sx of [-1, 1]) {
      B.add(M.marble, boxGeo(0.24, 1.15, STAIR_RUN - 0.3), base.clone().multiply(M4(sx * (STAIR_HW + 0.1), 0.575, -(STAIR_PRO + (STAIR_RUN - 0.3) / 2 - STAIR_PRO))));
    }
  }

  // ---- Podium walkway and seating rows ----
  B.add(M.marble, fStrip(0.012, DECK, CAVEA.walkEnd, DECK, 0, Math.PI * 2, seg, UP));
  const AISLES = 16, ah = 0.018;
  for (let zi = 0; zi < CAVEA.zones.length; zi++) {
    const z = CAVEA.zones[zi];
    const mat = zi === 0 ? M.marble : zi === 1 ? M.travertine : M.wood;
    for (let r = 0; r < z.n; r++) {
      const fa = z.f0 + (z.f1 - z.f0) * (r / z.n), fb = z.f0 + (z.f1 - z.f0) * ((r + 1) / z.n);
      const y = z.y0 + (r + 1) * z.rise, yPrev = z.y0 + r * z.rise;
      for (let k = 0; k < AISLES; k++) {
        const t0 = (k * Math.PI * 2) / AISLES + ah, t1 = ((k + 1) * Math.PI * 2) / AISLES - ah;
        const n = Math.max(4, Math.round((t1 - t0) / (Math.PI * 2) * seg));
        B.add(mat, fStrip(fa, y, fb, y, t0, t1, n, UP));
        B.add(mat, fStrip(fa, yPrev, fa, y, t0, t1, n, 'radialIn'));
      }
    }
    // radial aisle ramp in this zone
    for (let k = 0; k < AISLES; k++) {
      const tc = (k * Math.PI * 2) / AISLES;
      B.add(M.marble, fStrip(z.f0, z.y0, z.f1, z.y1, tc - ah, tc + ah, 2, UP));
    }
  }
  // Flat walkways between the zones and the top gallery
  const y1 = CAVEA.zones[0].y1, y2 = CAVEA.zones[1].y1, y3 = CAVEA.zones[2].y1;
  B.add(M.travertine, fStrip(CAVEA.zones[0].f1, y1, CAVEA.zones[1].f0, y1, 0, Math.PI * 2, seg, UP, 6));
  B.add(M.travertine, fStrip(CAVEA.zones[1].f1, y2, CAVEA.zones[2].f0, y2, 0, Math.PI * 2, seg, UP, 6));
  B.add(M.travertine, fStrip(CAVEA.zones[2].f1, y3, 1.0, y3, 0, Math.PI * 2, seg, UP, 6));
  // Outer boundary wall of the top gallery with a low parapet
  B.add(M.marble, stripGeo(ringArc(WALL.a, WALL.b, -0.45, y3, 0, Math.PI * 2, seg), ringArc(WALL.a, WALL.b, -0.45, y3 + 1.05, 0, Math.PI * 2, seg), 'radialIn'));
  B.add(M.marble, stripGeo(ringArc(WALL.a, WALL.b, -0.45, y3 + 1.05, 0, Math.PI * 2, seg), ringArc(WALL.a, WALL.b, 0.12, y3 + 1.05, 0, Math.PI * 2, seg), UP));

  // ---- Arena sand floor with the open hypogeum viewing section ----
  const shp = new THREE.Shape();
  shp.absellipse(0, 0, RIM.a - 0.06, RIM.b - 0.06, 0, Math.PI * 2, false, 0);
  const hp = new THREE.Path();
  hp.moveTo(HYPO_HOLE.x0, HYPO_HOLE.z0); hp.lineTo(HYPO_HOLE.x0, HYPO_HOLE.z1);
  hp.lineTo(HYPO_HOLE.x1, HYPO_HOLE.z1); hp.lineTo(HYPO_HOLE.x1, HYPO_HOLE.z0); hp.closePath();
  shp.holes.push(hp);
  const floor = new THREE.ShapeGeometry(shp, 56);
  scaleUV(floor, 0.125, 0.125);
  floor.rotateX(-Math.PI / 2);
  B.add(M.sand, floor, M4(0, 0.02, 0));

  // Wooden barrier fence around the viewing section
  const H = HYPO_HOLE, off = 1.05;
  const x0 = H.x0 - off, x1 = H.x1 + off, z0 = H.z0 - off, z1 = H.z1 + off;
  const posts = [];
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 10) { posts.push([x, z0]); posts.push([x, z1]); }
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 6) { posts.push([x0, z]); posts.push([x1, z]); }
  for (const [px, pz] of posts) {
    B.add(M.woodDark, boxGeo(0.11, 1.1, 0.11, 3), M4(px, 0.57, pz));
    B.add(M.gold, new THREE.SphereGeometry(0.075, 8, 6), M4(px, 1.16, pz));
  }
  for (const y of [0.5, 0.98]) {
    for (const pz of [z0, z1]) B.add(M.woodDark, boxGeo(x1 - x0, 0.07, 0.07, 3), M4((x0 + x1) / 2, y, pz));
    for (const px of [x0, x1]) B.add(M.woodDark, boxGeo(0.07, 0.07, z1 - z0, 3), M4(px, y, (z0 + z1) / 2));
  }
  colliders.push({ type: 'obb', x: (H.x0 + H.x1) / 2, z: (H.z0 + H.z1) / 2, hw: (H.x1 - H.x0) / 2 + off + 0.15, hd: (H.z1 - H.z0) / 2 + off + 0.15, rot: 0 });
}
