import * as THREE from 'three';
import { OUT, LANE, ROOF_TOP, levelTop, ellipseR } from './layout.js';
import { M4, boxGeo, cylGeo, sphereGeo, ellipseFrame, statueGeo, scaleUV } from './build.js';

export const MAST_BASE_Y = ROOF_TOP + 0.85;
export const MAST_H = 8.2;
export const MAST_D = 0.72; // distance outward from the facade face

// Banner cloth with a soft vertical fold, hanging from a timber rod.
function bannerGeo(width = 1.45, height = 3.4, fold = 0.16) {
  const g = new THREE.PlaneGeometry(width, height, 6, 10);
  const p = g.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const u = p.getX(j) / width + 0.5, v = p.getY(j) / height + 0.5;
    p.setZ(j, -(0.06 + Math.sin(u * Math.PI) * fold + Math.sin(v * 5.0 + u * 2.5) * 0.035 + (1 - v) * 0.06));
  }
  g.computeVertexNormals();
  return g;
}

export function buildDecor(B, M, colliders) {
  const N = 80, D = (Math.PI * 2) / N;
  for (let i = 0; i < N; i++) {
    const phi = i * D, f = ellipseFrame(OUT.a, OUT.b, phi);
    const w = f.w * 0.995, base = f.m;
    // Velarium corbel and mast above the parapet
    B.add(M.travertine, boxGeo(0.44, 0.55, 1.0), base.clone().multiply(M4(0, ROOF_TOP - 0.02, -0.78)));
    B.add(M.woodDark, cylGeo(0.16, 0.16, 0.36, 8, { tile: 3 }), base.clone().multiply(M4(0, MAST_BASE_Y + 0.1, -MAST_D)));
    B.add(M.woodDark, cylGeo(0.075, 0.12, MAST_H, 6, { tile: 3 }), base.clone().multiply(M4(0, MAST_BASE_Y + MAST_H / 2, -MAST_D)));
    B.add(M.iron, cylGeo(0.11, 0.11, 0.14, 6, { tile: 3 }), base.clone().multiply(M4(0, MAST_BASE_Y + MAST_H - 0.5, -MAST_D)));
    // Painted banners hanging from the second storey cornice
    if (i % 8 === 4) {
      const topY = levelTop(1) - 0.55;
      B.add(M.bannerSpqr, bannerGeo(1.45, 3.4), base.clone().multiply(M4(0, topY - 1.7, -0.58)));
      B.add(M.woodDark, boxGeo(1.72, 0.075, 0.075), base.clone().multiply(M4(0, topY + 0.04, -0.55)));
    }
    if (i % 8 === 0 && i % 20 !== 0) {
      const topY = levelTop(2) - 0.55;
      B.add(M.bannerPurple, bannerGeo(1.3, 3.0, 0.12), base.clone().multiply(M4(0, topY - 1.5, -0.58)));
      B.add(M.woodDark, boxGeo(1.56, 0.075, 0.075), base.clone().multiply(M4(0, topY + 0.04, -0.55)));
    }
  }
  // Gate decoration: inscription plaque, gilded eagles, flanking statues
  for (const i of [0, 20, 40, 60]) {
    const phi = i * D, f = ellipseFrame(OUT.a, OUT.b, phi);
    const w = f.w * 0.995, base = f.m;
    if (i === 20) {
      const pl = new THREE.PlaneGeometry(5.1, 1.28);
      const mesh = new THREE.Mesh(pl, M.plaque);
      mesh.applyMatrix4(base.clone().multiply(M4(0, 7.05, -0.09, Math.PI)));
      mesh.castShadow = false; mesh.receiveShadow = true;
      B.add(M.plaque, mesh.geometry, null);
    } else {
      // gilded eagle roundel above the portal
      const y = 7.0;
      B.add(M.bronze, cylGeo(0.92, 0.92, 0.12, 20), base.clone().multiply(M4(0, y, -0.07, 0, Math.PI / 2, 0)));
      const ring = new THREE.TorusGeometry(0.92, 0.075, 8, 22);
      scaleUV(ring, 0.5, 0.5);
      B.add(M.gold, ring, base.clone().multiply(M4(0, y, -0.13)));
      B.add(M.gold, sphereGeo(0.26, 12, 8), base.clone().multiply(M4(0, y, -0.14)));
    }
    for (const sx of [-1, 1]) {
      const lx = sx * (LANE + 1.6), lz = -2.15;
      const m = base.clone().multiply(M4(lx, 0, lz));
      B.add(M.marble, boxGeo(1.6, 0.35, 1.6), m.clone().multiply(M4(0, 0.175, 0)));
      B.add(M.marble, boxGeo(1.32, 1.55, 1.32), m.clone().multiply(M4(0, 1.12, 0)));
      B.add(M.marble, boxGeo(1.56, 0.24, 1.56), m.clone().multiply(M4(0, 2.01, 0)));
      B.add(M.bronze, statueGeo(), m.clone().multiply(M4(0, 2.13, 0, Math.PI * 0.08 * sx, 0, 0, 1.38)));
      const wp = f.p.clone().addScaledVector(f.T, lx).addScaledVector(f.In, lz);
      colliders.push({ type: 'circle', x: wp.x, z: wp.z, r: 1.2 });
    }
  }
}
