// Waddles' Great Escape — the room hazards.
// One file, one job: everything in a room that can hurt the turkey and is
// not a farmer — rolling pumpkins, pitchfork racks, hot oven tiles,
// swinging carving knives, slippery gravy. Each hazard updates itself and
// reports whether it touches the turkey this frame.
import { circleHitsRect, pointInRect, dist } from './world-geo.js';

export function createHazards(level) {
  return {
    pumpkins: (level.pumpkins || []).map((p) => ({
      ...p,
      x: p.x0 + (p.x1 - p.x0) * (p.phase || 0),
      dir: 1,
      r: 22,
    })),
    pitchforks: (level.pitchforks || []).map((p) => ({ ...p })),
    ovens: (level.ovens || []).map((o) => ({ ...o, t: o.phase || 0, hot: false })),
    knives: (level.knives || []).map((k) => ({ ...k, angle: 0 })),
    gravy: (level.gravy || []).map((g) => ({ ...g })),
  };
}

export function updateHazards(hazards, world, dt) {
  const turkey = world.turkey;
  const hits = [];

  for (const p of hazards.pumpkins) {
    p.x += p.dir * p.speed * dt;
    if (p.x > p.x1) { p.x = p.x1; p.dir = -1; }
    if (p.x < p.x0) { p.x = p.x0; p.dir = 1; }
    if (dist(turkey.x, turkey.y, p.x, p.y) < turkey.r + p.r - 6) hits.push('pumpkin');
  }

  for (const rack of hazards.pitchforks) {
    if (circleHitsRect(turkey.x, turkey.y, turkey.r - 4, rack)) hits.push('pitchfork');
  }

  for (const oven of hazards.ovens) {
    oven.t += dt;
    const cycle = oven.t % oven.period;
    oven.hot = cycle < oven.hotFor;
    if (oven.hot && circleHitsRect(turkey.x, turkey.y, turkey.r - 6, oven)) hits.push('oven');
  }

  for (const knife of hazards.knives) {
    knife.angle = Math.sin(world.time * knife.speed + knife.phase) * knife.arc;
    // The blade tip sweeps an arc; the whole blade is dangerous.
    const tipX = knife.px + Math.sin(knife.angle) * knife.len;
    const tipY = knife.py + Math.cos(knife.angle) * knife.len;
    if (dist(turkey.x, turkey.y, tipX, tipY) < turkey.r + 14) hits.push('knife');
    const midX = knife.px + Math.sin(knife.angle) * knife.len * 0.55;
    const midY = knife.py + Math.cos(knife.angle) * knife.len * 0.55;
    if (dist(turkey.x, turkey.y, midX, midY) < turkey.r + 10) hits.push('knife');
  }

  turkey.inGravy = false;
  for (const g of hazards.gravy) {
    const ex = (turkey.x - g.x) / g.rx;
    const ey = (turkey.y - g.y) / g.ry;
    if (ex * ex + ey * ey < 1) turkey.inGravy = true;
  }

  return hits;
}

// Where the knife blade is right now, for the renderer.
export function knifeBlade(knife) {
  return {
    tipX: knife.px + Math.sin(knife.angle) * knife.len,
    tipY: knife.py + Math.cos(knife.angle) * knife.len,
  };
}
