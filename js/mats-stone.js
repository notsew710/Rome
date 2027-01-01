import * as THREE from 'three';
import { makeSurface, fbm, vnoise, ridged, smooth, mix, clamp01, std } from './texcore.js';

// Travertine: warm creamy limestone with horizontal strata, pores and joints.
export function makeTravertine() {
  return makeSurface(512, (u, v) => {
    const strata = fbm(u * 3, v * 22, 11, 3, 3, 22);
    const broad = fbm(u * 2, v * 3, 23, 4, 2, 3);
    const fine = fbm(u * 24, v * 24, 31, 3, 24, 24);
    const pz = smooth(0.74, 0.9, vnoise(u * 64, v * 96, 41, 64, 96)) * smooth(0.3, 0.75, fbm(u * 5, v * 18, 43, 2, 5, 18));
    const vv = ((v * 5) % 1 + 1) % 1;
    const joint = smooth(0.035, 0.0, Math.min(vv, 1 - vv));
    let r = 0.775 + (strata - 0.5) * 0.24 + (broad - 0.5) * 0.15 + (fine - 0.5) * 0.07;
    let g = 0.70 + (strata - 0.5) * 0.22 + (broad - 0.5) * 0.13 + (fine - 0.5) * 0.06;
    let b = 0.565 + (strata - 0.5) * 0.19 + (broad - 0.5) * 0.11 + (fine - 0.5) * 0.06;
    const lichen = smooth(0.62, 0.85, fbm(u * 4, v * 4, 51, 4, 4, 4)) * 0.10;
    r = r * (1 - lichen) + 0.62 * lichen; g = g * (1 - lichen) + 0.60 * lichen; b = b * (1 - lichen) + 0.50 * lichen;
    const dk = 1 - pz * 0.45 - joint * 0.26;
    r *= dk; g *= dk; b *= dk;
    const h = 0.55 + (strata - 0.5) * 0.25 + (broad - 0.5) * 0.2 + (fine - 0.5) * 0.15 - pz * 0.55 - joint * 0.45;
    const rough = 0.78 + (fine - 0.5) * 0.2 + pz * 0.12 + joint * 0.1;
    return [r, g, b, h, rough];
  }, 2.6);
}

// Travertine paving with larger slab joints (plaza and tunnel floors).
export function makeSlabs() {
  return makeSurface(512, (u, v) => {
    const broad = fbm(u * 2, v * 2, 61, 4, 2, 2);
    const strata = fbm(u * 3, v * 14, 63, 3, 3, 14);
    const fine = fbm(u * 28, v * 28, 65, 3, 28, 28);
    const uu = ((u * 3 + (Math.floor(v * 3) % 2) * 0.5) % 1 + 1) % 1;
    const vv = ((v * 3) % 1 + 1) % 1;
    const joint = Math.max(smooth(0.03, 0.0, Math.min(uu, 1 - uu)), smooth(0.03, 0.0, Math.min(vv, 1 - vv)));
    const cell = Math.floor(u * 3) + Math.floor(v * 3) * 7;
    const tone = 0.92 + (vnoise(cell * 3.7, cell * 1.3, 67) - 0.5) * 0.16;
    const stain = smooth(0.55, 0.85, fbm(u * 5, v * 5, 69, 3, 5, 5)) * 0.12;
    let r = (0.78 + (broad - 0.5) * 0.10 + (strata - 0.5) * 0.10 + (fine - 0.5) * 0.04) * tone - stain * 0.35;
    let g = (0.72 + (broad - 0.5) * 0.09 + (strata - 0.5) * 0.09 + (fine - 0.5) * 0.04) * tone - stain * 0.32;
    let b = (0.61 + (broad - 0.5) * 0.08 + (strata - 0.5) * 0.08 + (fine - 0.5) * 0.04) * tone - stain * 0.28;
    const dk = 1 - joint * 0.55;
    r *= dk; g *= dk; b *= dk;
    const h = 0.55 + (broad - 0.5) * 0.25 - joint * 0.6 + (fine - 0.5) * 0.1;
    return [r, g, b, h, 0.82 + (fine - 0.5) * 0.12 + joint * 0.1];
  }, 2.4);
}

// White Luni marble with soft grey and warm veins.
export function makeMarble() {
  return makeSurface(512, (u, v) => {
    const broad = fbm(u * 2, v * 2, 71, 4, 2, 2);
    const v1 = ridged(u * 3 + broad * 0.35, v * 3, 73, 9, 5, 3, 3);
    const v2 = ridged(u * 5, v * 5 + broad * 0.2, 79, 14, 4, 5, 5);
    const fine = fbm(u * 30, v * 30, 83, 3, 30, 30);
    const base = 0.88 + (broad - 0.5) * 0.07;
    const r = base - v1 * 0.20 - v2 * 0.09 + fine * 0.02;
    const g = base - v1 * 0.20 - v2 * 0.08 + fine * 0.02;
    const b = base - v1 * 0.15 - v2 * 0.11 + fine * 0.02;
    const h = 0.5 + v1 * 0.05 + (fine - 0.5) * 0.05;
    const rough = 0.26 + v1 * 0.20 + broad * 0.12 + (fine - 0.5) * 0.06;
    return [r, g, b, h, rough];
  }, 0.8);
}

// Fluted column shaft. u wraps 0..1 around the shaft, v repeats along the height.
export function makeColumn() {
  return makeSurface(256, (u, v) => {
    const flute = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 14);
    const groove = Math.pow(1 - flute, 2.2);
    const strata = fbm(u * 4, v * 6, 91, 3, 4, 6);
    const fine = fbm(u * 20, v * 20, 93, 3, 20, 20);
    const base = 0.84 + (strata - 0.5) * 0.10 + (fine - 0.5) * 0.05;
    const r = base - groove * 0.20, g = base * 0.925 - groove * 0.19, b = base * 0.78 - groove * 0.15;
    const h = 0.35 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 14), 0.7) + (fine - 0.5) * 0.06;
    return [r, g, b, h, 0.74 + groove * 0.16 + (fine - 0.5) * 0.08];
  }, 3.4);
}

