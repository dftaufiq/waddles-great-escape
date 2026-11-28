// Waddles' Great Escape — collision geometry helpers.
// One file, one job: the small math the world, the turkey, the farmers and
// the hazards all share. No drawing, no game rules, just shapes.
export function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Move a circle by (dx, dy), sliding along walls instead of sticking.
// Returns the new position; walls are axis-aligned rectangles.
export function moveCircle(body, dx, dy, walls) {
  let { x, y } = body;
  const r = body.r;
  const nx = x + dx;
  let blocked = false;
  for (const w of walls) {
    if (circleHitsRect(nx, y, r, w)) { blocked = true; break; }
  }
  if (!blocked) x = nx;
  const ny = y + dy;
  blocked = false;
  for (const w of walls) {
    if (circleHitsRect(x, ny, r, w)) { blocked = true; break; }
  }
  if (!blocked) y = ny;
  return { x, y };
}

// Does the segment (x1,y1)-(x2,y2) cross any wall? Used for line of sight.
export function segmentBlocked(x1, y1, x2, y2, walls) {
  for (const w of walls) {
    if (segmentHitsRect(x1, y1, x2, y2, w)) return true;
  }
  return false;
}

function segmentHitsRect(x1, y1, x2, y2, rect) {
  // Slab test: the segment enters the rectangle's x-range and y-range
  // at overlapping parameter values.
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;
  const axes = [
    [x1, dx, rect.x, rect.x + rect.w],
    [y1, dy, rect.y, rect.y + rect.h],
  ];
  for (const [p, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return false;
    } else {
      let t1 = (lo - p) / d;
      let t2 = (hi - p) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }
  }
  return true;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Smallest absolute difference between two angles, in radians.
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}
