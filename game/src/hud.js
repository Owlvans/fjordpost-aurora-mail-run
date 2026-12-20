// HUD tapes, objective marker, minimap, title manifest and debrief.
// Altitude, speed and heading stay large enough to read at a glance,
// even shrunk into a contact sheet.
import { VIEW, PALETTE, clamp, headingDeg, pad3, fmtTime, roundRect, project, wrapAngle } from './config.js';
import { RUNWAY, VILLAGES, RINGS, LIGHTHOUSE, BEACON, fjordCenterX } from './world.js';
import { CONTROLS } from './input.js';

function tape(ctx, x, y, title, value, unit, frac, warn) {
  ctx.fillStyle = 'rgba(11,38,48,0.72)'; roundRect(ctx, x, y, 168, 104, 16); ctx.fill();
  ctx.strokeStyle = warn ? PALETTE.danger : 'rgba(255,176,32,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,160,0.95)'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(title, x + 16, y + 28);
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 37px system-ui, sans-serif';
  ctx.fillText(String(value), x + 14, y + 74);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,243,214,0.8)';
  ctx.fillText(unit, x + 122, y + 74);
  ctx.fillStyle = 'rgba(255,243,214,0.18)'; roundRect(ctx, x + 16, y + 86, 136, 8, 4); ctx.fill();
  ctx.fillStyle = warn ? PALETTE.danger : PALETTE.amber;
  roundRect(ctx, x + 16, y + 86, 136 * clamp(frac, 0, 1), 8, 4); ctx.fill();
}
export function drawHud(ctx, state, t) {
  const { plane, mission, objective, score, elapsed } = state;
  const altFt = Math.max(0, Math.round(plane.z * 3.281 / 10) * 10);
  tape(ctx, 24, 92, 'SPEED', Math.round(plane.speedKt), 'KT', plane.speedKt / 170, plane.stalled);
  tape(ctx, VIEW.w - 192, 92, 'ALTITUDE', altFt.toLocaleString('en-US'), 'FT', altFt / 9000, false);
  // Heading compass strip across the top.
  const hdg = headingDeg(plane.heading);
  ctx.fillStyle = 'rgba(11,38,48,0.72)'; roundRect(ctx, VIEW.w / 2 - 230, 18, 460, 62, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const x = VIEW.w / 2 + d * 3.4;
    ctx.fillStyle = d === 0 ? PALETTE.amber : 'rgba(255,243,214,0.75)';
    ctx.font = d % 45 === 0 ? '800 19px system-ui, sans-serif' : '700 14px system-ui, sans-serif';
    const label = deg % 90 === 0 ? ['N', 'E', 'S', 'W'][deg / 90] : pad3(deg);
    ctx.fillText(label, x, 46);
    ctx.fillRect(x - 1, 54, 2, d % 45 === 0 ? 14 : 8);
  }
  ctx.fillStyle = PALETTE.coral; ctx.beginPath();
  ctx.moveTo(VIEW.w / 2, 84); ctx.lineTo(VIEW.w / 2 - 10, 70); ctx.lineTo(VIEW.w / 2 + 10, 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(11,38,48,0.78)'; roundRect(ctx, VIEW.w / 2 - 76, 84, 152, 34, 12); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`HDG ${pad3(hdg)}°`, VIEW.w / 2, 108);
  // Mission card, top-left under the speed tape.
  ctx.fillStyle = 'rgba(11,38,48,0.72)'; roundRect(ctx, 24, 212, 352, 118, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(94,234,212,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.mint; ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(mission.name.toUpperCase(), 42, 242);
  ctx.fillStyle = PALETTE.cream; ctx.font = '700 19px system-ui, sans-serif';
  wrapText(ctx, objective ? objective.label : 'Sortie complete', 42, 270, 320, 24, 2);
  ctx.fillStyle = 'rgba(255,217,160,0.95)'; ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(`SCORE ${score.toLocaleString('en-US')}   TIME ${fmtTime(elapsed)}`, 42, 318);
  // Fuel, damage, throttle bars bottom-left (cockpit panel shows these instead).
  if (state.camera !== 'cockpit') {
  bar(ctx, 24, VIEW.h - 118, 'FUEL', plane.fuel / 100, plane.fuel < 22 ? PALETTE.danger : PALETTE.mint);
  bar(ctx, 24, VIEW.h - 82, 'HULL', 1 - plane.damage / 100, plane.damage > 55 ? PALETTE.danger : PALETTE.good);
  bar(ctx, 24, VIEW.h - 46, 'THROTTLE', plane.throttle, PALETTE.amber);
  // Status chips bottom-right.
  const chips = [
    plane.gearDown ? 'GEAR DOWN' : 'GEAR UP',
    `FLAPS ${plane.flaps}`,
    `VS ${plane.vsFpm >= 0 ? '+' : ''}${Math.round(plane.vsFpm)} FPM`,
    mission.weather.label.split('·')[0].trim().toUpperCase(),
  ];
  ctx.font = '800 16px system-ui, sans-serif';
  chips.forEach((chip, i) => {
    const w = ctx.measureText(chip).width + 30, x = VIEW.w - 24 - w, y = VIEW.h - 46 - i * 38;
    ctx.fillStyle = 'rgba(11,38,48,0.72)'; roundRect(ctx, x, y - 24, w, 32, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PALETTE.cream; ctx.textAlign = 'center'; ctx.fillText(chip, x + w / 2, y - 2);
  });
  }
  drawMinimap(ctx, state);
  if (objective) drawObjectiveMarker(ctx, state, t);
  if (plane.stalled && Math.sin(t * 8) > -0.3) banner(ctx, 'STALL — NOSE DOWN · POWER ON', PALETTE.danger);
  else if (state.banner && t < state.bannerUntil) banner(ctx, state.banner, PALETTE.amber);
  if (state.toast && t < state.toastUntil) {
    ctx.fillStyle = 'rgba(11,38,48,0.82)'; roundRect(ctx, VIEW.w / 2 - 280, VIEW.h - 168, 560, 46, 14); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW.w / 2, VIEW.h - 138);
  }
}
function bar(ctx, x, y, label, frac, col) {
  ctx.fillStyle = 'rgba(11,38,48,0.72)'; roundRect(ctx, x, y - 22, 252, 32, 10); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, y);
  ctx.fillStyle = 'rgba(255,243,214,0.18)'; roundRect(ctx, x + 104, y - 12, 132, 11, 5); ctx.fill();
  ctx.fillStyle = col; roundRect(ctx, x + 104, y - 12, 132 * clamp(frac, 0, 1), 11, 5); ctx.fill();
}
function banner(ctx, text, col) {
  ctx.fillStyle = 'rgba(11,38,48,0.85)';
  ctx.font = '800 27px system-ui, sans-serif';
  const w = Math.max(430, ctx.measureText(text).width + 56);
  roundRect(ctx, VIEW.w / 2 - w / 2, 132, w, 52, 14); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = col; ctx.font = '800 27px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, 168);
}
function drawObjectiveMarker(ctx, state, t) {
  const obj = state.objective, cam = state.cam;
  const p = project(cam, obj.x, obj.y, obj.z ?? 500);
  const dist = Math.hypot(state.plane.x - obj.x, state.plane.y - obj.y);
  const distLabel = dist > 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
  let x, y, offscreen = false;
  if (p && p.x > 70 && p.x < VIEW.w - 70 && p.y > 130 && p.y < VIEW.h - 90) { x = p.x; y = p.y - 118; }
  else {
    offscreen = true;
    const bearing = Math.atan2(obj.x - state.plane.x, obj.y - state.plane.y);
    const rel = wrapAngle(bearing - state.plane.heading);
    x = VIEW.w / 2 + Math.sin(rel) * 430; y = 210 + Math.abs(Math.sin(rel)) * 60;
  }
  const bob = Math.sin(t * 3.2) * 5;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = PALETTE.amber; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(-17, -4); ctx.lineTo(-6, -4); ctx.lineTo(-6, -22);
  ctx.lineTo(6, -22); ctx.lineTo(6, -4); ctx.lineTo(17, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(11,38,48,0.85)'; roundRect(ctx, -52, 30, 104, 30, 10); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(distLabel, 0, 51);
  ctx.restore();
  if (offscreen) { /* marker already points the way */ }
}
export function drawMinimap(ctx, state) {
  const x = VIEW.w - 218, y = 212, w = 194, h = 194, scale = w / 24000;
  ctx.fillStyle = 'rgba(11,38,48,0.78)'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(94,234,212,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); roundRect(ctx, x, y, w, h, 16); ctx.clip();
  ctx.fillStyle = '#175263'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2a9db0'; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.beginPath();
  for (let wy = -12000; wy <= 12000; wy += 1200) {
    const px = x + w / 2 + fjordCenterX(wy) * scale, py = y + h / 2 - wy * scale;
    wy === -12000 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  const dot = (wx, wy, col, r = 4) => {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.arc(x + w / 2 + wx * scale, y + h / 2 - wy * scale, r, 0, 7); ctx.fill();
  };
  RINGS.forEach((r, i) => dot(r.x, r.y, state.objective?.kind === 'ring' && state.objectiveIndex === i ? PALETTE.amber : 'rgba(94,234,212,0.8)', 3.5));
  VILLAGES.forEach((v) => dot(v.x, v.y, v.hue, 4.5));
  dot(LIGHTHOUSE.x, LIGHTHOUSE.y, PALETTE.cream, 4);
  dot(BEACON.x, BEACON.y, PALETTE.coral, 5);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(x + w / 2 + RUNWAY.x * scale - 2, y + h / 2 - RUNWAY.y * scale - 9, 4, 18);
  if (state.objective) {
    ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2.5; ctx.beginPath();
    ctx.arc(x + w / 2 + state.objective.x * scale, y + h / 2 - state.objective.y * scale, 9, 0, 7); ctx.stroke();
  }
  // The plane herself, rotated to heading.
  ctx.save();
  ctx.translate(x + w / 2 + state.plane.x * scale, y + h / 2 - state.plane.y * scale);
  ctx.rotate(state.plane.heading);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,217,160,0.95)'; ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('FJORD CHART', x + 12, y + 20);
  ctx.fillStyle = PALETTE.cream; ctx.fillText('N ↑', x + w - 40, y + 20);
}
export function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH); lines++; line = '';
      if (lines >= maxLines) return lines;
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineH);
  return lines + 1;
}
export function drawTitle(ctx, missions, selected, t) {
  ctx.fillStyle = 'rgba(8,30,40,0.42)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('✉  THE DAWN MAIL OVER THE FJORD  ✉', VIEW.w / 2, 92);
  ctx.fillStyle = PALETTE.cream; ctx.font = '900 96px Georgia, serif';
  ctx.shadowColor = 'rgba(11,38,48,0.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillText('FJORDPOST', VIEW.w / 2, 182);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = PALETTE.mint; ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillText('Aurora Mail Run — rings, medicine, a wreck in the squall', VIEW.w / 2, 224);
  missions.forEach((m, i) => {
    const x = 150 + i * 252, y = 408, w = 232, h = 168, sel = i === selected;
    ctx.fillStyle = sel ? 'rgba(255,176,32,0.94)' : 'rgba(11,38,48,0.82)';
    roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = sel ? PALETTE.cream : 'rgba(94,234,212,0.55)'; ctx.lineWidth = sel ? 4 : 2; ctx.stroke();
    ctx.fillStyle = sel ? PALETTE.ink : PALETTE.cream; ctx.textAlign = 'left';
    ctx.font = '800 21px system-ui, sans-serif';
    wrapText(ctx, m.name, x + 18, y + 38, w - 36, 26, 2);
    ctx.font = '600 15.5px system-ui, sans-serif';
    ctx.fillStyle = sel ? 'rgba(16,42,51,0.85)' : 'rgba(255,243,214,0.85)';
    wrapText(ctx, m.brief, x + 18, y + 92, w - 36, 20, 4);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.cream; ctx.font = '800 24px system-ui, sans-serif';
  const pulse = 0.72 + Math.sin(t * 3) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press 1–4 or click a sortie · ENTER to fly', VIEW.w / 2, 632);
  ctx.globalAlpha = 1;
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.fillText('W/S throttle · ↑↓ pitch · ←→ bank · F flaps · G gear · C camera · SPACE drop · H handbook', VIEW.w / 2, 668);
}
export function drawDebrief(ctx, state) {
  ctx.fillStyle = 'rgba(8,30,40,0.58)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = VIEW.w / 2 - 330, y = 108, w = 660, h = 500;
  ctx.fillStyle = PALETTE.paper; roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = PALETTE.coral; ctx.fillRect(x + 34, y + 30, w - 68, 4);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 44px Georgia, serif'; ctx.fillText('MAIL MANIFEST', VIEW.w / 2, y + 92);
  ctx.font = 'italic 700 21px Georgia, serif'; ctx.fillStyle = PALETTE.teal;
  ctx.fillText(state.mission.name, VIEW.w / 2, y + 126);
  const rows = [
    ['Objectives', state.objectiveSummary],
    ['Touchdown', state.plane.lastTouchdown ? `${state.plane.lastTouchdown.grade} — ${state.plane.lastTouchdown.note}` : '—'],
    ['Sink / speed', state.plane.lastTouchdown ? `${state.plane.lastTouchdown.sink} fpm · ${state.plane.lastTouchdown.speedKt} kt` : '—'],
    ['Sortie time', fmtTime(state.elapsed)],
    ['Fuel remaining', `${Math.round(state.plane.fuel)}%`],
    ['Hull damage', `${Math.round(state.plane.damage)}%`],
    ['Final score', state.score.toLocaleString('en-US')],
  ];
  ctx.font = '700 21px system-ui, sans-serif';
  rows.forEach(([k, v], i) => {
    const ry = y + 176 + i * 42;
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(16,42,51,0.62)'; ctx.fillText(k.toUpperCase(), x + 58, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.ink;
    ctx.fillText(String(v).slice(0, 44), x + w - 58, ry);
    ctx.strokeStyle = 'rgba(16,42,51,0.14)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 58, ry + 13); ctx.lineTo(x + w - 58, ry + 13); ctx.stroke();
  });
  ctx.textAlign = 'center'; ctx.font = '44px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText('★★★'.slice(0, state.stars) + '☆☆☆'.slice(0, 3 - state.stars), VIEW.w / 2, y + h - 58);
  ctx.fillStyle = PALETTE.ink; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('ENTER — fly again · ESC — manifest board', VIEW.w / 2, y + h - 22);
}
export function drawHandbook(ctx) {
  ctx.fillStyle = 'rgba(8,30,40,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = VIEW.w / 2 - 360, y = 84, w = 720, h = 552;
  ctx.fillStyle = PALETTE.paper; roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.teal; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ink; ctx.font = '900 38px Georgia, serif';
  ctx.fillText('PILOT HANDBOOK', VIEW.w / 2, y + 62);
  ctx.font = 'italic 700 19px Georgia, serif'; ctx.fillStyle = PALETTE.teal;
  ctx.fillText('Throttle and pitch trade energy. Slow is not safe — slow is a stall.', VIEW.w / 2, y + 94);
  ctx.font = '700 20px system-ui, sans-serif';
  CONTROLS.forEach(([key, what], i) => {
    const ry = y + 140 + i * 34;
    ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.coral; ctx.fillText(key, x + 250, ry);
    ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.ink; ctx.fillText(what, x + 282, ry);
  });
  ctx.textAlign = 'center'; ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = 'rgba(16,42,51,0.75)';
  ctx.fillText('Rotate past 58 kt · flaps lower the stall · gear down before the strip · H closes', VIEW.w / 2, y + h - 26);
}
