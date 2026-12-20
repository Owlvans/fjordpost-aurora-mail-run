// Deterministic screenshot scenes: ?shot=cover|cockpit|delivery|storm
// parks the live game at a composed moment — fixed clock, silent — so
// the dossier screenshots are real renders of this game's own code.
export const SHOT_NAMES = ['cover', 'cockpit', 'delivery', 'storm'];
export function applyShot(state, name) {
  const { plane } = state;
  state.shotMode = name; state.mode = 'flying'; state.elapsed = 96;
  const set = (patch) => Object.assign(plane, {
    gearDown: false, flaps: 0, fuel: 78, damage: 0, airborne: true, onGround: false,
    crashed: false, stalled: false, throttle: 0.82,
  }, patch);
  if (name === 'cover') {
    state.missionIndex = 0; state.objectiveIndex = 1; state.score = 1450;
    set({ x: 1380, y: 4380, z: 800, heading: 0.34, pitch: 0.05, bank: -0.30, speedKt: 118, vsFpm: 420 });
    state.banner = 'RING 1 CLEAN — CENTRE BONUS'; state.bannerUntil = 9999;
  } else if (name === 'cockpit') {
    state.missionIndex = 0; state.objectiveIndex = 2; state.score = 2600; state.camera = 'cockpit';
    set({ x: 2550, y: 6400, z: 880, heading: 0.30, pitch: 0.03, bank: 0.18, speedKt: 124, vsFpm: 260, gearDown: true, flaps: 1 });
  } else if (name === 'delivery') {
    state.missionIndex = 1; state.objectiveIndex = 0; state.score = 900; state.elapsed = 132;
    set({ x: 1680, y: 2380, z: 760, heading: 0.58, pitch: -0.02, bank: 0.26, speedKt: 96, vsFpm: -180, flaps: 1 });
    state.crate = { x: 2080, y: 3080, z: 540, vx: 18, vy: 34, vz: -9, spin: 0.4, landed: false };
    state.banner = 'CRATE AWAY — MEDICINE FOR BRINEHAVEN'; state.bannerUntil = 9999;
  } else if (name === 'storm') {
    state.missionIndex = 2; state.objectiveIndex = 0; state.score = 700; state.elapsed = 188;
    set({ x: 3520, y: 9280, z: 500, heading: 0.58, pitch: -0.04, bank: -0.38, speedKt: 104, vsFpm: -340, fuel: 54, damage: 12 });
    state.banner = 'WRECK BEACON AHEAD — LOW AND SLOW'; state.bannerUntil = 9999;
  }
  state.mission = state.missions[state.missionIndex];
  state.objectives = state.mission.objectives();
  state.objective = state.objectives[state.objectiveIndex] || null;
  return state;
}
