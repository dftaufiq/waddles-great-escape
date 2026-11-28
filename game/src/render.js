// Waddles' Great Escape — drawing the room.
// One file, one job: everything the player sees inside the arena — floor,
// walls, hide spots, pickups, hazards, vision cones, the dog, the farmers
// and Waddles himself. The HUD (bars, panel, menus) lives in hud.js.
// All art is drawn shapes: no image files, nothing to load.
import { VIEW } from './config.js';
import { knifeBlade } from './hazards.js';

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

// Deterministic speckles: the same room always draws the same tufts.
function tuftPositions(seed, count) {
  const out = [];
  let s = seed * 2654435761 >>> 0;
  for (let i = 0; i < count; i += 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    out.push({ x: (s % 920) + 20, y: ((s >> 8) % 560) + 20 });
  }
  return out;
}

export function drawGame(ctx, world) {
  const pal = world.level.palette;
  ctx.save();
  ctx.translate(0, VIEW.TOP);
  // Floor: two-tone checker, 60 px tiles, with a deterministic darker
  // patch on some tiles so the floor stops reading as flat green plastic
  // (cover screenshot R3: the mid-arena read as empty checkerboard).
  for (let ty = 0; ty < 10; ty += 1) {
    for (let tx = 0; tx < 16; tx += 1) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? pal.floorA : pal.floorB;
      ctx.fillRect(tx * 60, ty * 60, 60, 60);
      if ((tx * 7 + ty * 13) % 5 === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        ctx.fillRect(tx * 60, ty * 60, 60, 60);
      }
    }
  }
  // Speckles for texture.
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 2;
  for (const p of tuftPositions(world.levelIndex + 3, 46)) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - 4, p.y - 8);
    ctx.moveTo(p.x + 4, p.y);
    ctx.lineTo(p.x + 7, p.y - 8);
    ctx.stroke();
  }
  // Fallen autumn leaves: warm flecks so the floor never reads empty.
  // Visual only — no collision, no gameplay effect.
  const leafColors = ['#d97b2b', '#c94f2a', '#e8b23a', '#b06a24'];
  for (const [i, p] of tuftPositions(world.levelIndex + 11, 36).entries()) {
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7, 4, ((p.x * 7 + p.y * 13) % 180) * Math.PI / 180, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Zone labels, painted on the floor.
  for (const z of world.level.zones) {
    text(ctx, z.label, z.x, z.y, 15, pal.label, 'center', 'bold');
  }
  drawHides(ctx, world);
  drawWalls(ctx, world);
  drawGate(ctx, world);
  drawPickups(ctx, world);
  drawHazards(ctx, world);
  drawCones(ctx, world);
  drawDog(ctx, world);
  drawFarmers(ctx, world);
  drawTurkey(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();
}

function drawHides(ctx, world) {
  const pal = world.level.palette;
  for (const h of world.level.hides) {
    if (h.kind === 'hay') {
      ctx.fillStyle = pal.hide;
      rr(ctx, h.x, h.y, h.w, h.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#a87c22';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const yy = h.y + 10 + i * 9;
        ctx.beginPath();
        ctx.moveTo(h.x + 8, yy);
        ctx.lineTo(h.x + h.w - 8, yy);
        ctx.stroke();
      }
    } else if (h.kind === 'flour') {
      ctx.fillStyle = pal.hide;
      rr(ctx, h.x, h.y, h.w, h.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#b8ac8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(h.x + 6, h.y + 6, h.w - 12, h.h - 12);
      ctx.fillStyle = '#8a7a50';
      ctx.beginPath();
      ctx.arc(h.x + h.w / 2, h.y + h.h / 2, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pal.hide;
      rr(ctx, h.x, h.y, h.w, h.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#b09a6a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(h.x + 8, h.y + h.h / 2);
      ctx.lineTo(h.x + h.w - 8, h.y + h.h / 2);
      ctx.stroke();
    }
    text(ctx, h.label, h.x + h.w / 2, h.y - 10, 11, pal.hideLabel, 'center', 'bold');
  }
}

function drawWalls(ctx, world) {
  const pal = world.level.palette;
  for (const w of world.level.walls) {
    if (w.kind === 'fence') {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = pal.wallTop;
      const horizontal = w.w > w.h;
      const posts = horizontal ? Math.floor(w.w / 36) + 1 : Math.floor(w.h / 36) + 1;
      for (let i = 0; i < posts; i += 1) {
        if (horizontal) ctx.fillRect(w.x + i * 36, w.y - 4, 8, w.h + 8);
        else ctx.fillRect(w.x - 4, w.y + i * 36, w.w + 8, 8);
      }
    } else if (w.kind === 'barn') {
      ctx.fillStyle = '#7a4a32';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#8f5a3c';
      ctx.fillRect(w.x, w.y, w.w, 18);
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(w.x + w.w / 2 - 18, w.y + w.h - 44, 36, 44);
      ctx.strokeStyle = '#3a2418';
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x + w.w / 2 - 18, w.y + w.h - 44, 36, 44);
      text(ctx, w.label, w.x + w.w / 2, w.y - 12, 13, pal.label, 'center', 'bold');
    } else if (w.kind === 'henhouse') {
      ctx.fillStyle = '#6e5232';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#8a6b42';
      ctx.fillRect(w.x, w.y, w.w, 12);
      text(ctx, w.label, w.x + w.w / 2, w.y - 12, 13, pal.label, 'center', 'bold');
    } else if (w.kind === 'stall') {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = pal.wallTop;
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x + 4, w.y + 4, w.w - 8, w.h - 8);
      ctx.beginPath();
      ctx.moveTo(w.x + 4, w.y + hCenter(w));
      ctx.lineTo(w.x + w.w - 4, w.y + hCenter(w));
      ctx.stroke();
      text(ctx, w.label, w.x + w.w / 2, w.y - 12, 12, pal.label, 'center', 'bold');
    } else if (w.kind === 'trough') {
      ctx.fillStyle = '#5c4026';
      rr(ctx, w.x, w.y, w.w, w.h, 8);
      ctx.fill();
      ctx.fillStyle = '#d9a441';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(w.x + 20 + i * 30, w.y + w.h / 2, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, w.label, w.x + w.w / 2, w.y - 12, 12, pal.label, 'center', 'bold');
    } else if (w.kind === 'counter') {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = pal.wallTop;
      ctx.fillRect(w.x, w.y, w.w, 10);
      ctx.fillStyle = '#e8e0c8';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(w.x + 30 + i * 70, w.y + w.h / 2 + 6, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      if (w.label) text(ctx, w.label, w.x + w.w / 2, w.y - 12, 12, pal.label, 'center', 'bold');
    } else if (w.kind === 'table') {
      ctx.fillStyle = '#6e3a22';
      rr(ctx, w.x, w.y, w.w, w.h, 12);
      ctx.fill();
      ctx.fillStyle = '#f4e8c8';
      rr(ctx, w.x + 12, w.y + 12, w.w - 24, w.h - 24, 8);
      ctx.fill();
      // Plates on the table.
      ctx.fillStyle = '#ffffff';
      for (const px of [w.x + 70, w.x + 180, w.x + 290]) {
        ctx.beginPath();
        ctx.arc(px, w.y + 45, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, w.y + 95, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#c95a3d';
      ctx.beginPath();
      ctx.arc(w.x + w.w / 2, w.y + 70, 14, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, w.label, w.x + w.w / 2, w.y - 14, 14, pal.label, 'center', 'bold');
    } else {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = pal.wallTop;
      ctx.fillRect(w.x, w.y, w.w, 8);
      if (w.label) text(ctx, w.label, w.x + w.w / 2, w.y - 12, 12, pal.label, 'center', 'bold');
    }
  }
}

function hCenter(w) {
  return w.h / 2;
}

function drawGate(ctx, world) {
  const gate = world.level.gate;
  const open = world.corn.every((c) => c.got);
  ctx.fillStyle = '#5c3a10';
  ctx.fillRect(gate.x - 4, gate.y - 4, gate.w + 8, gate.h + 8);
  ctx.fillStyle = open ? '#2f7a2f' : '#8a5a20';
  ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 3;
  ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
  ctx.beginPath();
  ctx.moveTo(gate.x, gate.y + gate.h / 2);
  ctx.lineTo(gate.x + gate.w, gate.y + gate.h / 2);
  ctx.stroke();
  if (open) {
    ctx.fillStyle = '#7dff6a';
    ctx.beginPath();
    ctx.moveTo(gate.x + 14, gate.y + gate.h / 2);
    ctx.lineTo(gate.x + 22, gate.y + gate.h / 2 - 10);
    ctx.lineTo(gate.x + 34, gate.y + gate.h / 2 + 8);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#7dff6a';
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffd23d';
    ctx.fillRect(gate.x + gate.w / 2 - 7, gate.y + gate.h / 2 - 4, 14, 14);
    ctx.beginPath();
    ctx.arc(gate.x + gate.w / 2, gate.y + gate.h / 2 - 6, 7, Math.PI, 0);
    ctx.fill();
  }
  text(ctx, open ? 'GATE OPEN →' : 'GATE LOCKED', gate.x + gate.w / 2, gate.y - 12, 12, open ? '#7dff6a' : '#ffd23d', 'center', 'bold');
  text(ctx, gate.label, gate.x + gate.w / 2, gate.y + gate.h + 14, 11, '#f4e8c8', 'center', 'bold');
}

function drawPickups(ctx, world) {
  // Golden corn: glowing cobs the gate needs.
  for (const c of world.corn) {
    if (c.got) continue;
    const pulse = 0.5 + 0.3 * Math.sin(world.time * 4 + c.x);
    ctx.save();
    ctx.globalAlpha = 0.35 + pulse * 0.3;
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 13, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(c.x + i * 5, c.y, 2.5, 7, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7dff6a';
    ctx.beginPath();
    ctx.moveTo(c.x + 12, c.y - 8);
    ctx.lineTo(c.x + 20, c.y - 14);
    ctx.lineTo(c.x + 16, c.y - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Feathers: small white pickups worth 25, chained into combos.
  for (const f of world.feathers) {
    if (f.got) continue;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8c0cc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(f.x - 8, f.y + 4);
    ctx.lineTo(f.x + 8, f.y - 4);
    ctx.stroke();
  }
  // The straw hat: the disguise pickup.
  if (!world.hat.got) {
    ctx.fillStyle = '#e8c95a';
    ctx.beginPath();
    ctx.ellipse(world.hat.x, world.hat.y, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(world.hat.x, world.hat.y - 6, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c95a3d';
    ctx.fillRect(world.hat.x - 11, world.hat.y - 8, 22, 5);
    text(ctx, 'STRAW HAT', world.hat.x, world.hat.y - 26, 11, '#ffe9b8', 'center', 'bold');
  }
}

function drawHazards(ctx, world) {
  const h = world.hazards;
  // Rolling pumpkins.
  for (const p of h.pumpkins) {
    ctx.fillStyle = '#e07b28';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c14';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(p.x + i * 8, p.y, 5, p.r - 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5c8a3a';
    ctx.fillRect(p.x - 3, p.y - p.r - 6, 6, 8);
  }
  // Pitchfork racks.
  for (const rack of h.pitchforks) {
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(rack.x - 4, rack.y - 6, rack.w + 8, rack.h + 12);
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const fx = rack.x + 3 + i * 6;
      ctx.beginPath();
      ctx.moveTo(fx, rack.y);
      ctx.lineTo(fx, rack.y + rack.h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx - 3, rack.y + 8);
      ctx.lineTo(fx, rack.y);
      ctx.lineTo(fx + 3, rack.y + 8);
      ctx.stroke();
    }
    text(ctx, rack.label, rack.x + rack.w / 2, rack.y - 12, 11, '#ff9a8a', 'center', 'bold');
  }
  // Hot oven tiles: they pulse; red means burn, dark means safe to cross.
  for (const oven of h.ovens) {
    ctx.fillStyle = oven.hot ? '#ff5a2d' : '#5c4a44';
    ctx.fillRect(oven.x, oven.y, oven.w, oven.h);
    ctx.strokeStyle = oven.hot ? '#ffd23d' : '#8a7a72';
    ctx.lineWidth = 3;
    ctx.strokeRect(oven.x, oven.y, oven.w, oven.h);
    if (oven.hot) {
      ctx.fillStyle = 'rgba(255,210,61,0.85)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(oven.x + 20 + i * 26, oven.y + oven.h / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(ctx, oven.label, oven.x + oven.w / 2, oven.y - 12, 11, oven.hot ? '#ff8a6a' : '#e8e0d0', 'center', 'bold');
  }
  // Swinging carving knives: pivot bolt + long blade.
  for (const knife of h.knives) {
    const tip = knifeBlade(knife);
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(knife.px, knife.py);
    ctx.lineTo(tip.tipX, tip.tipY);
    ctx.stroke();
    ctx.fillStyle = '#d8dce2';
    ctx.beginPath();
    ctx.moveTo(knife.px, knife.py);
    ctx.lineTo(tip.tipX - 6, tip.tipY + 4);
    ctx.lineTo(tip.tipX + 6, tip.tipY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2f2f2f';
    ctx.beginPath();
    ctx.arc(knife.px, knife.py, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'CARVING KNIFE!', knife.px, knife.py - knife.len - 16, 11, '#ff9a8a', 'center', 'bold');
  }
  // Gravy slicks: slippery ellipses.
  for (const g of h.gravy) {
    ctx.fillStyle = 'rgba(160,90,30,0.55)';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, g.rx, g.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,150,70,0.7)';
    ctx.beginPath();
    ctx.ellipse(g.x - 14, g.y - 6, g.rx * 0.5, g.ry * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, g.label, g.x, g.y - g.ry - 12, 11, '#ffcf8a', 'center', 'bold');
  }
}

function drawCones(ctx, world) {
  for (const f of world.farmers) {
    const color = f.state === 'chase' ? 'rgba(255,60,40,0.20)'
      : f.state === 'search' || f.state === 'suspicious' ? 'rgba(255,176,61,0.16)'
      : 'rgba(255,235,120,0.12)';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.arc(f.x, f.y, f.coneLen, f.facing - f.coneHalf, f.facing + f.coneHalf);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color.replace(/0\.\d+\)/, '0.5)');
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawDog(ctx, world) {
  const dog = world.dog;
  if (!dog) return;
  ctx.save();
  ctx.translate(dog.x, dog.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const wag = Math.sin(world.time * 10) * 0.5;
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-26, -12 + wag * 8);
  ctx.stroke();
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const hx = Math.cos(dog.facing) * 18;
  const hy = Math.sin(dog.facing) * 18;
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath();
  ctx.arc(hx, hy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3a18';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(dog.facing) * 6, hy - 8, 4, 0, Math.PI * 2);
  ctx.arc(hx + Math.cos(dog.facing) * 6, hy + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2f2f';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(dog.facing) * 9, hy + Math.sin(dog.facing) * 9, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, dog.name, dog.x, dog.y - 30, 12, '#ffd23d', 'center', 'bold');
  if (dog.state === 'chase') text(ctx, '!', dog.x, dog.y - 46, 20, '#ff5a4d', 'center', 'bold');
}

function drawFarmers(ctx, world) {
  for (const f of world.farmers) {
    ctx.save();
    ctx.translate(f.x, f.y);
    // Heroes read bigger: the farmers were drawn at 1:1 and looked small
    // against the 960 px arena (cover screenshot R3). 1.2× is visual only —
    // catch range and cones are world logic and do not change.
    ctx.scale(1.2, 1.2);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs + overalls.
    ctx.fillStyle = '#2f4a6e';
    ctx.fillRect(-13, 2, 11, 20);
    ctx.fillRect(2, 2, 11, 20);
    // Shirt + body.
    ctx.fillStyle = f.color;
    rr(ctx, -17, -16, 34, 22, 8);
    ctx.fill();
    // Arms.
    ctx.fillStyle = '#e8b88a';
    ctx.fillRect(-22, -12, 7, 18);
    ctx.fillRect(15, -12, 7, 18);
    // Head.
    ctx.fillStyle = '#f0c090';
    ctx.beginPath();
    ctx.arc(0, -26, 13, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = f.hat;
    ctx.beginPath();
    ctx.ellipse(0, -34, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -38, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: angry when chasing.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-5, -27, 2, 0, Math.PI * 2);
    ctx.arc(5, -27, 2, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'chase') {
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -32);
      ctx.lineTo(-2, -29);
      ctx.moveTo(8, -32);
      ctx.lineTo(2, -29);
      ctx.stroke();
    }
    ctx.restore();
    // Name + state.
    text(ctx, f.name, f.x, f.y + 36, 12, '#ffffff', 'center', 'bold');
    if (f.state === 'chase') {
      text(ctx, '!', f.x, f.y - 56, 26, '#ff5a4d', 'center', 'bold');
      text(ctx, 'CHASING!', f.x, f.y - 76, 12, '#ff5a4d', 'center', 'bold');
    } else if (f.state === 'suspicious') {
      text(ctx, '?', f.x, f.y - 56, 24, '#ffb03d', 'center', 'bold');
    } else if (f.state === 'search') {
      text(ctx, 'SEARCHING', f.x, f.y - 56, 11, '#ffb03d', 'center', 'bold');
    }
    // Detection meter over the head.
    if (f.detection > 4 && f.state !== 'chase') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(f.x - 22, f.y - 50, 44, 6);
      ctx.fillStyle = f.detection > 60 ? '#ff5a4d' : '#ffb03d';
      ctx.fillRect(f.x - 22, f.y - 50, 44 * (f.detection / 100), 6);
    }
  }
}

export function drawTurkeyFigure(ctx, x, y, scale, facing, bobPhase, disguised) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (disguised) {
    // A hay bale with two eyes peeking out: the straw disguise.
    ctx.fillStyle = '#d9a441';
    rr(ctx, -26, -20, 52, 40, 10);
    ctx.fill();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-20, -10 + i * 10);
      ctx.lineTo(20, -10 + i * 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-6, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const bob = Math.sin(bobPhase) * 2;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail fan: five feathers.
  const fanColors = ['#e07b28', '#d94f2a', '#e8b23a', '#c9402a', '#e07b28'];
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI + (i - 2) * 0.38;
    const tx = Math.cos(a) * 26;
    const ty = Math.sin(a) * 22 - 6;
    ctx.fillStyle = fanColors[i];
    ctx.beginPath();
    ctx.ellipse(tx, ty, 9, 15, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Legs (they step while moving).
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 3;
  const step = Math.sin(bobPhase) * 5;
  ctx.beginPath();
  ctx.moveTo(-7, 12);
  ctx.lineTo(-7 + step, 20);
  ctx.moveTo(7, 12);
  ctx.lineTo(7 - step, 20);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#6e4a22';
  ctx.beginPath();
  ctx.ellipse(0, 0 + bob, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5f38';
  ctx.beginPath();
  ctx.ellipse(-4, 2 + bob, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5c3a18';
  ctx.beginPath();
  ctx.ellipse(-2, 2 + bob, 12, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head: blue-grey, looking where the turkey faces.
  const hx = 14;
  ctx.fillStyle = '#9fb8d8';
  ctx.beginPath();
  ctx.arc(hx, -14 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  // Beak + wattle.
  ctx.fillStyle = '#f0a832';
  ctx.beginPath();
  ctx.moveTo(hx + 8, -16 + bob);
  ctx.lineTo(hx + 18, -12 + bob);
  ctx.lineTo(hx + 8, -9 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f2a';
  ctx.beginPath();
  ctx.ellipse(hx + 6, -6 + bob, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(hx + 2, -16 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  ctx.save();
  if (t.invulnT > 0 && Math.floor(world.time * 10) % 2 === 0) ctx.globalAlpha = 0.4;
  else if (t.hidden) ctx.globalAlpha = 0.45;
  drawTurkeyFigure(ctx, t.x, t.y, 1.35, t.facing, t.bobPhase, t.disguised);
  ctx.restore();
  if (t.hidden) text(ctx, 'HIDDEN', t.x, t.y - 44, 12, '#8fd0ff', 'center', 'bold');
  if (t.disguised) text(ctx, 'DISGUISED', t.x, t.y - 44, 11, '#ffd23d', 'center', 'bold');
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    // Rise as they age so a fresh floater never sits exactly on an older one.
    text(ctx, f.text, f.x, f.y - f.t * 30, 15, f.color, 'center', 'bold');
    ctx.restore();
  }
}
