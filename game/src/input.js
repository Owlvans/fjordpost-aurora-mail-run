// Keyboard and mouse: W/S throttle, arrows pitch and bank, mouse steers
// gently toward the cursor, F flaps, G gear, C camera, SPACE drops cargo.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const input = { pitch: 0, bank: 0, throttle: 0, brake: false, pitchHeld: false, mouseX: 0, mouseY: 0, mouseActive: false };
  const held = (...codes) => codes.some((c) => keys.has(c));
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onAction(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
    input.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    onAction('click', (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  input.poll = () => {
    input.pitch = (held('ArrowUp') ? 1 : 0) + (held('ArrowDown') ? -1 : 0);
    input.bank = (held('ArrowRight', 'KeyD') ? 1 : 0) + (held('ArrowLeft', 'KeyA') ? -1 : 0);
    if (input.mouseActive && Math.abs(input.mouseX) > 0.14 && !input.bank) input.bank = input.mouseX * 0.85;
    if (input.mouseActive && Math.abs(input.mouseY) > 0.22 && !input.pitch) input.pitch = -input.mouseY * 0.55;
    input.pitchHeld = input.pitch !== 0;
    input.throttle = (held('KeyW') ? 1 : 0) + (held('KeyS') ? -1 : 0);
    input.brake = held('KeyB');
    return input;
  };
  return input;
}
export const CONTROLS = [
  ['W / S', 'Throttle up / down'], ['↑ / ↓', 'Pitch — climb / descend'],
  ['← → or A D', 'Bank to turn (mouse steers too)'], ['F', 'Flaps · 3 stages'],
  ['G', 'Landing gear'], ['SPACE', 'Drop the medicine crate'],
  ['C', 'Cockpit / chase camera'], ['B', 'Wheel brakes'],
  ['P / ESC', 'Pause'], ['R', 'Restart sortie'], ['M', 'Mute'], ['H', 'Pilot handbook'],
];
