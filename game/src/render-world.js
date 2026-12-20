// Rendering the valley: dawn sky with a fading aurora, faceted snow
// ridges over a teal fjord, villages with lit windows, the strip with
// threshold markings, glowing mail rings and squall rain.
import { VIEW, PALETTE, clamp, lerp, project, projectSoft, shade, hash2 } from './config.js';
import { terrainHeight, RUNWAY, VILLAGES, LIGHTHOUSE, BEACON, DROP_ZONE, RINGS, CLOUDS, scatterTrees, villageHouses } from './world.js';

const SKIES = {
  dawn: ['#1d4e6b', '#4d93a8', '#f7c98b', '#ffe3b3'],
  morning: ['#2b6f8e', '#7fc8c9', '#cfe8d8', '#fff3d6'],
  golden: ['#35507a', '#c97b63', '#ffb36b', '#ffe9bd'],
  storm: ['#22343f', '#3d5a66', '#6d8a8f', '#a8b8b4'],
};
export function drawSky(ctx, cam, skyName, t) {
  const stops = SKIES[skyName] || SKIES.dawn;
  const horizon = VIEW.h * 0.46 + cam.pitch * 620;
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(horizon + 160, 200));
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Sun low over the fjord mouth, with a warm halo.
  const sunX = VIEW.w * 0.72 - Math.sin(cam.heading) * 320, sunY = horizon - 128 + cam.pitch * 200;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 340);
  halo.addColorStop(0, 'rgba(255,236,190,0.95)'); halo.addColorStop(0.18, 'rgba(255,205,130,0.55)');
  halo.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 360, sunY - 360, 720, 720);
  ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  if (skyName === 'dawn' || skyName === 'golden') drawAurora(ctx, t, skyName === 'dawn' ? 0.5 : 0.22);
  // Distant ridge silhouettes in two haze layers.
  for (const [base, amp, col, seed] of [[horizon - 46, 120, 'rgba(43,94,110,0.55)', 3], [horizon - 8, 84, 'rgba(24,70,82,0.75)', 7]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, horizon + 60);
    for (let x = 0; x <= VIEW.w; x += 64) {
      const n = Math.sin(x / 210 + seed + cam.heading * 2.2) * 0.6 + Math.sin(x / 83 + seed * 2) * 0.4;
      ctx.lineTo(x, base - Math.abs(n) * amp);
    }
    ctx.lineTo(VIEW.w, horizon + 60); ctx.closePath(); ctx.fill();
  }
}
function drawAurora(ctx, t, strength) {
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = 66 + band * 34 + Math.sin(x / 260 + t * 0.16 + band * 1.7) * 30 + Math.sin(x / 97 - t * 0.1) * 9;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(94,234,212,${strength * (0.34 - band * 0.09)})`;
    ctx.lineWidth = 26 - band * 6; ctx.lineCap = 'round'; ctx.stroke();
  }
}
function groundColour(h, slope, x, y) {
  if (h < 4) return (Math.floor(x / 900) + Math.floor(y / 900)) % 2 ? '#17697a' : '#1d7689';
  if (h > 1950 || (h > 1600 && slope < 0.45)) return PALETTE.snow;
  if (h > 1050) return slope > 0.85 ? '#4c5a61' : PALETTE.rock;
  if (h > 620) return slope > 0.9 ? '#3d5a55' : '#2a6b57';
  if (h > 190) return '#24755c';
  return (Math.floor(x / 420) + Math.floor(y / 420)) % 2 ? '#3f9e6e' : '#35915f';
}
export function drawTerrain(ctx, cam) {
  const horizon = VIEW.h * 0.46 + cam.pitch * 620;
  const baseGrad = ctx.createLinearGradient(0, horizon, 0, VIEW.h);
  baseGrad.addColorStop(0, '#2a6b57'); baseGrad.addColorStop(1, '#17453c');
  ctx.fillStyle = baseGrad; ctx.fillRect(0, Math.max(0, horizon - 4), VIEW.w, VIEW.h);
  const step = 340, range = 11800, cells = [];
  const cx = Math.round(cam.x / step) * step, cy = Math.round(cam.y / step) * step;
  for (let gx = cx - range; gx < cx + range; gx += step) {
    for (let gy = cy - range; gy < cy + range; gy += step) {
      const mx = gx + step / 2, my = gy + step / 2;
      const d = Math.hypot(mx - cam.x, my - cam.y);
      if (d > range) continue;
      const corners = [[gx, gy], [gx + step, gy], [gx + step, gy + step], [gx, gy + step]]
        .map(([x, y]) => ({ x, y, h: Math.max(terrainHeight(x, y), 0) }));
      const pts = corners.map((c) => project(cam, c.x, c.y, c.h));
      if (pts.some((p) => !p)) continue;
      if (pts.every((p) => p.x < -260 || p.x > VIEW.w + 260 || p.y < -200 || p.y > VIEW.h + 260)) continue;
      const hAvg = corners.reduce((s, c) => s + c.h, 0) / 4;
      const slope = Math.max(...corners.map((c) => c.h)) - Math.min(...corners.map((c) => c.h));
      cells.push({ pts, depth: d, col: groundColour(hAvg, slope / step, mx, my), hAvg });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const cell of cells) {
    const haze = clamp(1 - cell.depth / 16000, 0.35, 1);
    ctx.fillStyle = shade(cell.col.startsWith('#') ? cell.col : '#146b7a', (0.52 + haze * 0.5) * (0.92 + hash2(cell.pts[0].x | 0, cell.pts[0].y | 0) * 0.16));
    ctx.beginPath();
    cell.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath(); ctx.fill();
    if (cell.hAvg > 1500 && cell.depth < 9000) { // sunlit snow facet
      ctx.fillStyle = 'rgba(255,243,214,0.20)'; ctx.fill();
    }
  }
}
function poly(ctx, cam, pts3, fill, stroke) {
  const pts = pts3.map(([x, y, z]) => projectSoft(cam, x, y, z));
  ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  return pts;
}
export function drawRunway(ctx, cam, t) {
  const { x, y, length: L, width: W, elev } = RUNWAY;
  poly(ctx, cam, [[x - W / 2 - 60, y - L / 2 - 90, elev], [x + W / 2 + 60, y - L / 2 - 90, elev],
    [x + W / 2 + 60, y + L / 2 + 90, elev], [x - W / 2 - 60, y + L / 2 + 90, elev]], '#2e7d5b');
  poly(ctx, cam, [[x - W / 2, y - L / 2, elev + 2], [x + W / 2, y - L / 2, elev + 2],
    [x + W / 2, y + L / 2, elev + 2], [x - W / 2, y + L / 2, elev + 2]], '#3c4a52');
  for (let i = 0; i < 11; i++) { // centreline dashes
    const yy = y - L / 2 + 130 + i * 165;
    poly(ctx, cam, [[x - 5, yy, elev + 4], [x + 5, yy, elev + 4], [x + 5, yy + 78, elev + 4], [x - 5, yy + 78, elev + 4]], PALETTE.cream);
  }
  for (const end of [-1, 1]) for (let i = -2; i <= 2; i++) { // threshold piano keys
    const yy = y + end * (L / 2 - 70);
    poly(ctx, cam, [[x + i * 19 - 6, yy - 46, elev + 4], [x + i * 19 + 6, yy - 46, elev + 4],
      [x + i * 19 + 6, yy + 46, elev + 4], [x + i * 19 - 6, yy + 46, elev + 4]], '#ffffff');
  }
  for (let i = 0; i <= 12; i++) { // edge lights, amber at dawn
    const yy = y - L / 2 + i * (L / 12);
    for (const side of [-1, 1]) {
      const p = project(cam, x + side * (W / 2 + 26), yy, elev + 10);
      if (!p) continue;
      const r = clamp(p.scale * 7, 1.4, 6);
      ctx.fillStyle = 'rgba(255,176,32,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, 7); ctx.fill();
      ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    }
  }
  // Windsock and the little terminal hut with a lit window.
  const sock = project(cam, x + 190, y - 500, elev + 120);
  if (sock) {
    const pole = project(cam, x + 190, y - 500, elev);
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = Math.max(1.5, sock.scale * 4);
    ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(sock.x, sock.y); ctx.stroke();
    ctx.fillStyle = PALETTE.coral; ctx.beginPath();
    ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x + sock.scale * 95, sock.y + Math.sin(t * 3) * 4);
    ctx.lineTo(sock.x, sock.y + sock.scale * 26); ctx.closePath(); ctx.fill();
  }
  drawHouse(ctx, cam, { x: x - 400, y: y - 420, h: elev, w: 96, rot: 0.1, lit: true }, PALETTE.coral, true);
}
export function drawHouse(ctx, cam, house, roofCol, big = false) {
  const { x, y, h, w } = house, d = w * 0.78, ht = w * (big ? 0.62 : 0.55);
  const c = Math.cos(house.rot), s = Math.sin(house.rot);
  const corner = (lx, ly, z) => [x + lx * c - ly * s, y + lx * s + ly * c, h + z];
  poly(ctx, cam, [corner(-w / 2, -d / 2, 0), corner(w / 2, -d / 2, 0), corner(w / 2, -d / 2, ht), corner(-w / 2, -d / 2, ht)], '#f2e3c2');
  poly(ctx, cam, [corner(w / 2, -d / 2, 0), corner(w / 2, d / 2, 0), corner(w / 2, d / 2, ht), corner(w / 2, -d / 2, ht)], '#dcc49c');
  poly(ctx, cam, [corner(-w / 2 - 8, -d / 2 - 8, ht), corner(w / 2 + 8, -d / 2 - 8, ht), corner(0, 0, ht + w * 0.42)], roofCol);
  poly(ctx, cam, [corner(w / 2 + 8, -d / 2 - 8, ht), corner(w / 2 + 8, d / 2 + 8, ht), corner(0, 0, ht + w * 0.42)], shade(roofCol, 0.78));
  if (house.lit) {
    const win = project(cam, ...corner(0, -d / 2 - 2, ht * 0.55));
    if (win && win.depth < 6500) {
      const r = clamp(win.scale * 13, 1.2, 7);
      ctx.fillStyle = 'rgba(255,196,64,0.4)'; ctx.beginPath(); ctx.arc(win.x, win.y, r * 2.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(win.x - r / 2, win.y - r / 2, r, r);
    }
  }
}
export function drawVillages(ctx, cam) {
  for (const v of VILLAGES) {
    if (Math.hypot(v.x - cam.x, v.y - cam.y) > 11500) continue;
    for (const house of villageHouses(v)) drawHouse(ctx, cam, house, v.hue);
    const label = project(cam, v.x, v.y, terrainHeight(v.x, v.y) + 330);
    if (label && label.depth < 9000) {
      ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(16,42,51,0.55)';
      const w = ctx.measureText(v.name).width + 22;
      ctx.beginPath(); ctx.roundRect(label.x - w / 2, label.y - 15, w, 26, 13); ctx.fill();
      ctx.fillStyle = PALETTE.cream; ctx.fillText(v.name, label.x, label.y + 4);
    }
  }
}
export function drawTrees(ctx, cam) {
  const trees = scatterTrees(cam.x, cam.y, 6800)
    .map((tr) => ({ ...tr, d: Math.hypot(tr.x - cam.x, tr.y - cam.y) }))
    .sort((a, b) => b.d - a.d).slice(0, 260);
  for (const tr of trees) {
    const base = project(cam, tr.x, tr.y, tr.h), top = project(cam, tr.x, tr.y, tr.h + 95 * tr.s);
    if (!base || !top) continue;
    const w = clamp(base.scale * 34 * tr.s, 1, 26);
    ctx.fillStyle = tr.d > 4200 ? '#1d5c4d' : '#14532d';
    ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(top.x, top.y); ctx.lineTo(base.x + w, base.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.beginPath(); ctx.moveTo(top.x - w * 0.22, top.y + (base.y - top.y) * 0.2);
    ctx.lineTo(top.x, top.y); ctx.lineTo(top.x + w * 0.22, top.y + (base.y - top.y) * 0.2); ctx.closePath(); ctx.fill();
  }
}
export function drawLighthouse(ctx, cam, t) {
  const { x, y } = LIGHTHOUSE, h = terrainHeight(x, y);
  for (let i = 0; i < 5; i++) {
    const z0 = h + i * 62, z1 = z0 + 62, r0 = 52 - i * 6, r1 = 52 - (i + 1) * 6;
    poly(ctx, cam, [[x - r0, y, z0], [x + r0, y, z0], [x + r1, y, z1], [x - r1, y, z1]], i % 2 ? PALETTE.coral : PALETTE.cream);
  }
  const lamp = project(cam, x, y, h + 345);
  if (lamp) {
    const sweep = Math.sin(t * 0.7) * 0.9;
    const grad = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, 150);
    grad.addColorStop(0, 'rgba(255,240,190,0.95)'); grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 150, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,180,0.30)'; ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y);
    ctx.lineTo(lamp.x + Math.cos(sweep) * 520, lamp.y + Math.sin(sweep) * 120 - 46);
    ctx.lineTo(lamp.x + Math.cos(sweep) * 520, lamp.y + Math.sin(sweep) * 120 + 46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(lamp.x, lamp.y, clamp(lamp.scale * 22, 3, 11), 0, 7); ctx.fill();
  }
}
export function drawRings(ctx, cam, activeIdx, t, showAll = true) {
  RINGS.forEach((ring, i) => {
    if (!showAll && i !== activeIdx) return;
    const p = project(cam, ring.x, ring.y, ring.z);
    if (!p || p.depth > 14000) return;
    const r = ring.r * p.scale, active = i === activeIdx;
    const pulse = active ? 1 + Math.sin(t * 4) * 0.045 : 1;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(pulse, pulse);
    ctx.strokeStyle = active ? 'rgba(255,176,32,0.35)' : 'rgba(94,234,212,0.22)';
    ctx.lineWidth = Math.max(3, r * 0.16); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = active ? PALETTE.amber : 'rgba(94,234,212,0.8)';
    ctx.lineWidth = Math.max(2, r * 0.075); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + t * (active ? 0.7 : 0.15);
      ctx.fillStyle = active ? PALETTE.cream : PALETTE.mint;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(1.6, r * 0.045), 0, 7); ctx.fill();
    }
    if (active && r > 26) {
      ctx.font = `800 ${clamp(r * 0.34, 15, 34)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.cream; ctx.fillText(String(i + 1), 0, r * 0.12);
    }
    ctx.restore();
  });
}
export function drawDropZone(ctx, cam, t) {
  const { x, y, radius } = DROP_ZONE, h = terrainHeight(x, y) + 6;
  for (const [r, col] of [[radius, 'rgba(255,176,32,0.20)'], [radius * 0.62, 'rgba(255,176,32,0.28)'], [radius * 0.3, 'rgba(255,107,74,0.4)']]) {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, h]);
    }
    poly(ctx, cam, pts, col, PALETTE.amber);
  }
  const p = project(cam, x, y, h + 260 + Math.sin(t * 2.4) * 26);
  if (p) {
    ctx.fillStyle = PALETTE.amber; ctx.beginPath();
    ctx.moveTo(p.x, p.y + 20); ctx.lineTo(p.x - 15, p.y - 8); ctx.lineTo(p.x + 15, p.y - 8); ctx.closePath(); ctx.fill();
  }
}
export function drawBeacon(ctx, cam, t) {
  const { x, y } = BEACON, h = terrainHeight(x, y);
  const base = project(cam, x, y, h + 30), top = project(cam, x, y, h + 980);
  if (!base || !top) return;
  const flicker = 0.75 + Math.sin(t * 11) * 0.14 + Math.sin(t * 23) * 0.08;
  const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
  grad.addColorStop(0, 'rgba(255,107,74,0)'); grad.addColorStop(1, `rgba(255,140,60,${0.78 * flicker})`);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(top.x - 12, top.y); ctx.lineTo(top.x + 12, top.y);
  ctx.lineTo(base.x + clamp(base.scale * 90, 8, 60), base.y); ctx.lineTo(base.x - clamp(base.scale * 90, 8, 60), base.y);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) { // smoke and embers from the wreck
    const ph = (t * 0.24 + hash2(i, 5)) % 1;
    const p = project(cam, x + Math.sin(i * 7 + t) * 60 * ph - ph * 260, y + ph * 130, h + 60 + ph * 620);
    if (!p) continue;
    ctx.fillStyle = i % 3 ? `rgba(70,80,86,${0.22 * (1 - ph)})` : `rgba(255,150,60,${0.85 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * (18 + ph * 56), 2, 30), 0, 7); ctx.fill();
  }
}
export function drawClouds(ctx, cam, t, storm) {
  const clouds = CLOUDS.map((c) => ({ ...c, x: c.x + ((t * c.drift) % 4000) }))
    .map((c) => ({ ...c, d: Math.hypot(c.x - cam.x, c.y - cam.y) }))
    .sort((a, b) => b.d - a.d);
  for (const c of clouds) {
    const p = project(cam, c.x, c.y, c.z);
    if (!p || p.depth > 15000) continue;
    const w = c.s * p.scale * 0.72, hgt = w * 0.30;
    if (w < 14) continue;
    ctx.fillStyle = storm ? 'rgba(58,76,86,0.66)' : 'rgba(255,248,231,0.62)';
    for (const [ox, oy, s] of [[-0.42, 0.1, 0.55], [0, -0.12, 0.78], [0.44, 0.08, 0.58], [0.1, 0.22, 0.66]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * hgt, w * s * 0.62, hgt * s, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = storm ? 'rgba(255,176,32,0.10)' : 'rgba(255,183,107,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + hgt * 0.34, w * 0.62, hgt * 0.34, 0, 0, 7); ctx.fill();
  }
}
export function drawRain(ctx, t, amount) {
  if (!amount) return;
  ctx.strokeStyle = 'rgba(190,225,235,0.5)'; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let i = 0; i < 170 * amount; i++) {
    const x = (hash2(i, Math.floor(t * 9)) * VIEW.w + t * 260) % VIEW.w;
    const y = (hash2(Math.floor(t * 9), i) * VIEW.h + t * 980) % VIEW.h;
    ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 30);
  }
  ctx.stroke();
  if (Math.sin(t * 0.43) > 0.985) { ctx.fillStyle = 'rgba(235,245,255,0.28)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
}
export function drawCrate(ctx, cam, crate) {
  if (!crate || crate.landed) return;
  const p = project(cam, crate.x, crate.y, crate.z);
  if (!p) return;
  const s = clamp(p.scale * 52, 5, 44);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(crate.spin);
  ctx.fillStyle = '#b7793c'; ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = '#7c4c21'; ctx.lineWidth = 3; ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.beginPath(); ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(s / 2, s / 2);
  ctx.moveTo(s / 2, -s / 2); ctx.lineTo(-s / 2, s / 2); ctx.stroke();
  ctx.fillStyle = PALETTE.coral; ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, 7); ctx.fill();
  ctx.restore();
  const chute = project(cam, crate.x, crate.y, crate.z + 130);
  if (chute) {
    ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - s / 2); ctx.lineTo(chute.x, chute.y); ctx.stroke();
    ctx.fillStyle = PALETTE.coral; ctx.beginPath();
    ctx.ellipse(chute.x, chute.y, clamp(chute.scale * 120, 12, 72), clamp(chute.scale * 44, 5, 26), 0, Math.PI, 0); ctx.fill();
  }
}
export { lerp };
