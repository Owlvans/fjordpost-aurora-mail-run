// Flight model: energy trading, stall, bank-to-turn, flap/gear drag,
// wind gusts, fuel, damage and check-ride touchdown judging.
import { clamp, lerp, wrapAngle, TUNING } from './config.js';
import { terrainHeight, surfaceAt, RUNWAY } from './world.js';

export function newPlane() {
  return {
    x: RUNWAY.x, y: RUNWAY.y - RUNWAY.length / 2 + 260, z: RUNWAY.elev + 14,
    heading: 0, pitch: 0, bank: 0, speedKt: 0, throttle: 0, vsFpm: 0,
    gearDown: true, flaps: 0, fuel: 100, damage: 0, airborne: false,
    stalled: false, onGround: true, crashed: false, propAngle: 0, airTime: 0,
  };
}
export function stallSpeedKt(plane) { return TUNING.stallKt - plane.flaps * 6; }

export function stepFlight(plane, input, dt, weather) {
  if (plane.crashed) return [];
  const events = [];
  plane.throttle = clamp(plane.throttle + input.throttle * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;
  plane.fuel = Math.max(0, plane.fuel - plane.throttle * TUNING.fuelBurn * dt * (plane.airborne ? 1 : 0.35));

  // Pitch and bank answer at every speed, softer when slow.
  const authority = clamp(plane.speedKt / 95, 0.25, 1.15);
  plane.pitch = clamp(plane.pitch + input.pitch * TUNING.pitchRate * authority * dt, -0.62, 0.58);
  if (!input.pitchHeld) plane.pitch = lerp(plane.pitch, plane.airborne ? 0.02 : 0, dt * 0.55);
  const targetBank = input.bank * 0.95;
  plane.bank = lerp(plane.bank, targetBank, clamp(dt * TUNING.bankRate, 0, 1));
  if (plane.airborne) {
    const turn = Math.tan(plane.bank) * TUNING.turnGain * clamp(120 / Math.max(plane.speedKt, 55), 0.55, 1.7);
    plane.heading = wrapAngle(plane.heading + turn * dt);
  }

  // Energy: throttle adds, climb bleeds, dives build, drag always takes.
  const drag = 0.010 + plane.flaps * 0.010 + (plane.gearDown ? 0.007 : 0);
  let accel = plane.throttle * 27 - drag * plane.speedKt * plane.speedKt * 0.11
    - Math.sin(plane.pitch) * TUNING.gravityPull
    * (plane.pitch > 0 ? TUNING.climbBleed + 0.45 : TUNING.diveGain);
  if (plane.onGround) accel -= plane.speedKt * 0.10 + (input.brake ? 30 : 0);
  plane.speedKt = clamp(plane.speedKt + accel * dt, 0, TUNING.maxKt);

  const stallKt = stallSpeedKt(plane);
  plane.stalled = plane.airborne && plane.speedKt < stallKt;
  if (plane.stalled) { plane.pitch = lerp(plane.pitch, -0.38, dt * 1.6); events.push('stall'); }

  const speedMs = plane.speedKt * 0.514;
  const gust = weather.gust * Math.sin(weather.t * 0.9 + plane.y / 900) * 14;
  plane.x += (Math.sin(plane.heading) * speedMs + weather.windX + gust * 0.35) * dt;
  plane.y += (Math.cos(plane.heading) * speedMs + weather.windY) * dt;
  const liftSink = plane.stalled ? -620 : 0;
  plane.vsFpm = plane.airborne
    ? Math.sin(plane.pitch) * plane.speedKt * 9.4 + liftSink - (plane.speedKt < stallKt + 8 ? 160 : 0)
    : 0;
  plane.z += plane.vsFpm * 0.00508 * dt * 3.28;
  plane.propAngle += dt * (6 + plane.throttle * 90);

  const ground = terrainHeight(plane.x, plane.y);
  const floorZ = ground + 13;
  if (!plane.airborne && plane.speedKt > TUNING.rotateKt && plane.pitch > 0.10) {
    plane.airborne = true; plane.onGround = false; plane.airTime = 0; plane.z = floorZ + 7; events.push('liftoff');
  }
  if (plane.airborne) plane.airTime += dt;
  if (plane.airborne && plane.airTime > 0.9 && plane.z <= floorZ && plane.vsFpm < 140) {
    events.push(...touchdown(plane));
  } else if (!plane.airborne) {
    plane.z = floorZ;
    if (surfaceAt(plane.x, plane.y) === 'water' && plane.speedKt > 12) {
      plane.crashed = true; plane.damage = 100; events.push('ditched');
    }
    if (ground > 900 && plane.speedKt > 30) { plane.damage += dt * 9; events.push('rough-ground'); }
  }
  plane.z = Math.min(plane.z, TUNING.ceilingFt * 0.3048);
  const distHome = Math.hypot(plane.x, plane.y);
  if (distHome > TUNING.worldRadius) { // soft edge: wind pushes the mail home
    plane.x *= TUNING.worldRadius / distHome; plane.y *= TUNING.worldRadius / distHome;
    events.push('edge');
  }
  return events;
}

export function touchdown(plane) {
  const surface = surfaceAt(plane.x, plane.y);
  const sink = -plane.vsFpm;
  const align = Math.abs(wrapAngle(plane.heading)) < 0.35 || Math.abs(Math.abs(wrapAngle(plane.heading)) - Math.PI) < 0.35;
  let grade, note, damage = 0;
  if (surface === 'water') { grade = 'DITCHED'; note = 'the fjord keeps the mail today'; damage = 85; }
  else if (!plane.gearDown) { grade = 'BELLY LANDING'; note = 'gear was up — sparks, then silence'; damage = 55; }
  else if (sink > 780 || Math.abs(plane.bank) > 0.62) { grade = 'CRASH'; note = 'too much sink, too much bank'; damage = 100; }
  else if (surface !== 'runway') { grade = sink < 330 ? 'FIELD LANDING' : 'HARD'; note = 'off-strip arrival in the meadow'; damage = sink < 330 ? 12 : 38; }
  else if (!align) { grade = 'HARD'; note = 'sideways on the strip'; damage = 30; }
  else if (sink < 130 && plane.speedKt < 92) { grade = 'BUTTER'; note = 'greased it — the village applauds'; }
  else if (sink < 330) { grade = 'FIRM'; note = 'a working pilot landing'; damage = 4; }
  else { grade = 'HARD'; note = 'the gear earns its keep'; damage = 22; }
  plane.damage = clamp(plane.damage + damage, 0, 100);
  plane.lastTouchdown = { grade, note, sink: Math.round(sink), speedKt: Math.round(plane.speedKt), surface };
  plane.airborne = false; plane.onGround = true; plane.pitch = 0; plane.bank = 0;
  plane.z = terrainHeight(plane.x, plane.y) + 13;
  if (damage >= 85) plane.crashed = true;
  return [`touchdown:${grade}`];
}
export const touchdownScore = (t) => !t ? 0
  : { BUTTER: 900, FIRM: 620, 'FIELD LANDING': 380, HARD: 180 }[t.grade] ?? 0;
