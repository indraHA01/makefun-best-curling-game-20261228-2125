// Stone physics: friction, late curl, granite collisions, sheet boundaries.
// The same stepper drives the live game, the aim preview and the AI skip's
// shot simulations, so what the preview promises is what the ice delivers.

import { SHEET, FRICTION, CURL, RESTITUTION, clamp } from "./sheet-geometry.js";

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 1, angle: 0,
    live: true, moving: false, touched: false, id: Math.random(),
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) { return stones.some((s) => s.live && speedOf(s) > 2.5); }

// Advance every live stone by dt seconds. `sweeping` is 0..1 for the one
// delivered stone: brushed ice is slicker (less friction) and straighter
// (less curl), which is exactly how sweeping bends a line in real curling.
// Returns impact events [{x, y, power}] for sound and sparkle effects.
export function stepStones(stones, dt, sweeping = 0, delivered = null) {
  const impacts = [];
  for (const s of stones) {
    if (!s.live) continue;
    const speed = speedOf(s);
    if (speed <= 0) continue;
    const ux = s.vx / speed, uy = s.vy / speed;
    const swept = s === delivered ? sweeping : 0;
    const friction = FRICTION * (1 - 0.48 * swept);
    // Curl: a rotating stone veers sideways, more as it slows. Sweeping
    // holds the line, so the veer is damped while the brushes work.
    const curlAccel = (CURL * s.spin * (1 - 0.68 * swept)) / Math.max(speed, 55);
    let nvx = s.vx + (-uy * curlAccel) * dt;
    let nvy = s.vy + (ux * curlAccel) * dt;
    const newSpeed = Math.max(0, Math.hypot(nvx, nvy) - friction * dt);
    if (newSpeed === 0) { s.vx = 0; s.vy = 0; }
    else {
      const k = newSpeed / Math.hypot(nvx, nvy);
      s.vx = nvx * k; s.vy = nvy * k;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * (0.35 + speed / 260);
    // Out of play: over the side lines or through the back of the house.
    if (s.y < SHEET.top + 4 || s.y > SHEET.bottom - 4 || s.x > SHEET.backX + SHEET.stoneR) {
      if (speedOf(s) > 0 || s.x > SHEET.backX) { s.live = false; s.vx = 0; s.vy = 0; }
    }
    if (s.x < SHEET.left + SHEET.stoneR) { s.x = SHEET.left + SHEET.stoneR; s.vx = Math.abs(s.vx) * 0.4; }
  }
  // Stone-on-stone: equal masses, exchange the normal component of velocity.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = (-(1 + RESTITUTION) / 2) * rel;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.touched = true; b.touched = true;
        impacts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: clamp(-rel / 420, 0.08, 1) });
      }
    }
  }
  for (const s of stones) {
    if (s.live && speedOf(s) <= 2.5) { s.vx = 0; s.vy = 0; s.moving = false; }
    else if (s.live) s.moving = true;
  }
  return impacts;
}

// Simulate a delivery to rest on a clone. Used for the dotted aim preview
// (path points) and by the AI skip to grade candidate shots.
export function simulateDelivery(stones, team, aimY, weight, spin, wantPath = false) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  const angle = Math.atan2(aimY - SHEET.centreY, SHEET.house.x - SHEET.hackX);
  stone.vx = Math.cos(angle) * weight;
  stone.vy = Math.sin(angle) * weight;
  stone.spin = spin;
  sim.push(stone);
  const path = [];
  let guard = 0;
  while (anyMoving(sim) && guard++ < 1400) {
    stepStones(sim, 1 / 60, 0, stone);
    if (wantPath && guard % 4 === 0) path.push({ x: stone.x, y: stone.y });
    if (!stone.live && !anyMoving(sim)) break;
  }
  return { stones: sim, delivered: stone, path };
}
