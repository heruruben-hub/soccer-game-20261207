// Keyboard and mouse state. Movement on WASD/arrows, the mouse aims
// passes and shots, and one-shot actions queue up for the main loop.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 900, y: 378, down: false },
    pressed: new Set(), // action names fired since the last frame
  };

  const KEY_ACTIONS = {
    KeyJ: 'pass', KeyZ: 'pass',
    KeyK: 'shoot', Space: 'shoot',
    KeyL: 'tackle', KeyX: 'tackle',
    KeyQ: 'switch', Tab: 'switch',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
    Enter: 'confirm',
    KeyR: 'rematch',
  };

  window.addEventListener('keydown', (e) => {
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat && KEY_ACTIONS[e.code]) input.pressed.add(KEY_ACTIONS[e.code]);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());

  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', (e) => {
    toGame(e);
    input.mouse.down = true;
    if (e.button === 0) input.pressed.add('clickPass');
    if (e.button === 2) input.pressed.add('tackle');
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.moveVector = () => {
    let x = 0, y = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  };
  input.sprinting = () => input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  input.shootHeld = () => input.keys.has('KeyK') || input.keys.has('Space');
  input.take = (action) => {
    const had = input.pressed.has(action);
    input.pressed.delete(action);
    return had;
  };
  input.clearPressed = () => input.pressed.clear();
  return input;
}
