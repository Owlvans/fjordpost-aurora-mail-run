// The mail plane herself, seen from behind and above: cream fuselage
// tapering to the tail, coral cheatline, teal wing tips, a blurred
// prop ahead of the nose and blinking nav lights. Plus the cockpit
// shell with its lit panel and yoke.
import { VIEW, PALETTE, clamp } from './config.js';
import { drawInstruments } from './instruments.js';

export function drawChasePlane(ctx, plane, t) {
  const cx = VIEW.w / 2 + plane.bank * -46;
  const cy = VIEW.h * 0.655 + plane.pitch * -84 + Math.sin(t * 2.1) * 3;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(plane.bank * 0.82); ctx.scale(1.08, 1.08);
  // Horizontal stabilizer at the tail (nearest the camera, lowest).
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(-128, 118); ctx.quadraticCurveTo(-132, 100, -104, 98); ctx.lineTo(104, 98);
  ctx.quadraticCurveTo(132, 100, 128, 118); ctx.quadraticCurveTo(60, 130, 0, 130);
  ctx.quadraticCurveTo(-60, 130, -128, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral; ctx.fillRect(-128, 104, 22, 16); ctx.fillRect(106, 104, 22, 16);
  // Main wing across the middle, teal tips, coral stripes, registration.
  const wingGrad = ctx.createLinearGradient(-340, 0, 340, 0);
  wingGrad.addColorStop(0, PALETTE.teal); wingGrad.addColorStop(0.15, PALETTE.cream);
  wingGrad.addColorStop(0.5, '#fff8e7'); wingGrad.addColorStop(0.85, PALETTE.cream);
  wingGrad.addColorStop(1, PALETTE.teal);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-338, -2); ctx.quadraticCurveTo(-342, -26, -302, -30); ctx.lineTo(302, -30);
  ctx.quadraticCurveTo(342, -26, 338, -2); ctx.quadraticCurveTo(180, 12, 0, 12);
  ctx.quadraticCurveTo(-180, 12, -338, -2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,42,51,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.coral; ctx.fillRect(-258, -29, 27, 38); ctx.fillRect(231, -29, 27, 38);
  ctx.strokeStyle = 'rgba(16,42,51,0.4)'; ctx.beginPath();
  ctx.moveTo(-302, 2); ctx.lineTo(-122, 7); ctx.moveTo(302, 2); ctx.lineTo(122, 7); ctx.stroke();
  ctx.fillStyle = PALETTE.ink; ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FJ-20', -205, -6); ctx.fillText('POST', 205, -6);
  // Fuselage: nose far ahead (top), tail cone near (bottom).
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, '#e8cf9f'); body.addColorStop(0.5, '#fff8e7'); body.addColorStop(1, '#e8cf9f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(34, -112, 50, -70, 52, -18);
  ctx.bezierCurveTo(53, 34, 40, 84, 20, 116);
  ctx.quadraticCurveTo(0, 128, -20, 116);
  ctx.bezierCurveTo(-40, 84, -53, 34, -52, -18);
  ctx.bezierCurveTo(-50, -70, -34, -112, 0, -118);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(16,42,51,0.42)'; ctx.lineWidth = 2; ctx.stroke();
  // Coral cheatlines running nose to tail.
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-44, -52); ctx.quadraticCurveTo(-50, 30, -28, 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -52); ctx.quadraticCurveTo(50, 30, 28, 104); ctx.stroke();
  // Canopy with dawn glint and two cabin windows.
  ctx.fillStyle = '#173f4d';
  ctx.beginPath(); ctx.ellipse(0, -62, 25, 32, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(174,233,240,0.92)';
  ctx.beginPath(); ctx.ellipse(-9, -74, 9, 15, -0.35, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,160,0.85)';
  ctx.beginPath(); ctx.ellipse(13, -46, 8, 13, 0.3, 0, 7); ctx.fill();
  for (const wx of [-38, 38]) {
    ctx.fillStyle = '#173f4d'; ctx.beginPath(); ctx.roundRect(wx - 10, -8, 20, 24, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,160,0.8)'; ctx.beginPath(); ctx.roundRect(wx - 6, -5, 8, 9, 4); ctx.fill();
  }
  // Vertical fin rising from the tail cone, fjord-wave emblem.
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-7, 122); ctx.lineTo(-5, 44); ctx.quadraticCurveTo(0, 30, 9, 42);
  ctx.lineTo(13, 122); ctx.quadraticCurveTo(0, 130, -7, 122); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 4.5; ctx.beginPath();
  ctx.moveTo(-3, 66); ctx.quadraticCurveTo(3, 57, 9, 66); ctx.stroke();
  // Wing struts down to the gear legs.
  ctx.strokeStyle = PALETTE.deepTeal; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(-42, 30); ctx.lineTo(-176, -6); ctx.moveTo(42, 30); ctx.lineTo(176, -6); ctx.stroke();
  if (plane.gearDown || plane.onGround) {
    for (const gx of [-62, 62]) {
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(gx * 0.55, 44); ctx.lineTo(gx, 96); ctx.stroke();
      ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.ellipse(gx, 106, 17, 23, 0, 0, 7); ctx.fill();
      ctx.fillStyle = PALETTE.coral; ctx.beginPath(); ctx.ellipse(gx, 118, 15, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = PALETTE.ink; ctx.beginPath(); ctx.ellipse(gx, 127, 13, 9, 0, 0, 7); ctx.fill();
    }
  }
  // Prop disc ahead of the nose.
  ctx.save(); ctx.translate(0, -122);
  ctx.fillStyle = 'rgba(23,63,77,0.15)'; ctx.beginPath(); ctx.ellipse(0, 0, 124, 25, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(plane.propAngle) * 0.2);
  ctx.fillStyle = 'rgba(16,42,51,0.55)';
  ctx.beginPath(); ctx.ellipse(-66, 0, 66, 9, -0.05, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(66, 0, 66, 9, 0.05, 0, 7); ctx.fill();
  ctx.fillStyle = PALETTE.amber; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
  ctx.restore();
  const blink = Math.sin(t * 6) > 0.55;
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(-336, -14, blink ? 7 : 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(336, -14, blink ? 7 : 4.5, 0, 7); ctx.fill();
  if (blink) { ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(2, 124, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}
export function drawCockpit(ctx, plane, t, state) {
  const shiftX = plane.bank * -26, shiftY = plane.pitch * 34;
  ctx.save(); ctx.translate(shiftX, shiftY);
  ctx.fillStyle = PALETTE.deepTeal;
  ctx.beginPath(); ctx.moveTo(-60, VIEW.h); ctx.lineTo(120, 300); ctx.lineTo(210, 300); ctx.lineTo(120, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(VIEW.w + 60, VIEW.h); ctx.lineTo(VIEW.w - 120, 300); ctx.lineTo(VIEW.w - 210, 300); ctx.lineTo(VIEW.w - 120, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, -40, VIEW.w, 76);
  const nose = ctx.createLinearGradient(0, 430, 0, 560);
  nose.addColorStop(0, '#fff8e7'); nose.addColorStop(1, '#e8cf9f');
  ctx.fillStyle = nose;
  ctx.beginPath(); ctx.moveTo(430, 560); ctx.quadraticCurveTo(500, 438, VIEW.w / 2, 432);
  ctx.quadraticCurveTo(VIEW.w - 500, 438, VIEW.w - 430, 560); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral; ctx.fillRect(VIEW.w / 2 - 26, 436, 52, 124);
  ctx.strokeStyle = 'rgba(23,63,77,0.30)'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.ellipse(VIEW.w / 2, 452, 300, 52, 0, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
  ctx.restore();
  drawInstruments(ctx, plane, t, state);
  // Yoke low between the pilot's knees, turning with the bank.
  ctx.save(); ctx.translate(VIEW.w / 2, VIEW.h - 52); ctx.rotate(plane.bank * 0.75); ctx.scale(0.82, 0.82);
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-104, -30); ctx.quadraticCurveTo(0, 28, 104, -30); ctx.stroke();
  ctx.fillStyle = PALETTE.panel; ctx.beginPath(); ctx.roundRect(-42, -20, 84, 42, 13); ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = PALETTE.cream; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FJ-20', 0, 6);
  ctx.restore();
}
export const planeScreenPos = (plane) => ({
  x: VIEW.w / 2 + plane.bank * -46,
  y: VIEW.h * 0.655 + clamp(plane.pitch, -0.6, 0.6) * -84,
});
