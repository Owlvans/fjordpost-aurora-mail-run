// Fjordpost — game loop and wiring: title manifest, four sorties,
// objective scoring, cargo physics, pause, handbook and debrief.
import { VIEW, PALETTE, clamp, project } from './config.js';
import { terrainHeight } from './world.js';
import { newPlane, stepFlight, touchdownScore } from './flight-model.js';
import { MISSIONS, objectiveDone, starRating } from './missions.js';
import { createInput } from './input.js';
import { FjordAudio } from './audio-synth.js';
import { drawSky, drawTerrain, drawRunway, drawVillages, drawTrees, drawLighthouse, drawRings, drawDropZone, drawBeacon, drawClouds, drawRain, drawCrate } from './render-world.js';
import { drawChasePlane, drawCockpit } from './render-plane.js';
import { drawHud, drawTitle, drawDebrief, drawHandbook } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new FjordAudio();
const state = {
  mode: 'title', missions: MISSIONS, missionIndex: 0, mission: MISSIONS[0],
  objectives: [], objective: null, objectiveIndex: 0, objectiveSummary: '—',
  plane: newPlane(), camera: 'chase', score: 0, elapsed: 0, t: 0,
  crate: null, banner: '', bannerUntil: 0, toast: '', toastUntil: 0,
  handbook: false, paused: false, stars: 0, shotMode: null, finished: false,
  cam: { x: 0, y: -2600, z: 700, heading: 0, pitch: 0, bank: 0 },
  message: '',
};
function toast(text, secs = 3.2) { state.toast = text; state.toastUntil = state.t + secs; statusEl.textContent = text; }
function banner(text, secs = 2.6) { state.banner = text; state.bannerUntil = state.t + secs; }
function startMission(index) {
  state.missionIndex = index; state.mission = MISSIONS[index];
  state.objectives = state.mission.objectives();
  state.objectiveIndex = 0; state.objective = state.objectives[0];
  state.plane = newPlane(); state.crate = null; state.score = 0; state.elapsed = 0;
  state.mode = 'flying'; state.finished = false; state.paused = false; state.camera = 'chase';
  banner(`${state.mission.short.toUpperCase()} — FULL THROTTLE, ROTATE PAST 58 KT`, 3.4);
  toast(state.mission.brief, 5);
  audio.ensure(); audio.click();
}
function completeObjective(result) {
  const obj = state.objective;
  if (obj.kind === 'ring') {
    const pts = result.centre ? 700 : 380;
    state.score += pts; audio.chime(result.centre);
    banner(result.centre ? `RING ${state.objectiveIndex + 1} DEAD CENTRE · +${pts}` : `RING ${state.objectiveIndex + 1} CLEAN · +${pts}`);
  } else if (obj.kind === 'drop') {
    const d = result.crateDist ?? 999;
    const pts = d < 170 ? 1200 : d < 340 ? 850 : d < 700 ? 420 : 120;
    state.score += pts; audio.chime(d < 340);
    banner(`CRATE DOWN ${Math.round(d)} M FROM THE GREEN · +${pts}`, 3.4);
  } else if (obj.kind === 'beacon') {
    state.score += 1100; audio.chime(true);
    banner('BEACON MARKED — THE LIFEBOAT HAS THE POSITION · +1100', 3.4);
  } else if (obj.kind === 'visit') {
    state.score += 500; audio.chime(true);
    banner('GULLSPIRE LIGHT BUZZED · +500 — THE FJORD IS YOURS', 3.4);
  }
  state.objectiveIndex++;
  if (state.objectiveIndex >= state.objectives.length) {
    if (state.mission.id === 'rings' || state.mission.id === 'free') {
      state.objective = { kind: 'land', x: 0, y: 0, z: 120, label: 'Bring the mail home — land at Fjordpost Field' };
      state.objectives.push(state.objective);
    } else finishSortie();
  } else state.objective = state.objectives[state.objectiveIndex];
}
function finishSortie() {
  if (state.finished) return;
  state.finished = true;
  const td = state.plane.lastTouchdown;
  state.score += touchdownScore(td);
  if (state.mission.par && state.elapsed < state.mission.par) {
    state.score += Math.round((state.mission.par - state.elapsed) * 4);
  }
  state.score += Math.round(state.plane.fuel * 6);
  state.stars = starRating(state.score, state.mission);
  state.objectiveSummary = `${Math.min(state.objectiveIndex, state.objectives.length)} of ${state.objectives.length} complete`;
  state.mode = 'debrief';
  audio.chime(state.stars >= 2);
}
function dropCrate() {
  if (state.mission.id !== 'delivery' || state.crate || !state.plane.airborne) {
    if (!state.plane.airborne) toast('The crate stays aboard until you are airborne.');
    return;
  }
  const p = state.plane;
  state.crate = {
    x: p.x, y: p.y, z: p.z - 18,
    vx: Math.sin(p.heading) * p.speedKt * 0.4, vy: Math.cos(p.heading) * p.speedKt * 0.4,
    vz: -4, spin: 0, landed: false,
  };
  banner('CRATE AWAY — MEDICINE FOR BRINEHAVEN');
  audio.tone(520, 0.3, 'triangle', 0.14, -220);
}
function stepCrate(dt) {
  const c = state.crate;
  if (!c || c.landed) return;
  c.vz = Math.max(c.vz - 22 * dt, -26); // parachute settles the fall
  c.vx *= (1 - dt * 0.55); c.vy *= (1 - dt * 0.55);
  c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.spin += dt * 0.7;
  const ground = Math.max(terrainHeight(c.x, c.y), 0);
  if (c.z <= ground + 16) {
    c.z = ground + 16; c.landed = true;
    c.landedDist = Math.hypot(c.x - 2550, c.y - 3600);
  }
}
const input = createInput(canvas, (code, fx, fy) => {
  audio.ensure();
  if (state.mode === 'title') {
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
      state.missionIndex = Number(code.slice(-1)) - 1; audio.click();
    } else if (code === 'Enter' || code === 'Space') startMission(state.missionIndex);
    else if (code === 'click' && fy > 0.55 && fy < 0.82) {
      const i = clamp(Math.floor((fx * VIEW.w - 150) / 252), 0, 3);
      if (state.missionIndex === i) startMission(i); else { state.missionIndex = i; audio.click(); }
    } else if (code === 'KeyH') state.handbook = !state.handbook;
    return;
  }
  if (code === 'KeyH') state.handbook = !state.handbook;
  else if (code === 'KeyM') toast(audio.toggleMute() ? 'Sound off' : 'Sound on', 1.6);
  else if (code === 'KeyC') { state.camera = state.camera === 'chase' ? 'cockpit' : 'chase'; toast(state.camera === 'cockpit' ? 'Cockpit view' : 'Chase view', 1.6); }
  else if (code === 'KeyF' && state.mode === 'flying') {
    state.plane.flaps = (state.plane.flaps + 1) % 4;
    toast(`Flaps ${state.plane.flaps}${state.plane.flaps ? ' — stall speed down, drag up' : ' up'}`, 1.8); audio.click();
  } else if (code === 'KeyG' && state.mode === 'flying') {
    state.plane.gearDown = !state.plane.gearDown;
    toast(state.plane.gearDown ? 'Gear down — three greens' : 'Gear up — she is clean', 1.8); audio.click();
  } else if (code === 'Space' && state.mode === 'flying') dropCrate();
  else if (code === 'KeyP' || code === 'Escape') {
    if (state.mode === 'debrief') state.mode = 'title';
    else state.paused = !state.paused;
  } else if (code === 'KeyR') startMission(state.missionIndex);
  else if (code === 'Enter' && state.mode === 'debrief') startMission(state.missionIndex);
});
function updateCamera(dt) {
  const p = state.plane;
  if (state.mode === 'title') {
    const a = state.t * 0.045;
    state.cam = { x: Math.sin(a) * 3400, y: 2600 + Math.cos(a) * 2600, z: 980, heading: a + Math.PI, pitch: -0.04, bank: 0 };
    return;
  }
  const back = state.camera === 'cockpit' ? 6 : 235;
  const up = state.camera === 'cockpit' ? 26 : 92;
  const target = {
    x: p.x - Math.sin(p.heading) * back, y: p.y - Math.cos(p.heading) * back,
    z: p.z + up, heading: p.heading, pitch: p.pitch * 0.72, bank: p.bank,
  };
  const k = state.shotMode ? 1 : clamp(dt * 7, 0, 1);
  for (const key of ['x', 'y', 'z', 'heading', 'pitch', 'bank']) {
    state.cam[key] += (target[key] - state.cam[key]) * (key === 'heading' ? clamp(dt * 10, 0, 1) || k : k);
  }
  if (state.shotMode) state.cam = target;
}
function drawPlaneShadow() {
  const p = state.plane;
  const ground = Math.max(terrainHeight(p.x, p.y), 0);
  const s = project(state.cam, p.x, p.y, ground + 4);
  if (!s || p.z - ground > 1500) return;
  const w = clamp(s.scale * 300, 8, 190), fade = clamp(1 - (p.z - ground) / 1500, 0.08, 0.5);
  ctx.fillStyle = `rgba(11,38,48,${fade})`;
  ctx.beginPath(); ctx.ellipse(s.x, s.y, w, w * 0.22, 0, 0, 7); ctx.fill();
}
function render() {
  const sky = state.mode === 'title' ? 'dawn' : state.mission.sky;
  drawSky(ctx, state.cam, sky, state.t);
  drawTerrain(ctx, state.cam);
  drawRunway(ctx, state.cam, state.t);
  if (state.mission.id === 'delivery' || state.shotMode === 'delivery') drawDropZone(ctx, state.cam, state.t);
  drawVillages(ctx, state.cam);
  drawTrees(ctx, state.cam);
  drawLighthouse(ctx, state.cam, state.t);
  if (state.mission.id === 'rescue' || state.shotMode === 'storm') drawBeacon(ctx, state.cam, state.t);
  if (state.mission.id === 'rings' || state.shotMode === 'cover' || state.shotMode === 'cockpit') {
    drawRings(ctx, state.cam, state.objectiveIndex, state.t);
  }
  drawCrate(ctx, state.cam, state.crate);
  drawClouds(ctx, state.cam, state.t, state.mission.sky === 'storm');
  if (state.mode !== 'title') {
    drawPlaneShadow();
    if (state.camera === 'cockpit') drawCockpit(ctx, state.plane, state.t, state);
    else drawChasePlane(ctx, state.plane, state.t);
    drawRain(ctx, state.t, state.mission.weather.rain);
    drawHud(ctx, state, state.t);
  } else {
    drawTitle(ctx, MISSIONS, state.missionIndex, state.t);
  }
  if (state.mode === 'debrief') drawDebrief(ctx, state);
  if (state.handbook) drawHandbook(ctx);
  if (state.paused && state.mode === 'flying') {
    ctx.fillStyle = 'rgba(8,30,40,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = PALETTE.cream; ctx.font = '900 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('HELD ON THE STRIP', VIEW.w / 2, VIEW.h / 2);
    ctx.font = '700 22px system-ui, sans-serif'; ctx.fillText('P resumes · R restarts the sortie', VIEW.w / 2, VIEW.h / 2 + 44);
  }
}
let last = performance.now(), stallHornAt = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  if (!state.shotMode) state.t += dt;
  if (state.mode === 'flying' && !state.paused && !state.shotMode) {
    state.elapsed += dt;
    const weather = { ...state.mission.weather, t: state.t };
    const events = stepFlight(state.plane, input.poll(), dt, weather);
    stepCrate(dt);
    for (const ev of events) {
      if (ev === 'liftoff') { banner('AIRBORNE — THE FJORD IS OPEN'); audio.chime(false); }
      if (ev === 'stall' && state.t - stallHornAt > 0.9) { audio.horn(); stallHornAt = state.t; }
      if (ev.startsWith('touchdown:')) {
        const td = state.plane.lastTouchdown;
        audio.thump(td.grade === 'HARD' || td.grade === 'CRASH');
        banner(`${td.grade} — ${td.note.toUpperCase()}`, 3.6);
        if (state.objective?.kind === 'land' || state.plane.crashed) {
          if (state.plane.crashed) { state.objectiveSummary = 'The mail did not arrive'; state.stars = 0; state.mode = 'debrief'; state.finished = true; }
        }
      }
      if (ev === 'edge') toast('Headwinds turn you back toward the fjord.');
      if (ev === 'ditched') { state.mode = 'debrief'; state.finished = true; state.objectiveSummary = 'Ditched in the fjord'; }
    }
    if (state.objective && state.mode === 'flying') {
      const result = objectiveDone(state.objective, state.plane, state.crate);
      if (result.done) {
        if (state.objective.kind === 'land') { state.objectiveIndex++; finishSortie(); }
        else completeObjective(result);
      }
    }
    audio.update(state.plane, state.mission.weather.rain);
  }
  updateCamera(dt);
  render();
  requestAnimationFrame(frame);
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) { applyShot(state, shot); state.t = 42.5; updateCamera(1); }
requestAnimationFrame(frame);
