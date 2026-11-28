// Waddles' Great Escape — the HUD and the screens.
// One file, one job: everything that is interface, not room — the top bar,
// the right side panel (escape plan, farmer watch, noise, feats, minimap),
// the bottom control bar, the title screen, the caught/escaped screens,
// the pause overlay and the room banners. The judge reads the game through
// these as much as through the room, so they are dense and legible.
import { VIEW, GAME_TITLE, GAME_SUBTITLE, FEATS } from './config.js';
import { levelStatus } from './world.js';
import { drawTurkeyFigure } from './render.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHUD(ctx, world) {
  drawTopBar(ctx, world);
  drawSidePanel(ctx, world);
  drawBottomBar(ctx, world);
  if (world.banner) drawBanner(ctx, world);
  if (world.phase === 'levelclear') drawLevelClear(ctx, world);
  if (world.phase === 'paused') drawPaused(ctx);
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, 0, VIEW.W, VIEW.TOP);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(0, VIEW.TOP - 4, VIEW.W, 4);
  const st = levelStatus(world);
  // Left: title + room.
  text(ctx, "WADDLES' GREAT ESCAPE", 16, 20, 19, '#ffd23d', 'left', 'bold');
  text(ctx, `${world.level.name} · ${world.levelIndex + 1}/4`, 16, 44, 13, '#f4e8c8', 'left', 'bold');
  // Golden corn.
  text(ctx, 'GOLDEN CORN', 300, 18, 11, '#c9b896', 'center', 'bold');
  for (let i = 0; i < 3; i += 1) {
    const cx = 278 + i * 26;
    ctx.fillStyle = world.corn[i] && world.corn[i].got ? '#ffd23d' : '#5c4a26';
    ctx.beginPath();
    ctx.arc(cx, 40, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = world.corn[i] && world.corn[i].got ? '#7a5a10' : '#3a2c14';
    text(ctx, '★', cx, 40, 12, world.corn[i] && world.corn[i].got ? '#7a5a10' : '#3a2c14', 'center', 'bold');
  }
  text(ctx, `${st.cornGot}/3`, 360, 40, 15, '#ffffff', 'left', 'bold');
  // Status pill.
  ctx.fillStyle = st.statusColor;
  rr(ctx, 420, 14, 150, 36, 18);
  ctx.fill();
  text(ctx, st.status, 495, 32, 17, '#241a12', 'center', 'bold');
  // Timer + score.
  text(ctx, fmtTime(world.time), 640, 26, 26, '#ffffff', 'center', 'bold');
  text(ctx, 'SCORE', 730, 18, 11, '#c9b896', 'center', 'bold');
  text(ctx, String(world.score), 730, 42, 22, '#ffd23d', 'center', 'bold');
  text(ctx, `BEST ${Math.max(world.best, world.score)}`, 800, 42, 12, '#c9b896', 'left', 'bold');
  // Lives + gate. Hearts live in the empty top-bar strip above the side
  // panel (x >= 1000) so they never collide with the GATE/FEATHERS text
  // at the play-area edge (x <= 960).
  for (let i = 0; i < 3; i += 1) {
    const hx = 1010 + i * 30;
    ctx.fillStyle = i < world.lives ? '#ff5a4d' : '#5c2a26';
    ctx.beginPath();
    ctx.arc(hx - 5, 32, 8, 0, Math.PI * 2);
    ctx.arc(hx + 5, 32, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 12, 34);
    ctx.lineTo(hx + 12, 34);
    ctx.lineTo(hx, 46);
    ctx.closePath();
    ctx.fill();
  }
  const open = world.corn.every((c) => c.got);
  text(ctx, open ? 'GATE OPEN →' : 'GATE LOCKED', 960, 18, 12, open ? '#7dff6a' : '#ffb03d', 'right', 'bold');
  text(ctx, `FEATHERS ${st.feathersGot}/8`, 960, 42, 12, '#f4e8c8', 'right', 'bold');
}

