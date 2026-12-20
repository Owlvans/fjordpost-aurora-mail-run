// The lit six-pack: airspeed, attitude, altimeter, turn coordinator,
// heading gyro and vertical speed — amber backlight, cream needles,
// drawn like instruments that have actually been flown.
import { VIEW, PALETTE, clamp, headingDeg, pad3 } from './config.js';
import { stallSpeedKt } from './flight-model.js';

function gauge(ctx, x, y, r, label) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, '#1d4250'); g.addColorStop(1, '#0d242e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.75)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.16)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,160,0.95)'; ctx.font = `700 ${Math.max(11, r * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.62);
}
function needle(ctx, x, y, r, frac, col = PALETTE.cream) {
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, r * 0.06); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r * 0.18, y - Math.sin(a) * r * 0.18);
  ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke();
  ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(x, y, r * 0.11, 0, 7); ctx.fill();
}
function ticks(ctx, x, y, r, count, labels) {
  ctx.fillStyle = PALETTE.cream; ctx.font = `700 ${r * 0.24}px system-ui, sans-serif`; ctx.textAlign = 'center';
  for (let i = 0; i <= count; i++) {
    const a = Math.PI * 0.75 + (i / count) * Math.PI * 1.5;
    const inner = i % 2 ? r * 0.74 : r * 0.66;
    ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = i % 2 ? 2 : 3.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); ctx.stroke();
    if (labels && labels[i] !== undefined) {
      ctx.fillText(labels[i], x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5 + r * 0.09);
    }
  }
}
export function drawInstruments(ctx, plane, t, state) {
  const panelY = VIEW.h - 238;
  const grad = ctx.createLinearGradient(0, panelY, 0, VIEW.h);
  grad.addColorStop(0, '#1a3d49'); grad.addColorStop(1, '#0c222b');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(90, VIEW.h); ctx.lineTo(150, panelY + 30);
  ctx.quadraticCurveTo(VIEW.w / 2, panelY - 34, VIEW.w - 150, panelY + 30);
  ctx.lineTo(VIEW.w - 90, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  const r = 74, cy = panelY + 108, xs = [300, 472, 644, 816, 988];
  // Airspeed with the stall arc painted coral.
  gauge(ctx, xs[0], cy, r, 'KNOTS'); ticks(ctx, xs[0], cy, r, 8, ['0', '', '40', '', '80', '', '120', '', '160']);
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 7; ctx.beginPath();
  ctx.arc(xs[0], cy, r * 0.8, Math.PI * 0.75, Math.PI * 0.75 + (stallSpeedKt(plane) / 180) * Math.PI * 1.5); ctx.stroke();
  needle(ctx, xs[0], cy, r, plane.speedKt / 180);
  // Attitude indicator: sky, ground, fixed wings.
  gauge(ctx, xs[1], cy, r, 'ATTITUDE');
  ctx.save(); ctx.beginPath(); ctx.arc(xs[1], cy, r * 0.84, 0, 7); ctx.clip();
  ctx.translate(xs[1], cy); ctx.rotate(-plane.bank * 0.9); ctx.translate(0, plane.pitch * 92);
  ctx.fillStyle = '#57a7bd'; ctx.fillRect(-r, -r * 1.6, r * 2, r * 1.6);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r, 0, r * 2, r * 1.6);
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3;
  for (const dy of [-36, -18, 18, 36]) { ctx.beginPath(); ctx.moveTo(-22, dy); ctx.lineTo(22, dy); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(xs[1] - 46, cy); ctx.lineTo(xs[1] - 13, cy); ctx.lineTo(xs[1], cy + 9);
  ctx.lineTo(xs[1] + 13, cy); ctx.lineTo(xs[1] + 46, cy); ctx.stroke();
  // Altimeter, feet.
  const altFt = Math.max(0, plane.z * 3.281);
  gauge(ctx, xs[2], cy, r, 'ALT · FT'); ticks(ctx, xs[2], cy, r, 10, ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '']);
  needle(ctx, xs[2], cy, r, (altFt % 1000) / 1000);
  needle(ctx, xs[2], cy, r * 0.62, (altFt % 10000) / 10000, PALETTE.amber);
  // Heading gyro.
  gauge(ctx, xs[3], cy, r, 'HEADING');
  const hdg = headingDeg(plane.heading);
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${pad3(hdg)}°`, xs[3], cy + 4);
  ctx.fillStyle = 'rgba(255,217,160,0.9)'; ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(hdg / 45) % 8], xs[3], cy + 30);
  ctx.fillStyle = PALETTE.coral; ctx.beginPath();
  ctx.moveTo(xs[3], cy - r * 0.86); ctx.lineTo(xs[3] - 9, cy - r * 0.68); ctx.lineTo(xs[3] + 9, cy - r * 0.68); ctx.closePath(); ctx.fill();
  // Vertical speed.
  gauge(ctx, xs[4], cy, r, 'VERT · FPM'); ticks(ctx, xs[4], cy, r, 4, ['-2k', '-1k', '0', '1k', '2k']);
  needle(ctx, xs[4], cy, r, 0.5 + clamp(plane.vsFpm, -2000, 2000) / 4000);
  // Throttle quadrant and warning lamps on the panel edges.
  drawThrottleQuadrant(ctx, 168, panelY + 62, plane.throttle);
  drawLamps(ctx, VIEW.w - 196, panelY + 58, plane, t, state);
}
function drawThrottleQuadrant(ctx, x, y, throttle) {
  ctx.fillStyle = '#0d242e'; ctx.beginPath(); ctx.roundRect(x, y, 58, 148, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,32,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + 29, y + 18); ctx.lineTo(x + 29, y + 122); ctx.stroke();
  const ly = y + 122 - throttle * 104;
  ctx.fillStyle = PALETTE.coral; ctx.beginPath(); ctx.roundRect(x + 8, ly - 13, 42, 26, 9); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THR', x + 29, y + 144);
}
function drawLamps(ctx, x, y, plane, t, state) {
  const lamps = [
    ['STALL', plane.stalled && Math.sin(t * 9) > -0.2, PALETTE.danger],
    ['GEAR', plane.gearDown, PALETTE.good],
    ['FLAP ' + plane.flaps, plane.flaps > 0, PALETTE.amber],
    ['FUEL', plane.fuel < 22 && Math.sin(t * 7) > -0.2, PALETTE.danger],
  ];
  lamps.forEach(([label, on, col], i) => {
    const ly = y + i * 40;
    ctx.fillStyle = on ? col : 'rgba(255,243,214,0.13)';
    ctx.beginPath(); ctx.roundRect(x, ly, 104, 30, 8); ctx.fill();
    ctx.fillStyle = on ? PALETTE.ink : 'rgba(255,243,214,0.45)';
    ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 52, ly + 20);
  });
  if (state?.message) {
    ctx.fillStyle = 'rgba(255,217,160,0.95)'; ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(state.message, x + 52, y + 178);
  }
}
