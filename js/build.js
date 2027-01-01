import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ellipseR } from './layout.js';

export const UP = new THREE.Vector3(0, 1, 0);
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function scaleUV(g, su, sv) {
  const uv = g.attributes.uv;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

// Compose a transform matrix (yaw, pitch, roll in radians).
export function M4(px = 0, py = 0, pz = 0, ry = 0, rx = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(px, py, pz), q, typeof s === 'number' ? new THREE.Vector3(s, s, s) : s);
  return m;
}

// Collects geometry per material and merges it into a few meshes.
export class Builder {
  constructor() { this.buckets = new Map(); }
  add(mat, geo, matrix = null) {
    if (matrix) geo.applyMatrix4(matrix);
    if (geo.index) geo = geo.toNonIndexed();
    geo.clearGroups();
    if (!geo.attributes.uv) {
      const n = geo.attributes.position.count;
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    let arr = this.buckets.get(mat);
    if (!arr) { arr = []; this.buckets.set(mat, arr); }
    arr.push(geo);
    return this;
  }
  build(parent, { cast = true, receive = true, name = '' } = {}) {
    for (const [mat, arr] of this.buckets) {
      if (!arr.length) continue;
      const merged = mergeGeometries(arr, false);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      if (name) mesh.name = name;
      parent.add(mesh);
    }
    this.buckets.clear();
    return parent;
  }
}

// ---- primitives with UVs scaled so 1 texture tile = `tile` metres ----------
export function boxGeo(w, h, d, tile = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  // metre-based per-face UVs (box faces keep different world axes)
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, x / tile, z / tile);
    else if (nx >= nz) uv.setXY(i, z / tile, y / tile);
    else uv.setXY(i, x / tile, y / tile);
  }
  return g;
}
export function cylGeo(rt, rb, h, seg = 14, { tile = 4, wrap = false, open = false } = {}) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  if (wrap) scaleUV(g, 1, h / tile);
  else scaleUV(g, Math.max(rt, rb) * Math.PI * 2 / tile, h / tile);
  return g;
}
export function sphereGeo(r, ws = 12, hs = 8, tile = 4) {
  const g = new THREE.SphereGeometry(r, ws, hs);
  scaleUV(g, Math.PI * 2 * r / tile, Math.PI * r / tile);
  return g;
}
export function coneGeo(r, h, seg = 10, tile = 4) {
  const g = new THREE.ConeGeometry(r, h, seg);
  scaleUV(g, Math.PI * 2 * r / tile, h / tile);
  return g;
}

// ---- ring / strip helpers --------------------------------------------------
export function ringPts(a, b, d, y, seg = 180, closed = true) {
  const pts = [], n = closed ? seg + 1 : seg;
  for (let i = 0; i < n; i++) {
    const t = (i / seg) * Math.PI * 2;
    const r = ellipseR(a, b, t) + d;
    pts.push(V3(r * Math.cos(t), y, r * Math.sin(t)));
  }
  return pts;
}

// Quad strip between edge A and edge B. hint: Vector3, 'radial' (outward) or
// 'radialIn', or a function(i) returning a Vector3.
export function stripGeo(A, B, hint, tile = 4, closed = true) {
  const n = A.length, segs = closed ? n - 1 : n - 1;
  const pos = [], nor = [], uv = [];
  let ua = 0;
  const getHint = (mid) => {
    if (typeof hint === 'function') return hint(mid);
    if (hint === 'radial') { const m = mid.clone(); m.y = 0; return m.normalize(); }
    if (hint === 'radialIn') { const m = mid.clone(); m.y = 0; return m.normalize().negate(); }
    return hint;
  };
  for (let i = 0; i < segs; i++) {
    const a0 = A[i], a1 = A[i + 1], b0 = B[i], b1 = B[i + 1];
    const u1 = ua + a0.distanceTo(a1), ub0 = a0.distanceTo(b0), ub1 = a1.distanceTo(b1);
    if (a0.distanceTo(a1) + b0.distanceTo(b1) < 1e-6) { ua = u1; continue; }
    const mid = a0.clone().add(b0).multiplyScalar(0.5);
    const h = getHint(mid);
    let nrm = new THREE.Vector3().subVectors(a1, a0).cross(new THREE.Vector3().subVectors(b0, a0));
    if (nrm.lengthSq() < 1e-12) nrm = new THREE.Vector3().subVectors(b1, a0).cross(new THREE.Vector3().subVectors(b0, a0));
    nrm.normalize();
    let flip = false;
    if (h && nrm.dot(h) < 0) { flip = true; nrm.negate(); }
    const tri = (p, q, r, up, uq, ur) => {
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
      for (let k = 0; k < 3; k++) nor.push(nrm.x, nrm.y, nrm.z);
      uv.push(up[0], up[1], uq[0], uq[1], ur[0], ur[1]);
    };
    const U0 = [ua / tile, 0], U1 = [u1 / tile, 0], V0 = [ua / tile, ub0 / tile], V1 = [u1 / tile, ub1 / tile];
    if (!flip) {
      tri(a0, a1, b1, U0, U1, V1); tri(a0, b1, b0, U0, V1, V0);
    } else {
      tri(a0, b1, a1, U0, V1, U1); tri(a0, b0, b1, U0, V0, V1);
    }
    ua = u1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Adds classical moldings around an ellipse: bands of rectangular section.
// band = { d0, d1, y0, y1, front, top, bottom, inner }
export function addMolding(builder, mat, A, B, bands, seg = 200) {
  for (const bd of bands) {
    if (bd.front) builder.add(mat, stripGeo(ringPts(A, B, bd.d1, bd.y0, seg), ringPts(A, B, bd.d1, bd.y1, seg), 'radial'));
    if (bd.top) builder.add(mat, stripGeo(ringPts(A, B, bd.d0, bd.y1, seg), ringPts(A, B, bd.d1, bd.y1, seg), UP));
    if (bd.bottom) builder.add(mat, stripGeo(ringPts(A, B, bd.d0, bd.y0, seg), ringPts(A, B, bd.d1, bd.y0, seg), bd.bottom === 'up' ? UP : UP.clone().negate()));
    if (bd.inner) builder.add(mat, stripGeo(ringPts(A, B, bd.d0, bd.y0, seg), ringPts(A, B, bd.d0, bd.y1, seg), 'radialIn'));
  }
}

// Frame at a point of an ellipse: x = tangent, y = up, z = inward normal.
export function ellipseFrame(A, B, phi) {
  const px = A * Math.cos(phi), pz = B * Math.sin(phi);
  const tx = -A * Math.sin(phi), tz = B * Math.cos(phi);
  const tl = Math.hypot(tx, tz);
  const T = new THREE.Vector3(tx / tl, 0, tz / tl);
  const In = new THREE.Vector3().crossVectors(T, UP).normalize();
  const m = new THREE.Matrix4().makeBasis(T, UP.clone(), In);
  m.setPosition(px, 0, pz);
  return { m, p: new THREE.Vector3(px, 0, pz), T, In, w: tl * (2 * Math.PI / 80), phi };
}

// ---- arch pieces -----------------------------------------------------------
// Wall panel (x: -w/2..w/2, y: 0..h, z: 0..depth) with an arched opening.
export function archPanelGeo(w, h, aw, spring, depth) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-aw, 0); hole.lineTo(-aw, spring);
  hole.absarc(0, spring, aw, Math.PI, 0, true);
  hole.lineTo(aw, 0); hole.closePath();
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
  scaleUV(g, 0.25, 0.25);
  return g;
}

