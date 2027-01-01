import { makeSurface, fbm, vnoise, ridged, smooth, mix, clamp01 } from './texcore.js';

// Lime plaster with mottling, damp stains and fine cracks (Roman facades).
export function makePlaster(col, seed = 201) {
  return makeSurface(256, (u, v) => {
    const broad = fbm(u * 3, v * 3, seed, 4, 3, 3);
    const fine = fbm(u * 30, v * 30, seed + 3, 3, 30, 30);
    const damp = smooth(0.55, 0.9, fbm(u * 3, v * 2, seed + 7, 4, 3, 2)) * 0.28;
    const crack = ridged(u * 4, v * 4, seed + 11, 34, 4, 4, 4) * 0.5;
    const chip = smooth(0.78, 0.92, fbm(u * 6, v * 6, seed + 13, 3, 6, 6));
    const tone = 0.86 + broad * 0.24 + (fine - 0.5) * 0.07 - damp * 0.42 - crack * 0.28;
    let r = col[0] * tone, g = col[1] * tone, b = col[2] * tone;
    r = mix(r, 0.62, chip * 0.5); g = mix(g, 0.53, chip * 0.5); b = mix(b, 0.42, chip * 0.5);
    const h = 0.55 + (broad - 0.5) * 0.3 + (fine - 0.5) * 0.2 - crack * 0.35 + chip * 0.2;
    return [r, g, b, h, 0.86 + (fine - 0.5) * 0.1 + damp * 0.08];
  }, 2.2);
}

// Seasoned timber: planks with grain and knots. Color can be tinted per use.
export function makeWood(dark = 1) {
  return makeSurface(256, (u, v) => {
    const planks = 5;
    const gx = u * planks;
    const px = Math.floor(gx), fx = gx - px;
    const joint = smooth(0.045, 0.0, Math.min(fx, 1 - fx));
    const grain = 0.5 + 0.5 * Math.sin((u * 46 + fbm(u * 2, v * 2, 301 + px, 3, 2, 2) * 5) * Math.PI * 2);
    const broad = fbm(u * 2, v * 4, 303, 3, 2, 4);
    const plankTone = 0.86 + (vnoise(px * 3.7, 1.3, 307) - 0.5) * 0.26;
    const fine = vnoise(u * 90, v * 24, 311, 90, 24);
    const r = (0.44 + grain * 0.07 + (broad - 0.5) * 0.10) * plankTone * dark + (fine - 0.5) * 0.04;
    const g = (0.31 + grain * 0.05 + (broad - 0.5) * 0.08) * plankTone * dark + (fine - 0.5) * 0.03;
    const b = (0.19 + grain * 0.035 + (broad - 0.5) * 0.05) * plankTone * dark + (fine - 0.5) * 0.02;
    const dk = 1 - joint * 0.6;
    const h = 0.5 + grain * 0.12 * (1 - joint) - joint * 0.5 + (fine - 0.5) * 0.08;
    return [r * dk, g * dk, b * dk, h, 0.72 + (fine - 0.5) * 0.12 + joint * 0.15];
  }, 2.0);
}

// Terracotta roof tiles: vertical ribs with overlapping courses.
export function makeRoofTile() {
  return makeSurface(256, (u, v) => {
    const rib = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 9);
    const row = ((v * 6) % 1 + 1) % 1;
    const lip = smooth(0.10, 0.0, row);
    const course = Math.floor(v * 6);
    const tone = 0.9 + (vnoise(course * 2.3, 0.7, 401) - 0.5) * 0.18;
    const broad = fbm(u * 3, v * 3, 403, 4, 3, 3);
    const fine = fbm(u * 30, v * 30, 407, 3, 30, 30);
    let r = (0.62 + rib * 0.05 + (broad - 0.5) * 0.15 + (fine - 0.5) * 0.05) * tone;
    let g = (0.33 + rib * 0.03 + (broad - 0.5) * 0.10 + (fine - 0.5) * 0.04) * tone;
    let b = (0.21 + rib * 0.02 + (broad - 0.5) * 0.07 + (fine - 0.5) * 0.03) * tone;
    const dk = 1 - lip * 0.45;
    const h = 0.35 + rib * 0.30 + (1 - row) * 0.22 + (fine - 0.5) * 0.06;
    return [r * dk, g * dk, b * dk, h, 0.82 + (fine - 0.5) * 0.12];
  }, 2.6);
}

// Woven linen or woollen cloth with optional stripes (velarium, awnings, tunics).
export function makeFabric(baseCol, stripeCol = null, stripeCount = 0, seed = 501) {
  return makeSurface(256, (u, v) => {
    const weave = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 70) * Math.sin(v * Math.PI * 2 * 70);
    const wrinkle = fbm(u * 3, v * 5, seed, 4, 3, 5);
    const fine = fbm(u * 26, v * 26, seed + 3, 3, 26, 26);
    const stain = smooth(0.58, 0.85, fbm(u * 4, v * 4, seed + 7, 3, 4, 4)) * 0.22;
    let r, g, b;
    if (stripeCol && stripeCount) {
      const sw = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * stripeCount);
      const st = smooth(0.15, 0.35, sw);
      r = mix(baseCol[0], stripeCol[0], st); g = mix(baseCol[1], stripeCol[1], st); b = mix(baseCol[2], stripeCol[2], st);
    } else { [r, g, b] = baseCol; }
    const tone = 0.92 + (wrinkle - 0.5) * 0.28 + (fine - 0.5) * 0.08 - stain * 0.35 + (weave - 0.5) * 0.07;
    r *= tone; g *= tone; b *= tone;
    const h = 0.5 + (wrinkle - 0.5) * 0.5 + (weave - 0.5) * 0.12;
    return [r, g, b, h, 0.93 + (fine - 0.5) * 0.05];
  }, 1.8);
}

// Foliage for pines, cypresses and shrubs.
export function makeFoliage(seed = 601) {
  return makeSurface(256, (u, v) => {
    const clump = fbm(u * 8, v * 8, seed, 4, 8, 8);
    const leaves = vnoise(u * 64, v * 64, seed + 3, 64, 64);
    const fine = fbm(u * 30, v * 30, seed + 5, 3, 30, 30);
    const dk = smooth(0.25, 0.75, clump);
    const r = 0.12 + dk * 0.16 + leaves * 0.05 + (fine - 0.5) * 0.04;
    const g = 0.19 + dk * 0.19 + leaves * 0.08 + (fine - 0.5) * 0.05;
    const b = 0.08 + dk * 0.07 + leaves * 0.03;
    const h = clump * 0.6 + leaves * 0.4;
    return [r, g, b, h, 0.9];
  }, 2.8);
}

export function makeBark() {
  return makeSurface(128, (u, v) => {
    const ridges = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 9 + fbm(u * 3, v * 2, 701, 3, 3, 2) * 6);
    const fine = fbm(u * 24, v * 24, 703, 3, 24, 24);
    const t = 0.72 + ridges * 0.2 + (fine - 0.5) * 0.15;
    return [0.33 * t, 0.25 * t, 0.17 * t, ridges * 0.7 + fine * 0.3, 0.92];
  }, 2.4);
}
