import * as THREE from 'three';

export const clamp01 = v => Math.min(1, Math.max(0, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function wrapi(i, p) { return p ? ((i % p) + p) % p : i; }

// Value noise. px/py are integer periods for seamless tiling (0 = no wrap).
export function vnoise(x, y, seed, px = 0, py = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = wrapi(ix, px), x1 = wrapi(ix + 1, px), y0 = wrapi(iy, py), y1 = wrapi(iy + 1, py);
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return mix(mix(a, b, sx), mix(c, d, sx), sy);
}

export function fbm(x, y, seed, oct = 4, px = 0, py = 0) {
  let v = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise(x * f, y * f, seed + i * 101, px ? px * f : 0, py ? py * f : 0);
    norm += amp; amp *= 0.5; f *= 2;
  }
  return v / norm;
}

export function ridged(x, y, seed, sharp, oct = 4, px = 0, py = 0) {
  const n = fbm(x, y, seed, oct, px, py);
  return Math.pow(1 - Math.abs(n * 2 - 1), sharp);
}

// Builds albedo + normal + roughness maps from a pixel function fn(u, v)
// returning [r, g, b, height, roughness] with values in 0..1.
export function makeSurface(size, fn, heightStrength = 2.2) {
  const albedo = document.createElement('canvas'); albedo.width = albedo.height = size;
  const normalC = document.createElement('canvas'); normalC.width = normalC.height = size;
  const roughC = document.createElement('canvas'); roughC.width = roughC.height = size;
  const actx = albedo.getContext('2d'), nctx = normalC.getContext('2d'), rctx = roughC.getContext('2d');
  const aimg = actx.createImageData(size, size), nimg = nctx.createImageData(size, size), rimg = rctx.createImageData(size, size);
  const ad = aimg.data, nd = nimg.data, rd = rimg.data;
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = fn(x / size, y / size);
      const i = (y * size + x), j = i * 4;
      ad[j] = clamp01(p[0]) * 255 | 0; ad[j + 1] = clamp01(p[1]) * 255 | 0; ad[j + 2] = clamp01(p[2]) * 255 | 0; ad[j + 3] = 255;
      const ro = clamp01(p[4]) * 255 | 0;
      rd[j] = ro; rd[j + 1] = ro; rd[j + 2] = ro; rd[j + 3] = 255;
      H[i] = p[3];
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = H[y * size + ((x - 1 + size) % size)], r = H[y * size + ((x + 1) % size)];
      const u = H[((y - 1 + size) % size) * size + x], d = H[((y + 1) % size) * size + x];
      let nx = -(r - l) * heightStrength, ny = (d - u) * heightStrength, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const j = (y * size + x) * 4;
      nd[j] = (nx * 0.5 + 0.5) * 255 | 0; nd[j + 1] = (ny * 0.5 + 0.5) * 255 | 0; nd[j + 2] = (nz * 0.5 + 0.5) * 255 | 0; nd[j + 3] = 255;
    }
  }
  actx.putImageData(aimg, 0, 0); nctx.putImageData(nimg, 0, 0); rctx.putImageData(rimg, 0, 0);
  const map = new THREE.CanvasTexture(albedo), normalMap = new THREE.CanvasTexture(normalC), roughnessMap = new THREE.CanvasTexture(roughC);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normalMap, roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { map, normalMap, roughnessMap };
}

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function std(maps, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    map: maps.map || null,
    normalMap: maps.normalMap || null,
    roughnessMap: maps.roughnessMap || null,
    roughness: 1, metalness: 0, ...opts,
  });
  if (maps.normalMap) mat.normalScale = new THREE.Vector2(opts.normalScale ?? 1.0, opts.normalScale ?? 1.0);
  if (opts.envMapIntensity !== undefined) mat.envMapIntensity = opts.envMapIntensity;
  return mat;
}
