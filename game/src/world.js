// Waddles' Great Escape — the world.
// One file, one job: the game's state machine. It owns the run (score,
// lives, noise, feats), builds each room from levels.js, steps the turkey,
// the farmers, the dog and the hazards every frame, and decides when a
// room is cleared, when the turkey is caught, and when the escape is won.
import { SCORING, FEATS, TURKEY, VIEW } from './config.js';
import { LEVELS } from './levels.js';
import { makeRng } from './random.js';
import { createTurkey, updateTurkey } from './turkey.js';
import { createFarmer, createDog, updateFarmer, updateDog } from './farmer.js';
import { createHazards, updateHazards, knifeBlade } from './hazards.js';
import { circleHitsRect, pointInRect, dist } from './world-geo.js';
import { pressed } from './input.js';

export function createWorld(seed = 7, startLevel = 0) {
  const world = {
    seed,
    rng: makeRng(seed),
    phase: 'title', // title | playing | levelclear | caught | escaped | paused
    levelIndex: startLevel,
    level: LEVELS[startLevel],
    time: 0, // total run time (playing only)
    levelTime: 0,
    turkey: null,
    farmers: [],
    dog: null,
    hazards: null,
    corn: [],
    feathers: [],
    hat: null,
    score: 0,
    lives: SCORING.START_LIVES,
    noise: 0,
    gobbleAt: null,
    gobbleCd: 0,
    combo: 1,
    comboCount: 0,
    comboT: 0,
    feats: {},
    featLog: [],
    floaters: [],
    banner: null, // {title, sub, t, dur} — world frozen while it shows
    levelClearT: 0,
    graceT: 0,
    burnT: 0, // seconds standing on a hot oven tile
    best: 0,
    restartRequested: false,
    stats: {
      cornGot: 0,
      feathersGot: 0,
      caughtCount: 0,
      chasesThisLevel: 0,
      maxNoiseLevel: 0,
      disguiseUses: 0,
      dogChasesEscaped: 0,
      knifeCloseCalls: 0,
      spottedCount: 0,
    },
    _prevFarmerStates: [],
    _prevDogState: 'patrol',
  };
  loadLevel(world, startLevel, false);
  world.onSpotted = (farmer) => {
    // No floater here on purpose: the farmer already draws '!' + 'CHASING!'
    // over his head and the HUD pill flips to SPOTTED! — a third 'SPOTTED!'
    // floater at the same spot printed on top of both (cover screenshot R3).
    world.stats.spottedCount += 1;
    world.stats.chasesThisLevel += 1;
  };
  world.onBark = () => {
    addFloater(world, world.dog.x, world.dog.y - 40, 'WOOF! REX BARKED', '#ffb03d');
  };
  world.onDogChase = () => {
    addFloater(world, world.dog.x, world.dog.y - 40, 'REX IS ON YOU!', '#ff5a4d');
  };
  return world;
}

function loadLevel(world, index, keepHat) {
  const def = LEVELS[index];
  world.levelIndex = index;
  world.level = def;
  world.levelTime = 0;
  world.turkey = createTurkey(def.spawn, keepHat);
  world.farmers = def.farmers.map((f, i) => createFarmer(f, i));
  world.dog = createDog(def.dog);
  world.hazards = createHazards(def);
  world.corn = def.corn.map((c) => ({ ...c, got: false }));
  world.feathers = def.feathers.map((f) => ({ ...f, got: false }));
  world.hat = { ...def.hat, got: false };
  world.noise = 0;
  world.gobbleAt = null;
  world.gobbleCd = 0;
  world.combo = 1;
  world.comboCount = 0;
  world.comboT = 0;
  world.burnT = 0;
  world.graceT = 1.2;
  world.stats.chasesThisLevel = 0;
  world.stats.maxNoiseLevel = 0;
  world._prevFarmerStates = world.farmers.map((f) => f.state);
  world._prevDogState = world.dog ? world.dog.state : 'patrol';
  world.banner = { title: def.name, sub: def.sub, t: 0, dur: 2.2 };
}

export function addFloater(world, x, y, text, color = '#ffffff') {
  // Stagger: floaters used to sit frozen on the same spot for 1.5 s, so two
  // events in one second (corn + knife, feat + hurt) printed on top of each
  // other (kitchen screenshot R3). Push a new floater up when it would land
  // on a live one.
  let yy = y;
  for (let n = 0; n < 3; n += 1) {
    const clash = world.floaters.some((f) => Math.abs(f.x - x) < 80 && Math.abs(f.y - yy) < 26);
    if (!clash) break;
    yy -= 24;
  }
  world.floaters.push({ x, y: yy, text, color, t: 0 });
  if (world.floaters.length > 14) world.floaters.shift();
}

