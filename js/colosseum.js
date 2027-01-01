import * as THREE from 'three';
import { Builder } from './build.js';
import { addFacadeTrims } from './colosseum-facade.js';
import { buildBays } from './colosseum-bays.js';
import { buildDecor } from './colosseum-decor.js';
import { buildCavea } from './colosseum-cavea.js';
import { buildTunnels, buildHypogeum } from './colosseum-hypo.js';
import { buildGallery, buildPulvinar, buildVelarium } from './colosseum-interior.js';

export function buildColosseum(M, extras) {
  const group = new THREE.Group();
  group.name = 'colosseum';
  const colliders = [];
  const B = new Builder();
  addFacadeTrims(B, M);
  buildBays(B, M);
  buildDecor(B, M, colliders);
  buildCavea(B, M, colliders);
  buildTunnels(B, M, extras);
  const hyp = buildHypogeum(B, M);
  for (const l of hyp.lights) extras.push({ type: 'point', ...l });
  buildGallery(B, M);
  buildPulvinar(B, M, colliders);
  buildVelarium(group, M, B);
  B.build(group, { name: 'colosseum-merged' });
  return { group, colliders };
}
