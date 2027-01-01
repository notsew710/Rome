import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RIM, WALL, CAVEA, LANE, ellipseR } from './layout.js';
import { mulberry } from './texcore.js';

const TUNICS = [0xd9cfba, 0xc9b48c, 0xb98b4e, 0x9c5a3c, 0x7a7448, 0x6f7f8c, 0x8c4a3a, 0x6b5a48, 0xb59a6e, 0xd2c2a2, 0xa88a58];
const STOLAE = [0xe3dac8, 0xd8bfa8, 0xcaa89c, 0xcfc0a0, 0xb9a58c];
const SKINS = [0xd9a67f, 0xc48d66, 0xa9764f, 0x8f623f, 0xe0b48d];
const HAIRS = [0x2b1d14, 0x3a2517, 0x1e1610, 0x5a4632, 0x7a6a55];

const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

function tinted(geo, hex) {
  const col = new THREE.Color(hex);
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Standard standing Roman figure (local origin at the feet, facing +z), 1.7 m tall.
function figureGeo(rnd, opts = {}) {
  const parts = [];
  const add = (g, hex, m) => {
    if (m) g.applyMatrix4(m);
    if (g.index) g = g.toNonIndexed();
    g.clearGroups();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    parts.push(tinted(g, hex));
  };
  const tunic = opts.tunic ?? pick(rnd, TUNICS), skin = pick(rnd, SKINS), hair = pick(rnd, HAIRS);
  const M4 = (px, py, pz, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(
    new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
  add(new THREE.SphereGeometry(0.115, 8, 6), skin, M4(0, 1.58, 0.01));
  add(new THREE.SphereGeometry(0.122, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, M4(0, 1.6, -0.005));
  add(new THREE.CylinderGeometry(0.185, 0.23, 0.56, 8, 1, true), tunic, M4(0, 1.17, 0));
  add(new THREE.CylinderGeometry(0.23, 0.35, 0.52, 8, 1, true), tunic, M4(0, 0.68, 0));
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.56, 6, 1, true), skin, M4(-0.27, 1.14, 0.02, 0, 0, 0.14));
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.56, 6, 1, true), skin, M4(0.27, 1.14, 0.02, 0, 0, -0.14));
  add(new THREE.CylinderGeometry(0.068, 0.085, 0.5, 6, 1, true), skin, M4(-0.1, 0.26, 0));
  add(new THREE.CylinderGeometry(0.068, 0.085, 0.5, 6, 1, true), skin, M4(0.1, 0.26, 0));
  add(new THREE.BoxGeometry(0.11, 0.05, 0.24), 0x4a3626, M4(-0.1, 0.025, 0.04));
  add(new THREE.BoxGeometry(0.11, 0.05, 0.24), 0x4a3626, M4(0.1, 0.025, 0.04));
  if (opts.toga) {
    // diagonal toga sash across the chest
    add(new THREE.BoxGeometry(0.13, 0.72, 0.03), opts.sash ?? 0xe8e0d0, M4(0.02, 1.17, 0.2, 0, 0, 0.55));
  }
  if (opts.guard) {
    add(new THREE.SphereGeometry(0.14, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), 0xc79a45, M4(0, 1.62, 0));
    add(new THREE.BoxGeometry(0.46, 0.72, 0.06), 0x8f2a20, M4(-0.32, 1.05, 0.08));
    add(new THREE.SphereGeometry(0.07, 6, 4), 0xd8ad4c, M4(-0.32, 1.08, 0.13));
    add(new THREE.CylinderGeometry(0.022, 0.025, 2.3, 5), 0x5a4630, M4(0.36, 1.2, 0.02));
    add(new THREE.ConeGeometry(0.05, 0.24, 5), 0xb8b8b8, M4(0.36, 2.45, 0.02));
  }
  return mergeGeometries(parts, false);
}

// Seated spectator built from very cheap geometry (used with InstancedMesh).
function seatedGeos() {
  const body = mergeGeometries([
    new THREE.CylinderGeometry(0.19, 0.25, 0.6, 6, 1, true).translate(0, 0.95, 0),
    new THREE.BoxGeometry(0.42, 0.16, 0.5).translate(0, 0.56, 0.18),
    new THREE.BoxGeometry(0.34, 0.52, 0.14).translate(0, 0.25, 0.4),
    new THREE.CylinderGeometry(0.3, 0.36, 0.32, 6, 1, true).translate(0, 0.5, 0.05),
  ].map(g => g.toNonIndexed()), false);
  const head = new THREE.SphereGeometry(0.115, 6, 4).scale(0.92, 1.08, 0.95).translate(0, 1.4, 0.03).toNonIndexed();
  const hair = new THREE.SphereGeometry(0.123, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 1.43, 0.0).toNonIndexed();
  for (const g of [body, head, hair]) { g.clearGroups(); g.computeVertexNormals(); }
  return { body, head, hair };
}