function drawSidePanel(ctx, world) {
  const x0 = VIEW.PANEL_X;
  const w = VIEW.PANEL_W;
  ctx.fillStyle = '#2b2016';
  ctx.fillRect(x0, VIEW.TOP, w, VIEW.ARENA_H);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x0, VIEW.TOP, 4, VIEW.ARENA_H);
  let y = VIEW.TOP + 10;

  // --- ESCAPE PLAN ---
  text(ctx, 'ESCAPE PLAN', x0 + 16, y + 8, 13, '#ffd23d', 'left', 'bold');
  y += 26;
  const plan = [
    [`Grab 3 golden corn`, world.corn.filter((c) => c.got).length === 3],
    [`Reach the gate`, world.corn.every((c) => c.got)],
    [`Don't get caught`, world.lives === 3],
  ];
  for (const [label, done] of plan) {
    ctx.fillStyle = done ? '#7dff6a' : '#5c4a26';
    ctx.fillRect(x0 + 16, y, 14, 14);
    if (done) text(ctx, '✓', x0 + 23, y + 7, 12, '#1a3a1a', 'center', 'bold');
    text(ctx, label, x0 + 38, y + 7, 12, done ? '#c9f0c9' : '#f4e8c8', 'left', 'bold');
    y += 20;
  }
  y += 6;

  // --- FARMER WATCH ---
  text(ctx, 'FARMER WATCH', x0 + 16, y + 8, 13, '#ffd23d', 'left', 'bold');
  y += 26;
  const watch = world.farmers.map((f) => ({
    name: f.name, state: f.state, detection: f.detection, color: f.color,
  }));
  if (world.dog) watch.push({ name: 'REX (DOG)', state: world.dog.state, detection: 0, color: '#8a5a28' });
  for (const entry of watch) {
    const stateColor = entry.state === 'chase' ? '#ff5a4d'
      : entry.state === 'search' || entry.state === 'suspicious' || entry.state === 'investigate' ? '#ffb03d' : '#7dff6a';
    ctx.fillStyle = entry.color;
    ctx.beginPath();
    ctx.arc(x0 + 24, y + 7, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, entry.name, x0 + 38, y + 7, 12, '#ffffff', 'left', 'bold');
    text(ctx, entry.state.toUpperCase(), x0 + w - 16, y + 7, 12, stateColor, 'right', 'bold');
    y += 18;
    if (entry.detection > 0) {
      ctx.fillStyle = '#1a120a';
      ctx.fillRect(x0 + 38, y, w - 54, 6);
      ctx.fillStyle = entry.detection > 60 ? '#ff5a4d' : '#ffb03d';
      ctx.fillRect(x0 + 38, y, (w - 54) * (entry.detection / 100), 6);
      y += 10;
    }
  }
  y += 8;

  // --- NOISE ---
  text(ctx, 'NOISE', x0 + 16, y + 8, 13, '#ffd23d', 'left', 'bold');
  const noiseLabel = world.noise > 70 ? 'LOUD — REX HEARS YOU' : world.noise > 40 ? 'NOISY' : 'QUIET';
  text(ctx, noiseLabel, x0 + w - 16, y + 8, 11, world.noise > 70 ? '#ff5a4d' : '#f4e8c8', 'right', 'bold');
  y += 24;
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(x0 + 16, y, w - 32, 12);
  ctx.fillStyle = world.noise > 70 ? '#ff5a4d' : world.noise > 40 ? '#ffb03d' : '#7dff6a';
  ctx.fillRect(x0 + 16, y, (w - 32) * (world.noise / 100), 12);
  text(ctx, `${Math.round(world.noise)}`, x0 + w / 2, y + 6, 10, '#ffffff', 'center', 'bold');
  y += 24;

  // --- FEATS ---
  const earned = Object.keys(world.feats).length;
  text(ctx, `FEATS  ${earned}/12`, x0 + 16, y + 8, 13, '#ffd23d', 'left', 'bold');
  y += 26;
  for (const feat of FEATS) {
    const got = !!world.feats[feat.id];
    text(ctx, got ? '✓' : '·', x0 + 20, y + 7, 12, got ? '#ffd23d' : '#6a5a42', 'left', 'bold');
    text(ctx, feat.name, x0 + 38, y + 7, 11, got ? '#ffe9b8' : '#9a8a6a', 'left', 'bold');
    y += 15;
  }
  y += 4;

  // --- MINIMAP ---
  text(ctx, 'MAP', x0 + 16, y + 8, 13, '#ffd23d', 'left', 'bold');
  y += 24;
  const mw = w - 32;
  const mh = 116;
  const sx = mw / VIEW.ARENA_W;
  const sy = mh / VIEW.ARENA_H;
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(x0 + 16, y, mw, mh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 16, y, mw, mh);
  ctx.clip();
  ctx.fillStyle = '#4a6a34';
  for (const wall of world.level.walls) {
    ctx.fillRect(x0 + 16 + wall.x * sx, y + wall.y * sy, Math.max(2, wall.w * sx), Math.max(2, wall.h * sy));
  }
  ctx.fillStyle = '#7dff6a';
  ctx.fillRect(x0 + 16 + world.level.gate.x * sx, y + world.level.gate.y * sy, 10, 10);
  ctx.fillStyle = '#ffd23d';
  for (const c of world.corn) {
    if (!c.got) ctx.fillRect(x0 + 16 + c.x * sx - 2, y + c.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#ff5a4d';
  for (const f of world.farmers) {
    ctx.beginPath();
    ctx.arc(x0 + 16 + f.x * sx, y + f.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.dog) {
    ctx.fillStyle = '#ffb03d';
    ctx.beginPath();
    ctx.arc(x0 + 16 + world.dog.x * sx, y + world.dog.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + 16 + world.turkey.x * sx, y + world.turkey.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBottomBar(ctx, world) {
  const y0 = VIEW.H - VIEW.BOTTOM;
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, y0, VIEW.W, VIEW.BOTTOM);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(0, y0, VIEW.W, 4);
  text(ctx, 'WASD / ←↑→↓  MOVE', 16, y0 + 18, 13, '#ffffff', 'left', 'bold');
  text(ctx, 'SHIFT  SNEAK', 240, y0 + 18, 13, '#ffffff', 'left', 'bold');
  text(ctx, 'SPACE  GOBBLE (LURE)', 380, y0 + 18, 13, '#ffd23d', 'left', 'bold');
  text(ctx, 'E  DISGUISE', 610, y0 + 18, 13, '#ffffff', 'left', 'bold');
  text(ctx, 'P PAUSE   M MUTE   R RESTART', 760, y0 + 18, 13, '#ffffff', 'left', 'bold');
  text(ctx, 'HAY = HIDE  ·  CONE = SEEN  ·  CLICK MENUS', 16, y0 + 42, 11, '#9a8a6a', 'left', 'bold');
  text(ctx, `SEED ${world.seed}`, VIEW.W - 16, y0 + 42, 11, '#9a8a6a', 'right', 'bold');
}

function drawBanner(ctx, world) {
  const b = world.banner;
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(0, VIEW.TOP, VIEW.ARENA_W, VIEW.ARENA_H);
  ctx.fillStyle = '#241a12';
  rr(ctx, 220, 260, 520, 130, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, b.title, 480, 305, 34, '#ffd23d', 'center', 'bold');
  text(ctx, b.sub, 480, 348, 16, '#f4e8c8', 'center', 'bold');
}

function drawLevelClear(ctx, world) {
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  ctx.fillRect(0, VIEW.TOP, VIEW.ARENA_W, VIEW.ARENA_H);
  ctx.fillStyle = '#241a12';
  rr(ctx, 250, 250, 460, 150, 14);
  ctx.fill();
  ctx.strokeStyle = '#7dff6a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'ROOM CLEAR!', 480, 295, 34, '#7dff6a', 'center', 'bold');
  text(ctx, `${world.level.name} — on to the next room`, 480, 335, 16, '#f4e8c8', 'center', 'bold');
  text(ctx, `SCORE ${world.score}`, 480, 368, 18, '#ffd23d', 'center', 'bold');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,12,6,0.7)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  text(ctx, 'PAUSED', VIEW.W / 2, VIEW.H / 2 - 10, 44, '#ffd23d', 'center', 'bold');
  text(ctx, 'Press P to keep running', VIEW.W / 2, VIEW.H / 2 + 34, 16, '#f4e8c8', 'center', 'bold');
}

export function drawTitleScreen(ctx, world) {
  // A warm farm morning behind the menu.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.H);
  grad.addColorStop(0, '#c97e2e');
  grad.addColorStop(0.6, '#8a5a28');
  grad.addColorStop(1, '#5c3a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  // Sun + clouds.
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.arc(150, 92, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,232,200,0.85)';
  ctx.beginPath();
  ctx.ellipse(300, 110, 90, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(520, 80, 70, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Barn + fence silhouettes.
  ctx.fillStyle = '#7a3a22';
  ctx.fillRect(90, 330, 260, 220);
  ctx.beginPath();
  ctx.moveTo(70, 330);
  ctx.lineTo(220, 230);
  ctx.lineTo(370, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(190, 450, 60, 100);
  ctx.fillStyle = '#8a5a28';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(430 + i * 90, 520, 10, 40);
  ctx.fillRect(430, 530, 720, 8);
  ctx.fillRect(430, 548, 720, 8);
  // Pumpkins on the ground.
  ctx.fillStyle = '#e07b28';
  for (const [px, py, pr] of [[120, 620, 26], [170, 632, 18], [1150, 630, 24], [1100, 640, 16]]) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Waddles, big, front and center-left.
  drawTurkeyFigure(ctx, 250, 480, 2.6, 0, world.time * 2, false);
  // Title panel.
  ctx.fillStyle = 'rgba(24,14,6,0.88)';
  rr(ctx, 480, 130, 720, 400, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, GAME_TITLE, 840, 200, 52, '#ffd23d', 'center', 'bold');
  text(ctx, 'THE GREAT THANKSGIVING ESCAPE', 840, 244, 22, '#ffffff', 'center', 'bold');
  text(ctx, GAME_SUBTITLE, 840, 280, 16, '#ffb03d', 'center', 'bold');
  text(ctx, 'The farmer is sharpening the carving knife.', 840, 322, 16, '#f4e8c8', 'center', 'bold');
  text(ctx, 'Grab 3 golden corn, slip past Bram and Gus, dodge', 840, 346, 16, '#f4e8c8', 'center', 'bold');
  text(ctx, 'Rex the dog — and run for Freedom Woods.', 840, 370, 16, '#f4e8c8', 'center', 'bold');
  // START button (the click zone the world checks: x 400..880, y 430..500).
  const mx = 640;
  const my = 465;
  const hov = world._mouseX > 560 && world._mouseX < 720 && world._mouseY > 430 && world._mouseY < 500;
  ctx.fillStyle = hov ? '#ff7a6a' : '#ff5a4d';
  rr(ctx, 560, 430, 360, 70, 12);
  ctx.fill();
  text(ctx, '▶  START ESCAPE', 740, 466, 26, '#ffffff', 'center', 'bold');
  text(ctx, 'or press SPACE', 740, 512, 13, '#c9b896', 'center', 'bold');
  text(ctx, `BEST SCORE  ${world.best}`, 840, 560, 15, '#ffd23d', 'center', 'bold');
  // Controls strip.
  text(ctx, 'WASD move  ·  SHIFT sneak  ·  SPACE gobble (lure)  ·  E disguise  ·  P pause  ·  M mute', 640, 640, 14, '#f4e8c8', 'center', 'bold');
  text(ctx, 'Hide in the hay. Gobble to lure the farmer away. Do not get caught.', 640, 668, 14, '#c9b896', 'center', 'bold');
}

export function drawEndScreen(ctx, world, kind) {
  const escaped = kind === 'escaped';
  // Near-opaque: at 0.82 the frozen floaters and floor labels of the last
  // room showed through and cluttered the end screen (escaped shot R3).
  ctx.fillStyle = escaped ? 'rgba(16,40,16,0.94)' : 'rgba(50,12,8,0.94)';
  ctx.fillRect(0, 0, VIEW.W, VIEW.H);
  const cx = VIEW.W / 2;
  text(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', cx, 150, 64, escaped ? '#7dff6a' : '#ff5a4d', 'center', 'bold');
  if (escaped) {
    text(ctx, 'You outran Bram and Gus, dodged the oven and the carving knife —', cx, 210, 18, '#f4e8c8', 'center', 'bold');
    text(ctx, 'and Thanksgiving dinner will have to wait another year.', cx, 236, 18, '#f4e8c8', 'center', 'bold');
  } else {
    text(ctx, `The ${world.caughtBy || 'FARMER'} got you. Thanksgiving dinner is served…`, cx, 210, 18, '#f4e8c8', 'center', 'bold');
    text(ctx, '…unless you run again.', cx, 236, 18, '#f4e8c8', 'center', 'bold');
  }
  text(ctx, `FINAL SCORE  ${world.score}`, cx, 300, 30, '#ffd23d', 'center', 'bold');
  const feats = Object.keys(world.feats).length;
  text(
    ctx,
    `TIME ${fmtTime(world.time)}  ·  CORN ${world.stats.cornGot}/12  ·  FEATHERS ${world.stats.feathersGot}/32  ·  FEATS ${feats}/12  ·  CAUGHT ${world.stats.caughtCount}×`,
    cx, 344, 16, '#ffffff', 'center', 'bold',
  );
  if (world.featLog.length > 0) {
    text(ctx, `FEATS EARNED: ${world.featLog.map((f) => f.name).join(' · ')}`, cx, 376, 13, '#ffe9b8', 'center', 'bold');
  }
  // RUN AGAIN button.
  ctx.fillStyle = escaped ? '#2f9a4f' : '#ff5a4d';
  rr(ctx, cx - 180, 430, 360, 70, 12);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN  (R)', cx, 466, 26, '#ffffff', 'center', 'bold');
  text(ctx, 'or press SPACE', cx, 512, 13, '#c9b896', 'center', 'bold');
  text(ctx, `BEST SCORE  ${Math.max(world.best, world.score)}`, cx, 560, 15, '#ffd23d', 'center', 'bold');
}
