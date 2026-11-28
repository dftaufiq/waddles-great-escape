// Waddles' Great Escape — the farmers and the dog.
// One file, one job: the hunters' brains. A farmer patrols his waypoints,
// gets suspicious when he half-sees the turkey, chases when he is sure,
// then searches the last-seen spot before giving up. Rex the dog hears
// noise, investigates, and barks the turkey's position to the farmers.
import { FARMER, DOG } from './config.js';
import { moveCircle, segmentBlocked, angleDiff, angleTo, dist } from './world-geo.js';

export function createFarmer(def, index) {
  const start = def.patrol[0];
  return {
    name: def.name,
    color: def.color,
    hat: def.hat,
    x: start.x,
    y: start.y,
    r: 24,
    facing: 0,
    patrol: def.patrol,
    patrolIndex: 1,
    patrolSpeed: def.patrolSpeed,
    chaseSpeed: def.chaseSpeed,
    coneLen: def.coneLen,
    coneHalf: def.coneHalf,
    state: 'patrol', // patrol | suspicious | chase | search
    detection: 0, // 0..100, fills while the turkey is visible
    lastSeen: null, // {x, y} where the turkey was last spotted
    loseSightT: 0,
    searchT: 0,
    searchAngle: 0,
    stuckT: 0,
    lastX: start.x,
    lastY: start.y,
    wobble: index * 1.7, // staggers the search look-around
  };
}

export function createDog(def) {
  if (!def) return null;
  const start = def.patrol[0];
  return {
    name: def.name,
    x: start.x,
    y: start.y,
    r: 16,
    facing: 0,
    patrol: def.patrol,
    patrolIndex: 1,
    state: 'patrol', // patrol | investigate | chase
    investigate: null,
    chaseT: 0,
    barkCd: 0,
    lastX: start.x,
    lastY: start.y,
    stuckT: 0,
  };
}

// Can this farmer see the turkey right now? Cone + range + line of sight,
// and never through a hide spot or a disguise (unless point-blank).
export function farmerSeesTurkey(farmer, turkey, world) {
  if (turkey.hidden || turkey.disguised) {
    // A disguise fails up close; a hide spot never fails.
    if (!turkey.hidden && turkey.disguised) {
      if (dist(farmer.x, farmer.y, turkey.x, turkey.y) > 52) return 0;
    } else {
      return 0;
    }
  }
  const d = dist(farmer.x, farmer.y, turkey.x, turkey.y);
  if (d > farmer.coneLen) return 0;
  const ang = angleTo(farmer.x, farmer.y, turkey.x, turkey.y);
  if (angleDiff(ang, farmer.facing) > farmer.coneHalf) return 0;
  if (segmentBlocked(farmer.x, farmer.y, turkey.x, turkey.y, world.level.walls)) return 0;
  return d;
}

function walkToward(body, tx, ty, speed, world, dt) {
  const d = dist(body.x, body.y, tx, ty);
  if (d < 4) return true; // arrived
  const step = Math.min(speed * dt, d);
  const dx = ((tx - body.x) / d) * step;
  const dy = ((ty - body.y) / d) * step;
  body.facing = Math.atan2(dy, dx);
  const moved = moveCircle(body, dx, dy, world.level.walls);
  body.x = moved.x;
  body.y = moved.y;
  return false;
}