export function earnFeat(world, id) {
  if (world.feats[id]) return;
  const feat = FEATS.find((f) => f.id === id);
  if (!feat) return;
  world.feats[id] = true;
  world.featLog.push({ id, name: feat.name });
  world.score += SCORING.FEAT;
  addFloater(world, world.turkey.x, world.turkey.y - 58, `FEAT! ${feat.name} +${SCORING.FEAT}`, '#ffd23d');
}

export function gateOpen(world) {
  return world.corn.every((c) => c.got);
}

function inHideSpot(world, x, y) {
  return world.level.hides.some((h) => pointInRect(x, y, h));
}

function addScore(world, base, x, y, label) {
  const mult = Math.min(Math.max(world.comboCount, 1), SCORING.COMBO_MAX);
  const pts = base * mult;
  world.score += pts;
  addFloater(world, x, y - 24, `+${pts}${mult > 1 ? `  COMBO ×${mult}` : ''} ${label}`, '#ffd23d');
}

export function updateWorld(world, input, sfx, dt) {
  if (world.phase === 'title') {
    // Space starts the game too (the button says "or press SPACE").
    if (pressed(input, 'confirm') || pressed(input, 'gobble') || (input.clicked && input.mouseX > 560 && input.mouseX < 920 && input.mouseY > 430 && input.mouseY < 500)) {
      input.clicked = false;
      world.phase = 'playing';
      loadLevel(world, world.levelIndex, false);
      sfx.click();
    }
    return;
  }
  if (world.phase === 'caught' || world.phase === 'escaped') {
    if (pressed(input, 'confirm') || pressed(input, 'gobble') || pressed(input, 'restart') || input.clicked) {
      input.clicked = false;
      world.restartRequested = true;
    }
    return;
  }
  if (world.phase === 'paused') {
    if (pressed(input, 'pause') || pressed(input, 'confirm')) world.phase = 'playing';
    if (pressed(input, 'restart')) world.restartRequested = true;
    return;
  }
  if (world.phase === 'levelclear') {
    world.levelClearT -= dt;
    for (const f of world.floaters) f.t += dt;
    if (world.levelClearT <= 0) {
      if (world.levelIndex + 1 >= LEVELS.length) {
        world.phase = 'escaped';
        sfx.fanfare();
        if (world.lives === 1) earnFeat(world, 'lucky');
        if (world.stats.caughtCount === 0) earnFeat(world, 'perfect');
        if (world.stats.cornGot >= 12) earnFeat(world, 'corn');
      } else {
        const hatKept = world.turkey.hat;
        loadLevel(world, world.levelIndex + 1, hatKept);
        world.phase = 'playing';
      }
    }
    return;
  }

  // --- playing ---
  if (pressed(input, 'pause')) { world.phase = 'paused'; return; }
  if (pressed(input, 'mute')) { sfx.muted = !sfx.muted; }
  if (pressed(input, 'restart')) { world.restartRequested = true; return; }

  // The level banner freezes the world for its first moments.
  if (world.banner) {
    world.banner.t += dt;
    if (world.banner.t >= world.banner.dur) world.banner = null;
    return;
  }

  world.time += dt;
  world.levelTime += dt;
  if (world.graceT > 0) world.graceT -= dt;
  if (world.gobbleCd > 0) world.gobbleCd -= dt;
  if (world.gobbleAt) {
    world.gobbleAt.t -= dt;
    if (world.gobbleAt.t <= 0) world.gobbleAt = null;
  }
  if (world.comboT > 0) {
    world.comboT -= dt;
    if (world.comboT <= 0) { world.comboCount = 0; world.combo = 1; }
  }

  // Gobble: a loud lure. Farmers nearby come to look; Rex hears it too.
  if (pressed(input, 'gobble') && world.gobbleCd <= 0 && !world.turkey.disguised) {
    world.gobbleCd = TURKEY.GOBBLE_COOLDOWN;
    world.noise = Math.min(100, world.noise + TURKEY.NOISE_GOBBLE);
    world.gobbleAt = { x: world.turkey.x, y: world.turkey.y, t: 1.4 };
    addFloater(world, world.turkey.x, world.turkey.y - 48, 'GOBBLE!', '#ffffff');
    sfx.gobble();
  }

  // Straw disguise: only with the hat, only on cooldown, 6 seconds.
  if (pressed(input, 'disguise') && world.turkey.hat && world.turkey.disguiseCd <= 0 && !world.turkey.disguised) {
    world.turkey.disguised = true;
    world.turkey.disguiseT = TURKEY.DISGUISE_SECONDS;
    world.turkey.disguiseCd = TURKEY.DISGUISE_COOLDOWN;
    world.turkey.disguiseUses += 1;
    world.stats.disguiseUses += 1;
    addFloater(world, world.turkey.x, world.turkey.y - 48, 'STRAW DISGUISE!', '#ffd23d');
    sfx.disguise();
    if (world.stats.disguiseUses >= 3) earnFeat(world, 'hat');
  }

  const turkey = world.turkey;
  updateTurkey(turkey, input, world, dt);

  // Noise: running is loud, sneaking is quiet, standing still lets it fade.
  if (turkey.moving) {
    const target = turkey.sneaking ? TURKEY.NOISE_TARGET_SNEAK : TURKEY.NOISE_TARGET_WALK;
    const diff = target - world.noise;
    world.noise += Math.sign(diff) * Math.min(Math.abs(diff), TURKEY.NOISE_APPROACH * dt);
  } else {
    world.noise -= TURKEY.NOISE_DECAY * dt;
  }
  world.noise = Math.max(0, Math.min(100, world.noise));
  world.stats.maxNoiseLevel = Math.max(world.stats.maxNoiseLevel, world.noise);

  turkey.hidden = inHideSpot(world, turkey.x, turkey.y);

  for (const farmer of world.farmers) updateFarmer(farmer, world, dt);
  updateDog(world.dog, world, dt);

  // Chase-end feats: a chase that breaks off close by is a CLOSE CALL;
  // escaping Rex's chase is DOG DODGER.
  world.farmers.forEach((farmer, i) => {
    const prev = world._prevFarmerStates[i];
    if (prev === 'chase' && farmer.state === 'search') {
      if (dist(farmer.x, farmer.y, turkey.x, turkey.y) < 120) earnFeat(world, 'close');
    }
    world._prevFarmerStates[i] = farmer.state;
  });
  if (world.dog) {
    if (world._prevDogState === 'chase' && world.dog.state !== 'chase') earnFeat(world, 'dog');
    world._prevDogState = world.dog.state;
  }

  // Knife close call: pass within 60 px of a swinging blade and live.
  for (const knife of world.hazards.knives) {
    const tip = knifeBlade(knife);
    if (dist(turkey.x, turkey.y, tip.tipX, tip.tipY) < 60) {
      if (!knife._near) { knife._near = true; earnFeat(world, 'knife'); }
    } else if (dist(turkey.x, turkey.y, tip.tipX, tip.tipY) > 90) {
      knife._near = false;
    }
  }

  // Hazards.
  const hits = updateHazards(world.hazards, world, dt);
  // Hot oven tiles burn slowly: half a second of warning before the hurt.
  const onHotOven = world.hazards.ovens.some(
    (o) => o.hot && circleHitsRect(turkey.x, turkey.y, turkey.r - 6, o),
  );
  if (onHotOven) {
    world.burnT += dt;
    if (world.burnT > 0.5) {
      world.burnT = 0;
      hurtTurkey(world, sfx, 'the oven');
    }
  } else {
    if (world.burnT > 0.25) earnFeat(world, 'hot');
    world.burnT = 0;
  }
  if (hits.includes('pumpkin')) hurtTurkey(world, sfx, 'a rolling pumpkin');
  if (hits.includes('pitchfork')) hurtTurkey(world, sfx, 'the pitchforks');
  if (hits.includes('knife')) hurtTurkey(world, sfx, 'the carving knife');

  // Pickups.
  for (const c of world.corn) {
    if (!c.got && dist(turkey.x, turkey.y, c.x, c.y) < 36) {
      c.got = true;
      world.stats.cornGot += 1;
      bumpCombo(world);
      addScore(world, SCORING.CORN, c.x, c.y, 'GOLDEN CORN');
      sfx.corn();
      if (gateOpen(world)) addFloater(world, world.level.gate.x + 24, world.level.gate.y - 14, 'GATE OPEN!', '#7dff6a');
    }
  }
  for (const f of world.feathers) {
    if (!f.got && dist(turkey.x, turkey.y, f.x, f.y) < 30) {
      f.got = true;
      world.stats.feathersGot += 1;
      bumpCombo(world);
      addScore(world, SCORING.FEATHER, f.x, f.y, 'FEATHER');
      sfx.pickup();
      if (world.feathers.every((x) => x.got)) earnFeat(world, 'feather');
    }
  }
  if (!world.hat.got && dist(turkey.x, turkey.y, world.hat.x, world.hat.y) < 34) {
    world.hat.got = true;
    turkey.hat = true;
    addFloater(world, world.hat.x, world.hat.y - 24, 'STRAW HAT! Press E to disguise', '#ffd23d');
    sfx.pickup();
  }

  // Caught? A chasing farmer (or Rex) touches the turkey.
  if (world.graceT <= 0 && turkey.invulnT <= 0 && !turkey.hidden && !turkey.disguised) {
    const catcher = world.farmers.find(
      (f) => f.state === 'chase' && dist(f.x, f.y, turkey.x, turkey.y) < 30,
    );
    const dogCatch = world.dog && world.dog.state === 'chase'
      && dist(world.dog.x, world.dog.y, turkey.x, turkey.y) < 28;
    if (catcher) catchTurkey(world, sfx, catcher.name);
    else if (dogCatch) catchTurkey(world, sfx, 'REX');
  }

  // Gate: all corn, touch the gate, room cleared.
  if (gateOpen(world) && circleHitsRect(turkey.x, turkey.y, turkey.r - 4, world.level.gate)) {
    const timeBonus = Math.max(SCORING.LEVEL_TIME_FLOOR, SCORING.LEVEL_TIME_BONUS - Math.round(world.levelTime * 4));
    world.score += SCORING.LEVEL_BASE + timeBonus;
    addFloater(world, turkey.x, turkey.y - 48, `ROOM CLEAR! +${SCORING.LEVEL_BASE + timeBonus}`, '#7dff6a');
    if (world.stats.chasesThisLevel === 0) earnFeat(world, 'ghost');
    if (world.stats.maxNoiseLevel <= 40) earnFeat(world, 'silent');
    if (world.levelTime < 60) earnFeat(world, 'speedy');
    sfx.levelClear();
    world.phase = 'levelclear';
    world.levelClearT = 2.6;
    return;
  }

  // Floaters rise and fade.
  for (const f of world.floaters) {
    f.t += dt;
    f.y -= 22 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.t < 1.5);
}

