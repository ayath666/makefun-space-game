// Keyboard and mouse input: one job, turning browser events into the
// control shape stepWorld reads. Arrow keys / WASD steer, E scans,
// Space brakes, Enter starts, R restarts, M mutes, P saves a screenshot.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    pressed: new Set(),
  };
  const codeOf = (event) => event.code;
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clickX = event.clientX - rect.left;
    input.mouse.clickY = event.clientY - rect.top;
    input.mouse.clicked = true;
  });
  return input;
}

/** Read the held keys as the control shape the world steps with. */
export function readControls(input) {
  const left = input.keys.has('ArrowLeft') || input.keys.has('KeyA');
  const right = input.keys.has('ArrowRight') || input.keys.has('KeyD');
  return {
    turn: (right ? 1 : 0) - (left ? 1 : 0),
    thrust: input.keys.has('ArrowUp') || input.keys.has('KeyW'),
    brake: input.keys.has('ArrowDown') || input.keys.has('KeyS') || input.keys.has('Space'),
    scan: input.keys.has('KeyE'),
  };
}

/** True once for a key pressed since the last frame, then cleared. */
export function wasPressed(input, code) {
  const hit = input.pressed.has(code);
  if (hit) input.pressed.delete(code);
  return hit;
}

/** Clear the one-shot pressed set at the end of a frame. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