export function buildPeople(scene, M) {
  const rnd = mulberry(8080);
  const group = new THREE.Group();
  group.name = 'people';
  scene.add(group);

  // ---- Seated spectators on the cavea ---------------------------------------
  const seats = [];
  const zoneOcc = [0.5, 0.3, 0.16];
  for (let zi = 0; zi < CAVEA.zones.length; zi++) {
    const z = CAVEA.zones[zi];
    for (let r = 0; r < z.n; r++) {
      const f = z.f0 + (z.f1 - z.f0) * ((r + 0.56) / z.n);
      const y = z.y0 + (r + 1) * z.rise + 0.02;
      let t = 0.02, guard = 0;
      while (t < Math.PI * 2 - 0.02 && guard++ < 4000) {
        // local radius at ray t
        const r0 = ellipseR(RIM.a, RIM.b, t), r1 = ellipseR(WALL.a, WALL.b, t);
        const rm = r0 + f * (r1 - r0);
        const dt = 0.86 / Math.max(20, rm);
        t += dt;
        // radial aisle windows at k*pi/8: skip
        const aisle = (Math.PI / 8);
        const da = Math.abs(t - Math.round(t / aisle) * aisle) * rm;
        if (da < 1.15) continue;
        let occ = zoneOcc[zi];
        if (zi === 0 && r < 5) occ = 0.62;
        if (zi === 2) occ *= (1 - 0.65 * r / z.n);
        if (rnd() > occ) continue;
        const rr = rm + (rnd() - 0.5) * 0.12;
        const x = Math.cos(t) * rr, zz = Math.sin(t) * rr;
        const yaw = Math.atan2(-Math.cos(t), -Math.sin(t)) + (rnd() - 0.5) * 0.24;
        const sc = 0.9 + rnd() * 0.2;
        const female = rnd() < 0.22;
        seats.push({
          x, y: y - 0.1, z: zz, yaw, sc, female,
          tunic: female ? pick(rnd, STOLAE) : pick(rnd, TUNICS),
          skin: pick(rnd, SKINS), hair: pick(rnd, HAIRS),
        });
      }
    }
  }
  const geos = seatedGeos();
  const mkMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });
  const bodyIM = new THREE.InstancedMesh(geos.body, mkMat(), seats.length);
  const headIM = new THREE.InstancedMesh(geos.head, mkMat(), seats.length);
  const hairIM = new THREE.InstancedMesh(geos.hair, mkMat(), seats.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  seats.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.yaw, 0);
    dummy.scale.set(s.sc * (s.female ? 0.92 : 1), s.sc, s.sc);
    dummy.updateMatrix();
    bodyIM.setMatrixAt(i, dummy.matrix); headIM.setMatrixAt(i, dummy.matrix); hairIM.setMatrixAt(i, dummy.matrix);
    bodyIM.setColorAt(i, col.set(s.tunic));
    headIM.setColorAt(i, col.set(s.skin));
    hairIM.setColorAt(i, col.set(s.hair).multiplyScalar(s.female && rnd() < 0.5 ? 1.6 : 1));
  });
  for (const im of [bodyIM, headIM, hairIM]) {
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
    group.add(im);
  }

  // ---- Walking citizens -------------------------------------------------------
  const personMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, envMapIntensity: 0.4 });
  const walkers = [];
  const kinds = new Set([0xd9cfba, 0xc9b48c, 0xb98b4e, 0x9c5a3c, 0x7a7448, 0x6f7f8c]);
  const addWalker = (params, opts) => {
    const mesh = new THREE.Mesh(figureGeo(rnd, { ...opts, tunic: pick(rnd, [...kinds]) }), personMat);
    mesh.castShadow = false; mesh.receiveShadow = true;
    group.add(mesh);
    walkers.push({ mesh, ...params });
  };
  // strollers around the plaza
  for (let i = 0; i < 10; i++) {
    addWalker({ kind: 'ring', a0: rnd() * Math.PI * 2, ra: 104 + rnd() * 8, rb: 88 + rnd() * 8, speed: (0.9 + rnd() * 0.5) * (rnd() < 0.5 ? 1 : -1), ph: rnd() * 10 }, { toga: rnd() < 0.4 });
  }
  // walkers on the south avenue
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    addWalker({ kind: 'line', x: side * (2.2 + rnd() * 4.2), z0: 104, dz: side, len: 70, speed: 1.05 + rnd() * 0.4, ph: rnd() * 70 }, { toga: rnd() < 0.4 });
  }
  // walkers on the east and west avenues
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, east = i < 4;
    addWalker({ kind: 'lineX', z: side * (2.2 + rnd() * 3.8), x0: east ? 104 : -104, dx: east ? 1 : -1, len: 58, speed: 1.0 + rnd() * 0.4, ph: rnd() * 58 }, { toga: rnd() < 0.4 });
  }

  // ---- Static groups: shoppers, gate queue, guards -----------------------------
  const statics = [];
  const addStatic = (x, y, z, yaw, opts) => {
    const g = figureGeo(rnd, opts);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1)));
    statics.push(g);
  };
  // shoppers at the market stalls
  for (const [sx, sz] of [[8.0, 114.5], [-7.2, 124], [8.1, 136], [-7.9, 147], [7.4, 171], [-8.0, 183]]) {
    for (let k = 0; k < 2; k++) addStatic(sx - Math.sign(sx) * (1.2 + k * 0.7), 0.03, sz + (rnd() - 0.5) * 1.6 + k * 0.8, Math.atan2(-sx, 0) + (rnd() - 0.5) * 0.8, { toga: rnd() < 0.3 });
  }
  // small group by the south gate and on the plaza
  for (let k = 0; k < 3; k++) addStatic(5.2 + k * 0.7, 0.03, 103.5 + (k % 2) * 0.8, -0.6 + k * 0.5, { toga: k === 0 });
  for (let k = 0; k < 3; k++) addStatic(-24 + k * 0.8, 0.03, 100 + (k % 2) * 0.7, 1.2 + k * 0.4, { toga: k === 1 });
  // guards at the main entrances (inside the south gate tunnel mouth and at the pulvinar)
  addStatic(-2.2, 0.0, 29.4, 2.6, { guard: true, tunic: 0x8f2a20 });
  addStatic(2.2, 0.0, 29.4, -2.6, { guard: true, tunic: 0x8f2a20 });
  addStatic(-6.4, 4.6, -28.6, 0.2, { guard: true, tunic: 0x8f2a20 });
  addStatic(6.4, 4.6, -28.6, -0.2, { guard: true, tunic: 0x8f2a20 });
  addStatic(38.6, 0.0, -2.2, -1.6, { guard: true, tunic: 0x8f2a20 });
  addStatic(38.6, 0.0, 2.2, -1.6, { guard: true, tunic: 0x8f2a20 });
  const staticMesh = new THREE.Mesh(mergeGeometries(statics, false), personMat);
  staticMesh.castShadow = true; staticMesh.receiveShadow = true;
  group.add(staticMesh);

  function update(t) {
    for (const w of walkers) {
      let x, z, y = 0.03, yaw;
      if (w.kind === 'ring') {
        const a = w.a0 + w.speed * t / 98;
        x = Math.cos(a) * w.ra; z = Math.sin(a) * w.rb;
        const dx = -Math.sin(a) * w.ra * Math.sign(w.speed), dz = Math.cos(a) * w.rb * Math.sign(w.speed);
        yaw = Math.atan2(dx, dz);
        y = 0.035;
      } else if (w.kind === 'line') {
        const s = ((w.ph + t * w.speed) % w.len);
        x = w.x; z = w.z0 + s * w.dz; yaw = w.dz > 0 ? 0 : Math.PI;
        y = 0.03;
      } else {
        const s = ((w.ph + t * w.speed) % w.len);
        x = w.x0 + s * w.dx; z = w.z; yaw = w.dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        y = 0.03;
      }
      w.mesh.position.set(x, y, z);
      w.mesh.rotation.y = yaw;
      w.mesh.rotation.z = Math.sin(t * 3.2 + w.ph) * 0.025;
    }
  }

  return { update, colliders: [], seatCount: seats.length };
}