function bumpCombo(world) {
  if (world.comboT > 0) world.comboCount += 1;
  else world.comboCount = 1;
  world.comboT = SCORING.COMBO_WINDOW;
  world.combo = Math.min(world.comboCount, SCORING.COMBO_MAX);
}

function hurtTurkey(world, sfx, source) {
  const turkey = world.turkey;
  if (turkey.invulnT > 0 || world.phase !== 'playing') return;
  world.lives -= 1;
  turkey.invulnT = TURKEY.INVULN_SECONDS;
  addFloater(world, turkey.x, turkey.y - 48, `OUCH! ${source} −1 LIFE`, '#ff5a4d');
  sfx.hurt();
  if (world.lives <= 0) {
    world.phase = 'caught';
    world.caughtBy = source.toUpperCase();
    sfx.caught();
  }
}

function catchTurkey(world, sfx, catcherName) {
  const turkey = world.turkey;
  world.lives -= 1;
  world.stats.caughtCount += 1;
  sfx.caught();
  if (world.lives <= 0) {
    world.phase = 'caught';
    world.caughtBy = catcherName;
    return;
  }
  // Caught, but lives remain: back to the spawn, farmers reset to patrol.
  turkey.x = world.level.spawn.x;
  turkey.y = world.level.spawn.y;
  turkey.invulnT = TURKEY.INVULN_SECONDS;
  turkey.disguised = false;
  for (const farmer of world.farmers) {
    farmer.state = 'patrol';
    farmer.detection = 0;
    farmer.lastSeen = null;
    const start = farmer.patrol[0];
    farmer.x = start.x;
    farmer.y = start.y;
    farmer.patrolIndex = 1;
  }
  if (world.dog) {
    world.dog.state = 'patrol';
    const start = world.dog.patrol[0];
    world.dog.x = start.x;
    world.dog.y = start.y;
    world.dog.patrolIndex = 1;
  }
  world.banner = { title: `CAUGHT BY ${catcherName}!`, sub: `${world.lives} ${world.lives === 1 ? 'LIFE' : 'LIVES'} LEFT — RUN!`, t: 0, dur: 1.6 };
}

export function levelStatus(world) {
  const cornGot = world.corn.filter((c) => c.got).length;
  const feathersGot = world.feathers.filter((f) => f.got).length;
  const chaser = world.farmers.find((f) => f.state === 'chase');
  const dogChasing = world.dog && world.dog.state === 'chase';
  let status = 'UNSEEN';
  let statusColor = '#7dff6a';
  if (chaser || dogChasing) { status = 'SPOTTED!'; statusColor = '#ff5a4d'; }
  else if (world.farmers.some((f) => f.state === 'suspicious' || f.state === 'search')) { status = 'SEARCHING'; statusColor = '#ffb03d'; }
  else if (world.turkey.hidden) { status = 'HIDDEN'; statusColor = '#8fd0ff'; }
  else if (world.turkey.disguised) { status = 'DISGUISED'; statusColor = '#ffd23d'; }
  return { cornGot, feathersGot, status, statusColor, chaser: chaser || null, dogChasing };
}
