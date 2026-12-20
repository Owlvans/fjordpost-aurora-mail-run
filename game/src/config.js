// Fjordpost — palette, tuning and projection math shared by every module.
export const VIEW = { w: 1280, h: 720 };
export const PALETTE = {
  ink: '#102a33', deepTeal: '#0b3b42', teal: '#0f766e', mint: '#5eead4',
  cream: '#fff3d6', paper: '#fff8e7', coral: '#ff6b4a', amber: '#ffb020',
  peach: '#ffd9a0', skyTop: '#2b6f8e', skyMid: '#7fc8c9', sea: '#146b7a',
  seaLight: '#2a9db0', forest: '#1d5c4d', rock: '#5b6b73', snow: '#f4fbff',
  panel: '#132e38', panelEdge: '#2a4a55', danger: '#ff4d4d', good: '#4ade80',
};
export const TUNING = {
  stallKt: 52, maxKt: 168, cruiseKt: 112, rotateKt: 58,
  gravityPull: 26, climbBleed: 0.55, diveGain: 0.72,
  bankRate: 1.9, pitchRate: 0.85, turnGain: 0.62,
  fuelBurn: 0.16, worldRadius: 15000, ceilingFt: 9800,
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (rad) => ((Math.round(rad * 180 / Math.PI) % 360) + 360) % 360;
export const pad3 = (n) => String(((n % 360) + 360) % 360).padStart(3, '0');
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Deterministic hash noise so terrain, trees and villages never move between runs.
export function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function smoothNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u),
              lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
// Camera projection: world metres (x east, y north, z up) -> screen pixels.
// Returns null behind the camera. `cam` carries pos, heading, pitch and bank.
export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
  const fwd = dx * sinH + dy * cosH;
  const right = dx * cosH - dy * sinH;
  if (fwd < 18) return null;
  const focal = 760;
  const horizon = VIEW.h * 0.46 + cam.pitch * 620;
  let sx = VIEW.w / 2 + (right / fwd) * focal;
  let sy = horizon - (dz / fwd) * focal + cam.pitch * 40;
  // Roll the whole world gently against the bank so turns read in the terrain.
  const roll = -cam.bank * 0.55, cx = VIEW.w / 2, cy = VIEW.h * 0.52;
  const rx = sx - cx, ry = sy - cy;
  sx = cx + rx * Math.cos(roll) - ry * Math.sin(roll);
  sy = cy + rx * Math.sin(roll) + ry * Math.cos(roll);
  return { x: sx, y: sy, depth: fwd, scale: focal / fwd };
}
export function projectSoft(cam, x, y, z) {
  const p = project(cam, x, y, z);
  if (p) return p;
  const dx = x - cam.x, dy = y - cam.y;
  const fwd = dx * Math.sin(cam.heading) + dy * Math.cos(cam.heading);
  const right = dx * Math.cos(cam.heading) - dy * Math.sin(cam.heading);
  return { x: VIEW.w / 2 + Math.sign(right || 1) * VIEW.w * 0.9, y: VIEW.h + 160, depth: Math.max(fwd, 1), scale: 4 };
}
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
