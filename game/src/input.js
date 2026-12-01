// Keyboard and mouse input for SUNPATCH: held keys for walking, pressed-key
// events for tools, and pointer clicks translated into canvas coordinates.

export const KEYS = {
  up: ['ArrowUp', 'w', 'W'],
  down: ['ArrowDown', 's', 'S'],
  left: ['ArrowLeft', 'a', 'A'],
  right: ['ArrowRight', 'd', 'D'],
  use: [' ', 'Enter'],
  toolSeeds: ['1'],
  toolCan: ['2'],
  toolHands: ['3'],
  cycleSeed: ['q', 'Q', 'e', 'E'],
  market: ['m', 'M'],
  sleep: ['n', 'N'],
  help: ['h', 'H'],
  sound: ['u', 'U'],
  close: ['Escape'],
};

/** Creates the input state and wires it to the canvas and window. */
export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: [],
    // Clicks queue up: fast successive clicks must each reach the game, not
    // overwrite each other between frames.
    mouse: { x: 0, y: 0, clicks: [] },
  };

  function keyName(event) {
    return event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.push(key);
    input.held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.clicks.push({ x: p.x, y: p.y });
  });

  return input;
}

/** True while any key in `names` is held down. */
export function heldAny(input, names) {
  return names.some((n) => input.held.has(n));
}

/** True if `key` was pressed since the last call to `endFrame`. */
export function pressed(input, key) {
  return input.pressed.includes(key);
}

/** True if `key` was pressed, and consume that press so it fires once. */
export function consumePress(input, key) {
  const index = input.pressed.indexOf(key);
  if (index === -1) return false;
  input.pressed.splice(index, 1);
  return true;
}

/** True if any of `names` was pressed, consuming the first match. */
export function consumeAny(input, names) {
  for (const name of names) {
    if (consumePress(input, name)) return name;
  }
  return null;
}

/** Clears per-frame events: call once at the end of every game step. Queued
 * clicks are kept: they are consumed one per frame by consumeClick. */
export function endFrame(input) {
  input.pressed.length = 0;
}

/** The oldest queued click, or null when the queue is empty. */
export function consumeClick(input) {
  return input.mouse.clicks.shift() ?? null;
}
