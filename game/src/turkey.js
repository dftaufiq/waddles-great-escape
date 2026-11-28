// Waddles' Great Escape — the turkey.
// One file, one job: Waddles' own state and movement. The world decides
// what the turkey touches; this file decides how the turkey moves.
import { TURKEY, VIEW } from './config.js';
import { moveCircle } from './world-geo.js';

export function createTurkey(spawn, hatKept) {
  return {
    x: spawn.x,
    y: spawn.y,
    r: TURKEY.R,
    facing: 0, // radians, for the renderer's waddle
    moving: false,
    sneaking: false,
    speed: 0,
    hidden: false, // inside a hide spot right now
    inGravy: false,
    hat: hatKept, // straw hat carried over from an earlier room
    disguised: false,
    disguiseT: 0, // seconds of disguise left
    disguiseCd: 0, // seconds until the disguise can be used again
    disguiseUses: 0,
    invulnT: 0, // seconds of grace after losing a life
    bobPhase: 0, // walk-cycle phase for the waddle animation
  };
}

export function updateTurkey(turkey, input, world, dt) {
  const sneak = !!input.sneak;
  turkey.sneaking = sneak;
  let speed = sneak ? TURKEY.SNEAK_SPEED : TURKEY.WALK_SPEED;
  if (turkey.inGravy) speed *= 1.35; // gravy: you slide faster, steer worse
  if (turkey.disguised) speed *= 0.55; // a hay-bale turkey waddles slowly

  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  turkey.moving = len > 0;
  if (len > 0) {
    dx /= len;
    dy /= len;
    turkey.facing = Math.atan2(dy, dx);
    turkey.bobPhase += dt * (sneak ? 7 : 11);
    turkey.speed = speed;
  } else {
    turkey.speed = 0;
  }

  const step = speed * dt;
  const moved = moveCircle(turkey, dx * step, dy * step, world.level.walls);
  turkey.x = moved.x;
  turkey.y = moved.y;
  // The arena walls are the playfield edge.
  turkey.x = Math.max(turkey.r + 2, Math.min(VIEW.ARENA_W - turkey.r - 2, turkey.x));
  turkey.y = Math.max(turkey.r + 2, Math.min(VIEW.ARENA_H - turkey.r - 2, turkey.y));

  if (turkey.invulnT > 0) turkey.invulnT -= dt;
  if (turkey.disguiseCd > 0) turkey.disguiseCd -= dt;
  if (turkey.disguised) {
    turkey.disguiseT -= dt;
    if (turkey.disguiseT <= 0) turkey.disguised = false;
  }
}
