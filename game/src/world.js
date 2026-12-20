// The Fjordpost valley: one fjord, snow ridges, villages, a lighthouse,
// a grass-strip runway and the mail rings. Height is a pure function so
// rendering, collision and the minimap all agree about the same ground.
import { clamp, lerp, smoothNoise, hash2 } from './config.js';

export const RUNWAY = { x: 0, y: 0, heading: 0, length: 1900, width: 96, elev: 42, name: 'Fjordpost Field · RWY 36' };
export const PEAKS = [
  [-5200, 5200, 2600, 3400], [-3800, 9800, 3100, 3800], [6200, 7600, 2800, 3600],
  [7800, 1200, 2400, 3300], [-7200, -800, 2500, 3600], [5400, -5200, 2200, 3400],
  [-4600, -5600, 2300, 3500], [900, 12800, 3300, 4200], [-9800, 7000, 2900, 4000],
  [10200, 9800, 3000, 4200],
];
export const VILLAGES = [
  { name: 'Brinehaven', x: 2550, y: 3600, houses: 26, hue: '#ff6b4a' },
  { name: 'Larkspur', x: -2750, y: 6900, houses: 20, hue: '#ffb020' },
  { name: 'Ternwick', x: 3150, y: -3400, houses: 22, hue: '#5eead4' },
];
export const LIGHTHOUSE = { name: 'Gullspire Light', x: 3350, y: 7600 };
export const BEACON = { name: 'Wreck beacon · Skerry Rock', x: 4200, y: 10200 };
export const DROP_ZONE = { name: 'Brinehaven green', x: 2550, y: 3600, radius: 340 };
export const RINGS = [
  { x: 0, y: 3200, z: 620, r: 210 }, { x: 1900, y: 5200, z: 780, r: 200 },
  { x: 3300, y: 7600, z: 900, r: 195 }, { x: 1500, y: 10200, z: 1080, r: 190 },
  { x: -1900, y: 9600, z: 960, r: 195 }, { x: -2600, y: 6200, z: 760, r: 205 },
  { x: -1200, y: 3000, z: 600, r: 215 },
];
export const fjordCenterX = (y) => 2900 + Math.sin(y / 5200) * 900;

export function terrainHeight(x, y) {
  // Fjord channel carved east of the field, opening to the sea in the south.
  const fj = Math.abs(x - fjordCenterX(y));
  let h = 260 + smoothNoise(x / 2600, y / 2600) * 900 + smoothNoise(x / 900, y / 900) * 260;
  for (const [px, py, ph, pr] of PEAKS) {
    const d = Math.hypot(x - px, y - py);
    if (d < pr) h += ph * Math.pow(1 - d / pr, 1.65);
  }
  const channel = clamp((fj - 750) / 1500, 0, 1);
  h = lerp(-90, h, Math.pow(channel, 0.8));
  if (y < -6500) h = lerp(h, -90, clamp((-6500 - y) / 2600, 0, 1)); // southern sea
  // Home valley: gentle meadow around the strip so takeoffs feel fair.
  const home = Math.hypot(x - RUNWAY.x, y - RUNWAY.y);
  h = lerp(38 + smoothNoise(x / 700, y / 700) * 36, h, clamp((home - 1500) / 2400, 0, 1));
  // Runway plateau, dead flat.
  const rx = Math.abs(x - RUNWAY.x), ry = Math.abs(y - RUNWAY.y);
  const flat = clamp(Math.max((rx - 260) / 520, (ry - 1250) / 700), 0, 1);
  h = lerp(RUNWAY.elev, h, flat);
  // Village greens sit on soft shelves.
  for (const v of VILLAGES) {
    const d = Math.hypot(x - v.x, y - v.y);
    if (d < 950) h = lerp(120, h, clamp((d - 420) / 530, 0, 1));
  }
  const bd = Math.hypot(x - BEACON.x, y - BEACON.y);
  if (bd < 700) h = lerp(95, h, clamp((bd - 240) / 460, 0, 1));
  return h;
}
export const isWater = (x, y) => terrainHeight(x, y) < 4;
export function surfaceAt(x, y) {
  if (Math.abs(x - RUNWAY.x) < RUNWAY.width / 2 && Math.abs(y - RUNWAY.y) < RUNWAY.length / 2) return 'runway';
  const h = terrainHeight(x, y);
  if (h < 4) return 'water';
  if (h > 1500) return 'rock';
  return 'meadow';
}
// Deterministic scatter: pines on the lower slopes, houses in the villages.
export function scatterTrees(cx, cy, radius) {
  const out = [], step = 520;
  const x0 = Math.floor((cx - radius) / step), x1 = Math.ceil((cx + radius) / step);
  const y0 = Math.floor((cy - radius) / step), y1 = Math.ceil((cy + radius) / step);
  for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
    const jx = (hash2(gx, gy) - 0.5) * step * 0.8, jy = (hash2(gy, gx * 3) - 0.5) * step * 0.8;
    const x = gx * step + jx, y = gy * step + jy, h = terrainHeight(x, y);
    if (h > 70 && h < 1250 && Math.hypot(x, y) > 1400) out.push({ x, y, h, s: 0.8 + hash2(gx * 7, gy) * 0.7 });
  }
  return out;
}
export function villageHouses(v) {
  const out = [];
  for (let i = 0; i < v.houses; i++) {
    const a = hash2(i, v.x) * Math.PI * 2, d = 90 + hash2(v.y, i) * 430;
    const x = v.x + Math.cos(a) * d, y = v.y + Math.sin(a) * d * 0.72;
    out.push({ x, y, h: terrainHeight(x, y), w: 24 + hash2(i * 3, v.y) * 16, rot: hash2(i, 9) * 0.9 - 0.45, lit: hash2(i, 4) > 0.35 });
  }
  return out;
}
export const CLOUDS = Array.from({ length: 46 }, (_, i) => ({
  x: (hash2(i, 11) - 0.5) * 26000, y: (hash2(i, 23) - 0.5) * 26000,
  z: 2100 + hash2(i, 37) * 1500, s: 700 + hash2(i, 41) * 1300, drift: 4 + hash2(i, 53) * 7,
}));
