// Waddles' Great Escape — the game loop.
// One file, one job: wire the canvas, the input and the sound to the world,
// step the world at a fixed 60 Hz, and draw the room plus the HUD every
// frame. URL knobs for testing and screenshots: ?seed=7 picks the seed,
// ?level=2 starts in that room (0-based).
import { VIEW } from './config.js';
import { createInput, attachInput } from './input.js';
import { createSfx } from './audio.js';
import { createWorld, updateWorld } from './world.js';
import { drawGame } from './render.js';
import { drawHUD, drawTitleScreen, drawEndScreen } from './hud.js';

const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const seed = Number(params.get('seed') ?? 7) || 7;
const startLevel = Math.max(0, Math.min(3, Number(params.get('level') ?? 0) || 0));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const sfx = createSfx();
attachInput(input, canvas);

let world = createWorld(seed, startLevel);
world.best = loadBest();

function loadBest() {
  try {
    return Number(localStorage.getItem('waddles-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem('waddles-best', String(score));
  } catch {
    // Storage may be unavailable (hosted page, private mode): best score
    // is a nicety, never a requirement.
  }
}

function restartRun() {
  if (world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  world = createWorld(seed, startLevel);
  world.best = loadBest();
}

// Fixed-step loop: the world always steps in 1/60 s slices, so play is
// identical at any display refresh rate.
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = now - last;
  last = now;
  if (elapsed > 250) elapsed = 250; // tab was hidden: don't spiral
  acc += elapsed;
  while (acc >= STEP) {
    acc -= STEP;
    // Hover state for the title button.
    world._mouseX = input.mouseX;
    world._mouseY = input.mouseY;
    updateWorld(world, input, sfx, STEP / 1000);
    if (world.restartRequested) restartRun();
    // The world consumes edge flags; held keys stay held.
    input.clicked = false;
  }

  // Draw.
  ctx.clearRect(0, 0, VIEW.W, VIEW.H);
  if (world.phase === 'title') {
    drawTitleScreen(ctx, world);
  } else if (world.phase === 'caught' || world.phase === 'escaped') {
    drawGame(ctx, world);
    drawHUD(ctx, world);
    drawEndScreen(ctx, world, world.phase);
  } else {
    drawGame(ctx, world);
    drawHUD(ctx, world);
  }

  const status = document.getElementById('status');
  if (status) {
    const phaseText = world.phase === 'title' ? 'Title screen. Press Space to start.'
      : world.phase === 'playing' ? `Playing ${world.level.name}. Score ${world.score}.`
      : world.phase === 'escaped' ? `Escaped! Final score ${world.score}.`
      : world.phase === 'caught' ? 'Caught! Press R to run again.'
      : world.phase;
    if (status.textContent !== phaseText) status.textContent = phaseText;
  }
}

// The screenshot driver and the autopilot drive the real game through this.
window.__game = {
  get world() { return world; },
  input,
  sfx,
  restartRun,
};

requestAnimationFrame(frame);
