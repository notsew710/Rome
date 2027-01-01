import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { makeEnvironmentTexture } from './decals.js';
import { buildColosseum } from './colosseum.js';
import { buildCity } from './city.js';
import { buildPeople } from './people.js';
import { createPlayer } from './player.js';
import { RIM } from './layout.js';
import { scaleUV } from './build.js';

const canvas = document.querySelector('#scene');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const FOG = new THREE.Color(0xdcb98f);
scene.fog = new THREE.Fog(FOG, 80, 760);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 2400);
camera.position.set(0, 1.68, 127);

// ---- Sun and sky (late afternoon, sun in the south-west) -------------------
const sunDir = new THREE.Vector3(-0.68, 0.52, 0.48).normalize();
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uSunDir: { value: sunDir }, uTime: { value: 0 } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    varying vec3 vDir; uniform vec3 uSunDir; uniform float uTime;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*noise(p); p = p*2.03 + vec2(17.0, 9.0); a *= 0.5; } return v; }
    void main(){
      vec3 d = normalize(vDir);
      float y = max(d.y, 0.0);
      vec3 zen = vec3(0.11, 0.27, 0.58);
      vec3 mid = vec3(0.44, 0.62, 0.84);
      vec3 hor = vec3(1.00, 0.78, 0.55);
      vec3 col = mix(hor, mid, smoothstep(0.0, 0.32, y));
      col = mix(col, zen, smoothstep(0.12, 0.85, y));
      float s = max(dot(d, uSunDir), 0.0);
      col += vec3(1.0, 0.68, 0.36) * pow(s, 5.0) * 0.38;
      col += vec3(1.0, 0.84, 0.60) * pow(s, 160.0) * 1.1;
      col += vec3(1.0, 0.94, 0.82) * smoothstep(0.99955, 0.9998, s) * 16.0;
      if (d.y > 0.005) {
        vec2 uv = d.xz / (d.y + 0.22) * 1.25 + vec2(uTime * 0.004, 0.0);
        float c = fbm(uv);
        float c2 = fbm(uv * 2.6 + vec2(5.2, 1.3));
        float cl = smoothstep(0.50, 0.80, c * 0.72 + c2 * 0.34) * smoothstep(0.005, 0.16, d.y);
        vec3 clc = mix(vec3(0.93, 0.80, 0.68), vec3(1.0, 0.93, 0.84), smoothstep(0.2, 0.9, c2));
        clc += vec3(1.0, 0.74, 0.46) * pow(s, 3.0) * 0.45;
        col = mix(col, clc, cl * 0.72);
      }
      col = mix(col, vec3(0.95, 0.77, 0.56), smoothstep(0.09, 0.0, abs(d.y)) * 0.5);
      if (d.y < 0.0) col = mix(vec3(0.72, 0.58, 0.43), col, clamp(1.0 + d.y * 14.0, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 40, 20), skyMat);
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);

// environment map for reflections and soft indirect light
const pmrem = new THREE.PMREMGenerator(renderer);
const envSrc = makeEnvironmentTexture(sunDir);
const envRT = pmrem.fromEquirectangular(envSrc);
scene.environment = envRT.texture;
envSrc.dispose(); pmrem.dispose();

scene.add(new THREE.HemisphereLight(0xb9d0ee, 0x7d5e42, 0.62));
const sun = new THREE.DirectionalLight(0xffd0a2, 4.0);
sun.position.copy(sunDir).multiplyScalar(320);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -130; sun.shadow.camera.right = 130;
sun.shadow.camera.top = 130; sun.shadow.camera.bottom = -130;
sun.shadow.camera.near = 120; sun.shadow.camera.far = 560;
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.07;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0xa8c2e8, 0.32);
fill.position.set(90, 70, -140);
scene.add(fill);

// ---- Build the world -------------------------------------------------------
const M = createMaterials(renderer);
const extras = [];
const colosseum = buildColosseum(M, extras);
scene.add(colosseum.group);
const city = buildCity(M);
scene.add(city.group);
const people = buildPeople(scene, M);
const colliders = [...colosseum.colliders, ...city.colliders, ...(people.colliders || [])];

for (const l of extras) {
  const p = new THREE.PointLight(l.color, l.intensity, l.distance, 1.8);
  p.position.set(l.x, l.y, l.z);
  scene.add(p);
}

// base terrain (the city module lays paving and streets on top). It has an
// elliptical opening below the arena so the hypogeum can be seen through the
// viewing section of the sand floor.
{
  const shp = new THREE.Shape();
  shp.moveTo(-1000, -1000); shp.lineTo(1000, -1000); shp.lineTo(1000, 1000); shp.lineTo(-1000, 1000); shp.closePath();
  const hp = new THREE.Path();
  hp.absellipse(0, 0, RIM.a - 1.0, RIM.b - 1.0, 0, Math.PI * 2, true, 0);
  shp.holes.push(hp);
  const g = new THREE.ShapeGeometry(shp, 48);
  scaleUV(g, 1 / 7, 1 / 7);
  g.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(g, M.earth);
  ground.position.y = -0.04; ground.receiveShadow = true;
  scene.add(ground);
}

// ---- Floating dust in the sunlight ----------------------------------------
const DUST = 900;
const dustGeo = new THREE.BufferGeometry();
const dustBase = new Float32Array(DUST * 3), dustPos = new Float32Array(DUST * 3), dustPh = new Float32Array(DUST);
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < DUST; i++) {
  let x, z;
  do { x = (rnd() - 0.5) * 170; z = (rnd() - 0.5) * 140; } while ((x * x) / (82 * 82) + (z * z) / (66 * 66) > 1);
  dustBase[i * 3] = x; dustBase[i * 3 + 1] = 0.4 + rnd() * 34; dustBase[i * 3 + 2] = z; dustPh[i] = rnd() * 100;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d'); const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,214,1)'); g.addColorStop(0.35, 'rgba(255,230,190,0.55)'); g.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  map: dotTex, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false,
  blending: THREE.AdditiveBlending, color: 0xffe3ba, sizeAttenuation: true,
}));
dust.frustumCulled = false;
scene.add(dust);
function updateDust(t) {
  for (let i = 0; i < DUST; i++) {
    const ph = dustPh[i];
    dustPos[i * 3] = dustBase[i * 3] + Math.sin(t * 0.16 + ph) * 1.8;
    dustPos[i * 3 + 1] = 0.4 + ((dustBase[i * 3 + 1] - 0.4 + t * (0.1 + (i % 7) * 0.015)) % 34);
    dustPos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(t * 0.13 + ph * 1.7) * 1.8;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

// ---- Player and loop -------------------------------------------------------
const player = createPlayer({ camera, canvas, colliders, isTouch });
if (player.debug) {
  window.__rome = Object.assign({}, player.debug, {
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, seats: people.seatCount, colliders: colliders.length }),
    renderer, scene, camera, sun, skyMat, M, sunDir,
  });
}

const clock = new THREE.Clock();
// The sun and buildings are static: draw the shadow map once instead of every frame.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
let frames = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta(), t = clock.elapsedTime;
  skyMat.uniforms.uTime.value = t;
  player.update(dt);
  city.update?.(t, dt);
  people.update?.(t, dt);
  updateDust(t);
  renderer.render(scene, camera);
  if (++frames === 2) {
    const l = document.querySelector('#loading');
    if (l) { l.style.opacity = 0; setTimeout(() => l.remove(), 900); }
  }
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