export function updateFarmer(farmer, world, dt) {
  const turkey = world.turkey;
  const seen = farmerSeesTurkey(farmer, turkey, world);
  const noise = world.noise;

  if (seen > 0) {
    // The closer and louder the turkey, the faster certainty grows.
    let fill = seen < 120 ? FARMER.DETECT_FILL_CLOSE : seen < 190 ? FARMER.DETECT_FILL_MID : FARMER.DETECT_FILL_FAR;
    if (turkey.moving && !turkey.sneaking) fill *= 1.5;
    if (noise > 60) fill *= 1 + (noise - 60) / 100;
    farmer.detection = Math.min(100, farmer.detection + fill * dt);
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    farmer.loseSightT = 0;
    if (farmer.detection >= FARMER.DETECT_CHASE && farmer.state !== 'chase') {
      farmer.state = 'chase';
      world.onSpotted(farmer);
    } else if (farmer.detection >= FARMER.DETECT_SUSPICIOUS && farmer.state === 'patrol') {
      farmer.state = 'suspicious';
    }
  } else {
    farmer.detection = Math.max(0, farmer.detection - FARMER.DETECT_DECAY * dt);
    if (farmer.state === 'chase') {
      farmer.loseSightT += dt;
      if (farmer.loseSightT > FARMER.LOSE_SIGHT_SECONDS) {
        farmer.state = 'search';
        farmer.searchT = FARMER.SEARCH_SECONDS;
      }
    } else if (farmer.state === 'suspicious' && farmer.detection < FARMER.DETECT_SUSPICIOUS) {
      farmer.state = 'patrol';
    }
  }

  // A loud gobble nearby is investigated even without seeing the turkey.
  if (world.gobbleAt && farmer.state === 'patrol') {
    const gd = dist(farmer.x, farmer.y, world.gobbleAt.x, world.gobbleAt.y);
    if (gd < 330) {
      farmer.state = 'suspicious';
      farmer.lastSeen = { x: world.gobbleAt.x, y: world.gobbleAt.y };
      farmer.detection = Math.max(farmer.detection, 45);
    }
  }

  // Movement by state.
  if (farmer.state === 'patrol') {
    const wp = farmer.patrol[farmer.patrolIndex];
    if (walkToward(farmer, wp.x, wp.y, farmer.patrolSpeed, world, dt)) {
      farmer.patrolIndex = (farmer.patrolIndex + 1) % farmer.patrol.length;
    }
  } else if (farmer.state === 'suspicious') {
    if (farmer.lastSeen) {
      const arrived = walkToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, farmer.patrolSpeed * 1.35, world, dt);
      if (arrived) farmer.state = 'search';
      if (arrived) farmer.searchT = FARMER.SEARCH_SECONDS;
    }
  } else if (farmer.state === 'chase') {
    walkToward(farmer, turkey.x, turkey.y, farmer.chaseSpeed, world, dt);
  } else if (farmer.state === 'search') {
    farmer.searchT -= dt;
    // Look around the last-seen spot while searching.
    farmer.facing += Math.sin(world.time * 1.4 + farmer.wobble) * 1.8 * dt;
    if (farmer.searchT <= 0) {
      farmer.state = 'patrol';
      farmer.detection = 0;
    }
  }

  // Stuck check: if a farmer makes no progress while trying to walk (a
  // wall corner in his path), nudge him sideways around the obstacle.
  // Applies in every moving state — a patrol route that crosses a wall
  // corner must not freeze the farmer there forever.
  const movedDist = dist(farmer.x, farmer.y, farmer.lastX, farmer.lastY);
  const walking = farmer.state === 'patrol' || farmer.state === 'suspicious' || farmer.state === 'chase';
  if (walking && movedDist < 0.9) {
    farmer.stuckT += dt;
    if (farmer.stuckT > 1.2) {
      farmer.x += Math.cos(farmer.facing + Math.PI / 2) * 26;
      farmer.y += Math.sin(farmer.facing + Math.PI / 2) * 26;
      farmer.stuckT = 0;
    }
  } else {
    farmer.stuckT = 0;
  }
  farmer.lastX = farmer.x;
  farmer.lastY = farmer.y;
}

export function updateDog(dog, world, dt) {
  if (!dog) return;
  const turkey = world.turkey;
  const d = dist(dog.x, dog.y, turkey.x, turkey.y);
  if (dog.barkCd > 0) dog.barkCd -= dt;

  if (dog.state !== 'chase' && world.noise > DOG.HEAR_NOISE && !turkey.hidden) {
    dog.state = 'investigate';
    dog.investigate = { x: turkey.x, y: turkey.y };
  }
  if (dog.state === 'investigate' && d < 170 && !turkey.hidden && !turkey.disguised) {
    dog.state = 'chase';
    dog.chaseT = 4;
    world.onDogChase();
  }
  if (dog.state === 'chase') {
    dog.chaseT -= dt;
    walkToward(dog, turkey.x, turkey.y, DOG.CHASE_SPEED, world, dt);
    if (d < DOG.BARK_RANGE && dog.barkCd <= 0) {
      dog.barkCd = 2.5;
      // The bark gives the turkey away: farmers come to look.
      for (const f of world.farmers) {
        if (f.state === 'patrol' || f.state === 'suspicious') {
          f.state = 'suspicious';
          f.lastSeen = { x: turkey.x, y: turkey.y };
          f.detection = Math.max(f.detection, 55);
        }
      }
      world.onBark();
    }
    if (dog.chaseT <= 0 || d > 320) {
      dog.state = 'patrol';
      dog.investigate = null;
    }
  } else if (dog.state === 'investigate') {
    const target = dog.investigate || { x: dog.x, y: dog.y };
    if (walkToward(dog, target.x, target.y, DOG.PATROL_SPEED * 1.5, world, dt)) {
      dog.state = 'patrol';
      dog.investigate = null;
    }
  } else {
    const wp = dog.patrol[dog.patrolIndex];
    if (walkToward(dog, wp.x, wp.y, DOG.PATROL_SPEED, world, dt)) {
      dog.patrolIndex = (dog.patrolIndex + 1) % dog.patrol.length;
    }
  }
}
