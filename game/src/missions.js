// Four sorties over the fjord. Each ends where every mail run ends:
// back on the strip at Fjordpost Field, engine ticking as it cools.
import { RINGS, DROP_ZONE, BEACON, LIGHTHOUSE } from './world.js';

export const MISSIONS = [
  {
    id: 'rings', name: '1 · Aurora Ring Run', short: 'Ring Run',
    brief: 'Thread all seven mail rings in order, dead-centre pays double, then land home.',
    weather: { windX: 1.5, windY: 0, gust: 0.25, rain: 0, label: 'Dawn calm · wind 3 kt' },
    sky: 'dawn', par: 300,
    objectives: () => RINGS.map((r, i) => ({ kind: 'ring', ...r, label: `Mail ring ${i + 1} of ${RINGS.length}` })),
  },
  {
    id: 'delivery', name: '2 · Brinehaven Delivery', short: 'Delivery',
    brief: 'Carry the medicine crate to Brinehaven. Press SPACE to drop it into the amber green, then land home.',
    weather: { windX: 4, windY: -1, gust: 0.55, rain: 0, label: 'Sea breeze · wind 9 kt' },
    sky: 'morning', par: 270,
    objectives: () => [
      { kind: 'drop', x: DROP_ZONE.x, y: DROP_ZONE.y, z: 520, label: 'Drop the crate on Brinehaven green (SPACE)' },
      { kind: 'land', x: 0, y: 0, z: 120, label: 'Land back at Fjordpost Field' },
    ],
  },
  {
    id: 'rescue', name: '3 · Skerry Rescue', short: 'Rescue',
    brief: 'A wreck burns on Skerry Rock in a squall. Overfly the beacon low and slow to mark it, then race home.',
    weather: { windX: -7, windY: 3, gust: 1.6, rain: 1, label: 'Squall · gusts 24 kt · rain' },
    sky: 'storm', par: 330,
    objectives: () => [
      { kind: 'beacon', x: BEACON.x, y: BEACON.y, z: 300, label: 'Mark the wreck beacon — low and slow over Skerry Rock' },
      { kind: 'land', x: 0, y: 0, z: 120, label: 'Race home and land at Fjordpost Field' },
    ],
  },
  {
    id: 'free', name: '4 · Free Flight', short: 'Free Flight',
    brief: 'No manifest, no clock. Buzz Gullspire Light, explore the fjord, land when the light goes.',
    weather: { windX: 2, windY: 0, gust: 0.35, rain: 0, label: 'Golden calm · wind 4 kt' },
    sky: 'golden', par: 0,
    objectives: () => [{ kind: 'visit', x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, z: 700, label: 'Buzz Gullspire Light, then explore freely' }],
  },
];
export function objectiveDone(obj, plane, crate) {
  const d = Math.hypot(plane.x - obj.x, plane.y - obj.y);
  if (obj.kind === 'ring') {
    const dz = Math.abs(plane.z - obj.z);
    if (d < obj.r && dz < obj.r) return { done: true, centre: d < obj.r * 0.42 && dz < obj.r * 0.42 };
    return { done: false };
  }
  if (obj.kind === 'drop') return { done: !!(crate && crate.landed), crateDist: crate?.landedDist };
  if (obj.kind === 'beacon') return { done: d < 520 && plane.z < 560 && plane.speedKt < 118, near: d < 1600 };
  if (obj.kind === 'visit') return { done: d < 650 };
  if (obj.kind === 'land') return { done: plane.onGround && !plane.airborne && plane.speedKt < 6 && Math.abs(plane.x) < 320 && Math.abs(plane.y) < 1300 };
  return { done: false };
}
export function starRating(score, mission) {
  if (mission.id === 'free') return score > 400 ? 3 : score > 150 ? 2 : 1;
  return score >= 3200 ? 3 : score >= 2100 ? 2 : score >= 900 ? 1 : 0;
}
