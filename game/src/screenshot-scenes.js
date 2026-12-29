// Deterministic poses for the entry screenshots (?shot=cover|sweep|house|
// result). Each scene sets the real match state — stones, brush trail, end,
// hammer, score — and freezes it, so screenshots are honest renders of the
// game's own code. Normal play never calls this.

import { SHEET } from "./sheet-geometry.js";
import { makeStone } from "./stone-physics.js";

function stone(team, x, y, angle) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  s.touched = true;
  return s;
}

// A brushed arc across the ice, as the sweepers leave it behind a stone.
function brushArc(x0, y0, cx, cy, x1, y1, strength = 1) {
  const points = [];
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    points.push({ x, y, a: (0.35 + 0.65 * t) * strength });
  }
  return points;
}

function houseStones() {
  return [
    stone(0, 1004, 354, 0.7),   // teal, shot stone near the button
    stone(1, 1046, 388, 2.4),   // red, second shot
    stone(0, 962, 402, 1.9),
    stone(1, 1082, 326, 0.2),
    stone(1, 946, 306, 3.1),
    stone(0, 1108, 404, 1.2),
    stone(0, 838, 296, 2.8),    // teal corner guard
    stone(1, 872, 448, 0.9),    // red corner guard
  ];
}

export function applyShotScene(G, name, refreshAimPreview) {
  G.frozen = true;
  G.time = 12.4;
  if (name === "cover") {
    G.phase = "title";
    G.end = 4; G.totalEnds = 6; G.hammer = 0;
    G.score = [5, 4];
    G.endScores = [[2, 0], [0, 1], [1, 2], [2, 1]];
    G.stonesLeft = [3, 3];
    G.stones = houseStones();
    G.trail = brushArc(520, 452, 760, 372, 972, 356);
    G.ticker = "End 4 at Kiviharju — Aurora counting, hammer in hand.";
    G.hint = "Mouse aims · wheel weight · A/D turn · SPACE delivers and sweeps.";
  } else if (name === "sweep") {
    G.phase = "sliding";
    G.end = 5; G.totalEnds = 6; G.hammer = 1;
    G.score = [6, 5];
    G.endScores = [[2, 0], [0, 1], [1, 2], [2, 1], [1, 1]];
    G.stonesLeft = [2, 3];
    G.turnTeam = 0;
    G.stones = houseStones();
    const delivered = stone(0, 648, 336, 1.1);
    delivered.vx = 392; delivered.vy = -18; delivered.spin = 1; delivered.moving = true;
    G.stones.push(delivered);
    G.delivered = delivered;
    G.sweeping = 0.92;
    G.trail = brushArc(196, 438, 440, 352, 686, 330);
    G.ticker = "HURRY HARD! The brushes hold the line as she curls for the button.";
    G.hint = "Hold SPACE / mouse to sweep · H to shout · let go and the curl bites.";
  } else if (name === "house") {
    G.phase = "aim";
    G.end = 6; G.totalEnds = 6; G.hammer = 0;
    G.score = [7, 6];
    G.endScores = [[2, 0], [0, 1], [1, 2], [2, 1], [1, 1], [1, 1]];
    G.stonesLeft = [1, 1];
    G.throwIndex = 14;
    G.turnTeam = 0;
    G.stones = houseStones();
    G.aimY = SHEET.centreY - 58;
    G.weight = 424;
    G.spin = 1;
    G.shotName = "FREEZE";
    G.trail = brushArc(600, 470, 800, 420, 946, 398, 0.8);
    G.ticker = "Last end, hammer yours. Freeze onto the red and the cup is close.";
    G.hint = "Dotted line is the curl preview · 1-4 calls · SPACE delivers.";
    refreshAimPreview();
  } else if (name === "result") {
    G.phase = "matchEnd";
    G.end = 6; G.totalEnds = 6; G.hammer = 1;
    G.score = [8, 6];
    G.endScores = [[2, 0], [0, 1], [1, 2], [2, 1], [1, 1], [2, 1]];
    G.stonesLeft = [0, 0];
    G.stones = houseStones();
    G.trail = brushArc(420, 462, 720, 380, 972, 356);
    G.summaryTitle = "AURORA WINS THE CLUB CUP";
    G.summaryLines = [
      "Final score: AURORA 8 — 6 EMBER",
      "Sanna shakes your hand. \"Good ice,\" she says. \"Better skip.\"",
      "The aurora applauds in green and violet.",
    ];
    G.ticker = "Aurora wins at Kiviharju, 8-6, under a sky showing off.";
    G.hint = "Rematch, or back to the title screen.";
  }
}