// Arena sand: golden grains, raked ripples, scuffs and small pebbles.
export function makeSand() {
  return makeSurface(512, (u, v) => {
    const patches = fbm(u * 3, v * 3, 101, 4, 3, 3);
    const fine = fbm(u * 90, v * 90, 103, 3, 90, 90);
    const phase = v * 26 + fbm(u * 3, v * 3, 107, 3, 3, 3) * 2.2;
    const rip = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
    const peb = smooth(0.82, 0.92, vnoise(u * 48, v * 48, 109, 48, 48));
    const r = 0.80 + (patches - 0.5) * 0.13 + (fine - 0.5) * 0.07 - rip * 0.045 - peb * 0.25;
    const g = 0.675 + (patches - 0.5) * 0.11 + (fine - 0.5) * 0.06 - rip * 0.04 - peb * 0.22;
    const b = 0.49 + (patches - 0.5) * 0.09 + (fine - 0.5) * 0.05 - rip * 0.03 - peb * 0.17;
    const h = 0.5 + rip * 0.17 + (fine - 0.5) * 0.10 - peb * 0.2;
    return [r, g, b, h, 0.92 + (fine - 0.5) * 0.08];
  }, 1.8);
}

// Roman basalt cobblestones (sampietrini) with dark mortar joints.
export function makeCobble() {
  return makeSurface(512, (u, v) => {
    const N = 7, gx = u * N, gy = v * N;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    let best = 9, bx = 0, by = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx, cy = iy + dy;
      const wx = ((cx % N) + N) % N, wy = ((cy % N) + N) % N;
      const jx = cx + 0.5 + (vnoise(wx * 3.1, wy * 2.7, 115) - 0.5) * 0.44;
      const jy = cy + 0.5 + (vnoise(wx * 2.3, wy * 3.3, 117) - 0.5) * 0.44;
      const ex = Math.abs(gx - jx), ey = Math.abs(gy - jy);
      const d = (Math.hypot(ex, ey) + Math.max(ex, ey)) * 0.5;
      if (d < best) { best = d; bx = wx; by = wy; }
    }
    const stone = smooth(0.47, 0.34, best);
    const tone = 0.43 + vnoise(bx * 4.3, by * 3.9, 119) * 0.17;
    const fine = fbm(u * 40, v * 40, 121, 3, 40, 40);
    const wear = (vnoise(u * 12, v * 12, 123, 12, 12) - 0.5) * 0.07;
    const mortar = 0.55 + fine * 0.12;
    const r = mix(mortar * 0.85, tone + wear + 0.012, stone) + (fine - 0.5) * 0.05;
    const g = mix(mortar * 0.82, tone + wear * 0.9, stone) + (fine - 0.5) * 0.05;
    const b = mix(mortar * 0.78, tone + wear * 0.8, stone) + (fine - 0.5) * 0.05;
    const h = stone * (0.35 + 0.3 * smooth(0.36, 0.16, best)) + (fine - 0.5) * 0.08;
    return [r, g, b, h, mix(0.93 + fine * 0.05, 0.55 + wear * 2 + (fine - 0.5) * 0.2, stone)];
  }, 3.6);
}

// Packed earth and gravel for the wider Roman ground and building plinths.
export function makeEarth() {
  return makeSurface(512, (u, v) => {
    const broad = fbm(u * 3, v * 3, 131, 4, 3, 3);
    const fine = fbm(u * 40, v * 40, 133, 3, 40, 40);
    const peb = smooth(0.8, 0.9, vnoise(u * 70, v * 70, 137, 70, 70));
    const patch = smooth(0.55, 0.8, fbm(u * 4, v * 4, 139, 3, 4, 4));
    const r = mix(0.50, 0.44, patch) + (broad - 0.5) * 0.12 + (fine - 0.5) * 0.06 - peb * 0.1;
    const g = mix(0.40, 0.42, patch) + (broad - 0.5) * 0.10 + (fine - 0.5) * 0.05 - peb * 0.08;
    const b = mix(0.29, 0.26, patch) + (broad - 0.5) * 0.08 + (fine - 0.5) * 0.04 - peb * 0.06;
    const h = 0.5 + (broad - 0.5) * 0.3 + (fine - 0.5) * 0.2 + peb * 0.2;
    return [r, g, b, h, 0.95 + (fine - 0.5) * 0.06];
  }, 2.2);
}

// Dry Mediterranean grass and scrub for the hills.
export function makeGrass() {
  return makeSurface(512, (u, v) => {
    const broad = fbm(u * 3, v * 3, 141, 4, 3, 3);
    const fine = fbm(u * 60, v * 60, 143, 3, 60, 60);
    const dry = smooth(0.45, 0.7, fbm(u * 4, v * 4, 147, 3, 4, 4));
    const r = mix(0.26, 0.52, dry) + (broad - 0.5) * 0.10 + (fine - 0.5) * 0.06;
    const g = mix(0.34, 0.46, dry) + (broad - 0.5) * 0.10 + (fine - 0.5) * 0.06;
    const b = mix(0.15, 0.24, dry) + (broad - 0.5) * 0.07 + (fine - 0.5) * 0.04;
    const h = 0.5 + (broad - 0.5) * 0.3 + (fine - 0.5) * 0.3;
    return [r, g, b, h, 0.95];
  }, 2.0);
}
