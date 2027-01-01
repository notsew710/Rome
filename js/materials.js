import * as THREE from 'three';
import { std } from './texcore.js';
import { makeTravertine, makeSlabs, makeMarble, makeColumn, makeSand, makeCobble, makeEarth, makeGrass } from './mats-stone.js';
import { makePlaster, makeWood, makeRoofTile, makeFabric, makeFoliage, makeBark } from './mats-misc.js';
import { makeBannerTexture, makePlaqueTexture, makePodiumTexture } from './decals.js';

export function createMaterials(renderer) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const M = {};
  const add = (name, maps, opts = {}) => {
    const mat = std(maps, opts);
    if (mat.map) mat.map.anisotropy = aniso;
    if (mat.normalMap) mat.normalMap.anisotropy = aniso;
    if (mat.roughnessMap) mat.roughnessMap.anisotropy = aniso;
    M[name] = mat;
  };

  // Stone
  add('travertine', makeTravertine(), { normalScale: 1.4 });
  add('slabs', makeSlabs(), { normalScale: 1.0 });
  add('marble', makeMarble(), { normalScale: 0.6 });
  add('column', makeColumn(), { normalScale: 1.8 });
  add('sand', makeSand(), { normalScale: 1.1 });
  add('cobble', makeCobble(), { normalScale: 1.4 });
  add('earth', makeEarth(), { normalScale: 1.0 });
  add('grass', makeGrass(), { normalScale: 1.0 });
  add('wood', makeWood(1.0), { normalScale: 1.0 });
  add('woodDark', makeWood(0.62), { normalScale: 1.0 });
  add('roof', makeRoofTile(), { normalScale: 1.3 });

  // Plasters
  add('plasterOchre', makePlaster([0.74, 0.58, 0.36], 211), { normalScale: 0.9 });
  add('plasterRed', makePlaster([0.63, 0.32, 0.23], 223), { normalScale: 0.9 });
  add('plasterCream', makePlaster([0.80, 0.72, 0.58], 227), { normalScale: 0.9 });
  add('plasterYellow', makePlaster([0.76, 0.62, 0.34], 229), { normalScale: 0.9 });
  add('plasterPink', makePlaster([0.66, 0.46, 0.38], 233), { normalScale: 0.9 });
  add('plasterGrey', makePlaster([0.62, 0.58, 0.52], 239), { normalScale: 0.9 });

  // Cloth
  add('clothAwn', makeFabric([0.84, 0.78, 0.63], [0.66, 0.46, 0.25], 5, 511), { side: THREE.DoubleSide, normalScale: 0.8 });
  add('clothOchre', makeFabric([0.74, 0.56, 0.30], null, 0, 517), { side: THREE.DoubleSide, normalScale: 0.8 });
  add('clothCream', makeFabric([0.86, 0.81, 0.69], null, 0, 521), { side: THREE.DoubleSide, normalScale: 0.8 });
  add('clothRed', makeFabric([0.56, 0.16, 0.12], null, 0, 523), { side: THREE.DoubleSide, normalScale: 0.8 });
  add('clothPurple', makeFabric([0.32, 0.11, 0.36], [0.66, 0.49, 0.22], 4, 531), { side: THREE.DoubleSide, normalScale: 0.8 });

  // Foliage
  add('foliage', makeFoliage(601), { normalScale: 1.4 });
  add('foliageDark', makeFoliage(613), { color: 0x9aa38a, normalScale: 1.4 });
  add('bark', makeBark(), { normalScale: 1.3 });

  // Metals and plain materials
  M.bronze = new THREE.MeshStandardMaterial({ color: 0x9a7338, metalness: 0.88, roughness: 0.36, envMapIntensity: 1.1 });
  M.bronzeDark = new THREE.MeshStandardMaterial({ color: 0x5c4a2c, metalness: 0.8, roughness: 0.5 });
  M.gold = new THREE.MeshStandardMaterial({ color: 0xd8ad4c, metalness: 1.0, roughness: 0.26, envMapIntensity: 1.25 });
  M.iron = new THREE.MeshStandardMaterial({ color: 0x2c2a28, metalness: 0.75, roughness: 0.55 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x100d0a, roughness: 1.0, metalness: 0 });
  M.shadowStone = new THREE.MeshStandardMaterial({ color: 0x574b3d, roughness: 0.95 });
  M.leafGreen = new THREE.MeshStandardMaterial({ color: 0x2f4a22, roughness: 0.9 });
  M.leafOlive = new THREE.MeshStandardMaterial({ color: 0x4d5a34, roughness: 0.9 });

  // Textured cloth and plaques
  M.bannerSpqr = new THREE.MeshStandardMaterial({ map: makeBannerTexture('spqr'), roughness: 0.9, side: THREE.DoubleSide });
  M.bannerPurple = new THREE.MeshStandardMaterial({ map: makeBannerTexture('purple'), roughness: 0.9, side: THREE.DoubleSide });
  M.plaque = new THREE.MeshStandardMaterial({ map: makePlaqueTexture(), roughness: 0.55 });
  M.podiumFrieze = new THREE.MeshStandardMaterial({ map: makePodiumTexture(), roughness: 0.7 });

  // Lamp glow (small warm emissive points inside tunnels)
  M.lamp = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffa040, emissiveIntensity: 2.2, roughness: 0.6 });

  return M;
}
