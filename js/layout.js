// Shared plan of the Flavian Amphitheatre, in metres, Y up.
// Centre at the origin. Major axis on X. The south entrance faces +Z.
export const OUT = { a: 94.5, b: 78.0 };   // outer facade ellipse
export const WALL = { a: 86.5, b: 70.5 };  // outer edge of the walkable cavea
export const RIM = { a: 43.5, b: 27.5 };   // arena rim (podium wall)

export const LANE = 2.7;      // half width of the four axial gate tunnels
export const PLINTH = 0.62;   // top of the base step ring
export const PANEL_H = 8.3;   // clear height of one arcade storey
export const ENTAB = 1.8;     // entablature above each storey
export const ATTIC_H = 16.0;
export const TOP_CORNICE = 1.7;

export const levelBase = k => PLINTH + k * (PANEL_H + ENTAB);
export const levelTop = k => levelBase(k) + PANEL_H + ENTAB;
export const ATTIC_BASE = levelTop(2);
export const ATTIC_TOP = ATTIC_BASE + ATTIC_H;
export const ROOF_TOP = ATTIC_TOP + TOP_CORNICE;

export const DECK = 4.6;      // podium walkway height
export const TOP = 30.62;     // top gallery of the cavea (= CAVEA.zones[2].y1)

// Seating profile. f is the radial fraction between the arena rim (0) and WALL (1).
export const CAVEA = {
  walkEnd: 0.07,
  zones: [
    { f0: 0.07, f1: 0.36, n: 13, rise: 0.58, y0: DECK },
    { f0: 0.40, f1: 0.66, n: 12, rise: 0.74, y0: DECK + 13 * 0.58 },
    { f0: 0.70, f1: 0.94, n: 12, rise: 0.80, y0: DECK + 13 * 0.58 + 12 * 0.74 },
  ],
  top: 0.94,
  woodFrom: 0.70,
};
for (const z of CAVEA.zones) z.y1 = z.y0 + z.n * z.rise;

export function caveaY(f) {
  if (f <= CAVEA.walkEnd) return DECK;
  for (let i = 0; i < CAVEA.zones.length; i++) {
    const z = CAVEA.zones[i];
    if (f <= z.f1) return z.y0 + (f - z.f0) / (z.f1 - z.f0) * (z.y1 - z.y0);
    if (i === 0 && f < CAVEA.zones[1].f0) return CAVEA.zones[0].y1;
    if (i === 1 && f < CAVEA.zones[2].f0) return CAVEA.zones[1].y1;
  }
  return CAVEA.zones[2].y1;
}

// Arena stairs up to the podium walkway (protrude into the arena a little).
export const STAIR_HW = 1.7;   // tangential half width
export const STAIR_PRO = 2.2;  // protrusion into the arena
export const STAIR_RUN = 5.4;  // total run from first step to podium walkway
export const STAIRS = [];
for (const base of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
  for (const off of [-0.26, 0.26]) STAIRS.push({ t: base + off, hw: STAIR_HW });
}

// ----- ellipse helpers ------------------------------------------------------
export function ellipseR(a, b, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return 1 / Math.sqrt((c * c) / (a * a) + (s * s) / (b * b));
}
export function eNorm(x, z, a, b) {
  return Math.sqrt((x * x) / (a * a) + (z * z) / (b * b));
}

// Axial gate lane. Returns the lateral offset inside the lane, or null.
export function gateLane(x, z) {
  if (Math.abs(x) <= LANE && Math.abs(z) > 1) return { axis: z > 0 ? 'S' : 'N', lat: x, along: Math.abs(z) };
  if (Math.abs(z) <= LANE && Math.abs(x) > 1) return { axis: x > 0 ? 'E' : 'W', lat: z, along: Math.abs(x) };
  return null;
}

// Stair window at the arena rim. Returns {d, s} when inside a stair lane.
export function stairAt(x, z) {
  const r = Math.hypot(x, z);
  if (r < 1) return null;
  const t = Math.atan2(z, x);
  for (const st of STAIRS) {
    let da = t - st.t;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) * r <= st.hw) {
      const r0 = ellipseR(RIM.a, RIM.b, t);
      const d = r - r0;
      if (d >= -STAIR_PRO && d <= STAIR_RUN - STAIR_PRO + 0.25) {
        return { d, s: Math.min(1, Math.max(0, (d + STAIR_PRO) / STAIR_RUN)) };
      }
    }
  }
  return null;
}

// Radial fraction f of a point inside the cavea (between RIM and WALL).
export function caveaFraction(x, z) {
  const t = Math.atan2(z, x), r = Math.hypot(x, z);
  const r0 = ellipseR(RIM.a, RIM.b, t), r1 = ellipseR(WALL.a, WALL.b, t);
  return Math.min(1, Math.max(0, (r - r0) / (r1 - r0)));
}

// Ground height at (x, z). feetY is the current foot height (used to tell the
// tunnel under the cavea from the seating above it).
export function groundAt(x, z, feetY = 0) {
  const nO = eNorm(x, z, OUT.a, OUT.b);
  if (nO >= 1) return 0;
  const g = gateLane(x, z);
  const nC = eNorm(x, z, WALL.a, WALL.b);
  if (nC > 1) return 0; // outer ring band: only reachable through a gate lane
  const t = Math.atan2(z, x), r = Math.hypot(x, z);
  const r0 = ellipseR(RIM.a, RIM.b, t), r1 = ellipseR(WALL.a, WALL.b, t);
  const d = r - r0;
  const st = stairAt(x, z);
  if (st) return DECK * st.s;
  if (d < 0) return 0;                          // arena floor
  if (g && feetY < 2.6) return 0;               // tunnel under the seating
  if (d <= 3.2) return DECK;                    // podium walkway
  return caveaY(Math.min(1, d / (r1 - r0)));
}

export const PLAYER_R = 0.38;
export const EYE = 1.68;
