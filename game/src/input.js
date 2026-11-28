// Waddles' Great Escape — keyboard and mouse input.
// One file, one job: turn raw DOM events into one clean input object the
// world reads every frame. The screenshot driver and the autopilot drive
// the same object, so a tested run is a real run.
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sneak: false, // Shift: walk quietly
    gobble: false, // Space, edge-triggered by the world
    disguise: false, // E, edge-triggered by the world
    pause: false, // P, edge-triggered by the world
    mute: false, // M, edge-triggered by the world
    restart: false, // R, edge-triggered by the world
    confirm: false, // Enter / Space on menus, edge-triggered
    mouseX: 0,
    mouseY: 0,
    clicked: false, // a mouse click happened, edge-triggered
    // Edge flags the world consumes once per press.
    _pressed: {},
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sneak',
  ShiftRight: 'sneak',
  Space: 'gobble',
  KeyE: 'disguise',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
  Enter: 'confirm',
};

export function attachInput(input, element) {
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  if (!isBrowser) return () => {};
  const onKeyDown = (event) => {
    const field = KEYMAP[event.code];
    if (!field) return;
    if (['up', 'down', 'left', 'right', 'gobble'].includes(field)) event.preventDefault();
    if (!event.repeat) input._pressed[field] = true;
    input[field] = true;
  };
  const onKeyUp = (event) => {
    const field = KEYMAP[event.code];
    if (!field) return;
    input[field] = false;
  };
  const onMouseMove = (event) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  };
  const onMouseDown = (event) => {
    onMouseMove(event);
    input.clicked = true;
    input._pressed.confirm = true;
  };
  const onBlur = () => {
    input.up = input.down = input.left = input.right = input.sneak = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  element.addEventListener('mousemove', onMouseMove);
  element.addEventListener('mousedown', onMouseDown);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    element.removeEventListener('mousemove', onMouseMove);
    element.removeEventListener('mousedown', onMouseDown);
  };
}

// True once for a single press, then consumed. Held keys do not retrigger.
export function pressed(input, field) {
  if (input._pressed[field]) {
    input._pressed[field] = false;
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (input.clicked) {
    input.clicked = false;
    return true;
  }
  return false;
}