// Rectangular portal panel with a lintel opening (ground-floor axial gates).
export function portalPanelGeo(w, h, ow, oh, depth) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-ow, 0); hole.lineTo(-ow, oh); hole.lineTo(ow, oh); hole.lineTo(ow, 0); hole.closePath();
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  scaleUV(g, 0.25, 0.25);
  return g;
}

// Half-annulus voussoir ring around an arch opening (centre at origin, y up).
export function archRingGeo(ri, ro, depth, seg = 18) {
  const s = new THREE.Shape();
  s.moveTo(ro, 0);
  s.absarc(0, 0, ro, 0, Math.PI, false);
  s.lineTo(-ri, 0);
  s.absarc(0, 0, ri, Math.PI, 0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
  scaleUV(g, 0.25, 0.25);
  return g;
}

// Simple draped classical statue standing on y = 0, total height ~2.4 m,
// to be scaled by the caller. Built from a lathe robe plus torso and head.
export function statueGeo() {
  const parts = [];
  const prof = [
    [0.46, 0], [0.48, 0.08], [0.40, 0.5], [0.34, 1.0], [0.30, 1.35], [0.34, 1.62], [0.42, 1.78],
  ].map(p => new THREE.Vector2(p[0], p[1]));
  parts.push(new THREE.LatheGeometry(prof, 14));
  const torso = new THREE.CylinderGeometry(0.27, 0.31, 0.5, 12); torso.translate(0, 1.86, 0); parts.push(torso);
  const shoulder = new THREE.SphereGeometry(0.33, 12, 8); shoulder.scale(1.15, 0.55, 0.7); shoulder.translate(0, 2.08, 0); parts.push(shoulder);
  const neck = new THREE.CylinderGeometry(0.11, 0.13, 0.16, 8); neck.translate(0, 2.24, 0); parts.push(neck);
  const head = new THREE.SphereGeometry(0.165, 12, 10); head.scale(0.95, 1.15, 1.0); head.translate(0, 2.42, 0.02); parts.push(head);
  const armL = new THREE.CylinderGeometry(0.085, 0.10, 0.62, 8); armL.rotateZ(0.25); armL.rotateX(-0.35); armL.translate(-0.38, 1.88, 0.08); parts.push(armL);
  const armR = new THREE.CylinderGeometry(0.085, 0.10, 0.62, 8); armR.rotateZ(-0.55); armR.rotateX(-0.5); armR.translate(0.44, 2.02, 0.14); parts.push(armR);
  const cloak = new THREE.CylinderGeometry(0.33, 0.42, 1.5, 12, 1, true, Math.PI * 0.05, Math.PI * 0.7); cloak.translate(0, 1.32, -0.03); parts.push(cloak);
  const geos = parts.map(g => { const uv = g.attributes.uv; if (uv) scaleUV(g, 0.5, 0.5); return g.index ? g.toNonIndexed() : g; });
  return mergeStatues(geos);
}
function mergeStatues(geos) {
  for (const g of geos) { g.clearGroups(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
  return mergeGeometries(geos, false);
}
