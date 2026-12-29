// Sanna Ember, the visiting skip. She does not roll dice on a shot menu:
// she simulates candidate deliveries on the real physics and grades the
// resting position — points counting now, guards in front, shot stone held,
// hammer value late in the end — then plays the best line she found, with a
// human error scaled by difficulty.

import { SHEET, countScore, distToButton, inHouse, clamp } from "./sheet-geometry.js";
import { simulateDelivery } from "./stone-physics.js";

// How good is this resting position for `team`? Points are king, then
// closeness, then a guard parked on the centre line in front of the house.
export function gradePosition(stones, team, stonesLeftForTeam, hasHammer) {
  const count = countScore(stones);
  let grade = 0;
  if (count.team === team) grade += count.points * 100;
  else if (count.team !== -1) grade -= count.points * 100;
  for (const s of stones) {
    if (!s.live) continue;
    const d = distToButton(s);
    const mine = s.team === team;
    if (inHouse(s)) grade += (mine ? 1 : -1) * (26 - d / 9);
    // A centre guard is a promise: worth more with stones still to come.
    const guardZone = s.x > SHEET.farHogX && s.x < SHEET.house.x - 120 && Math.abs(s.y - SHEET.centreY) < 78;
    if (guardZone) grade += (mine ? 1 : -1) * (7 + stonesLeftForTeam * 1.6);
    if (!mine && d < 60) grade -= 6; // their stone buried near the button
  }
  if (hasHammer && stonesLeftForTeam <= 1 && count.team !== team) grade -= 14;
  return grade;
}

function candidateLines(stones, team) {
  const lines = [];
  const house = SHEET.house;
  const theirs = stones.filter((s) => s.live && s.team !== team);
  const shot = countScore(stones).shot;
  const targets = [];
  // Draws to spots around the button, both turns.
  for (const dy of [-64, -34, 0, 34, 64]) targets.push({ aimY: house.y + dy, weight: 404, kind: "draw" });
  for (const dy of [-46, 46]) targets.push({ aimY: house.y + dy, weight: 386, kind: "draw" });
  // Guards on and beside the centre line.
  for (const dy of [-52, 0, 52]) targets.push({ aimY: house.y + dy, weight: 350, kind: "guard" });
  targets.push({ aimY: house.y, weight: 368, kind: "guard" });
  // Takeouts and freezes on their counting stones, hit at several weights.
  const threats = theirs.filter((s) => inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b)).slice(0, 3);
  for (const t of threats) {
    for (const weight of [560, 645, 730]) targets.push({ aimY: t.y, weight, kind: "takeout" });
    targets.push({ aimY: t.y, weight: 428, kind: "freeze" });
    targets.push({ aimY: t.y, weight: 470, kind: "hit-and-roll" });
  }
  if (shot && shot.team !== team) targets.push({ aimY: shot.y, weight: 690, kind: "takeout" });
  for (const t of targets) {
    for (const spin of [1, -1]) {
      // Aim off by the expected curl so the stone bends onto the target.
      // Hits also try a thinner line, for the roll after contact.
      const base = t.weight > 520 ? 26 : 52;
      const scales = t.weight > 520 ? [0.6, 1] : [1];
      for (const scale of scales) {
        lines.push({ aimY: t.aimY - spin * base * scale, weight: t.weight, spin, kind: t.kind });
      }
    }
  }
  return lines;
}

// Pick Sanna's shot. Returns {aimY, weight, spin, kind, call} where call is
// what she shouts to her sweepers, shown in the commentary ticker.
export function chooseAiShot(G) {
  const team = 1;
  const left = G.stonesLeft[team];
  const hasHammer = G.hammer === team;
  let best = null;
  for (const line of candidateLines(G.stones, team)) {
    const sim = simulateDelivery(G.stones, team, line.aimY, line.weight, line.spin);
    let grade = gradePosition(sim.stones, team, left - 1, hasHammer);
    // Prefer keeping her own stone in play on hits; a rolled-out shooter is
    // fine only when it cleared the house.
    if (!sim.delivered.live && line.kind === "takeout") grade -= 4;
    if (sim.delivered.live && inHouse(sim.delivered)) grade += 5;
    if (!best || grade > best.grade) best = { ...line, grade };
  }
  const diff = G.difficulty;
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  best.aimY = clamp(best.aimY + gauss() * diff.aimError * 2.2, SHEET.top + 30, SHEET.bottom - 30);
  best.weight = clamp(best.weight + gauss() * diff.weightError * 2.2, 250, 800);
  const calls = {
    draw: "Sanna calls the draw — broom on the button, quiet weight.",
    guard: "Sanna puts up a guard and dares you to come around it.",
    takeout: "Sanna is hitting. Peel weight, no mercy for that stone.",
    freeze: "Sanna freezes right onto yours. Brave, and annoying.",
    "hit-and-roll": "Hit and roll — Sanna wants the shooter to stay.",
  };
  best.call = calls[best.kind] || calls.draw;
  return best;
}
