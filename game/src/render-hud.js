// Scoreboard, control bar and panels. The top bar always shows the end,
// who holds the hammer, stones remaining and the score by ends — the three
// things a curling scoreboard owes the crowd.

import { VIEW, SHEET, TEAMS, STONES_PER_END, WEIGHT, clamp, countScore } from "./sheet-geometry.js";
import { roundRect, drawStone } from "./render-sheet.js";

const INK = "#eaf6fb";
const DIM = "#9fc3d8";

export function drawScoreboard(ctx, G) {
  ctx.fillStyle = "rgba(5,22,38,0.88)";
  roundRect(ctx, 40, 8, VIEW.w - 80, 92, 14); ctx.fill();
  ctx.strokeStyle = "rgba(120,220,205,0.45)"; ctx.lineWidth = 1.6;
  roundRect(ctx, 40, 8, VIEW.w - 80, 92, 14); ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("AURORA BUTTON", 62, 42);
  ctx.fillStyle = DIM;
  ctx.font = "italic 14.5px Georgia, serif";
  ctx.fillText("Kiviharju Ice Club · under the northern lights", 62, 66);
  ctx.font = "13px Georgia, serif";
  ctx.fillText(G.difficulty.name.toLowerCase() + " · " + G.totalEnds + " ends", 62, 88);

  // Centre: end, hammer, who throws next.
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 25px Georgia, serif";
  const endLabel = G.end > G.totalEnds ? "EXTRA END" : `END ${G.end} OF ${G.totalEnds}`;
  ctx.fillText(endLabel, 640, 40);
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillStyle = TEAMS[G.hammer].light;
  ctx.fillText(`HAMMER: ${TEAMS[G.hammer].name}  (last stone)`, 640, 66);
  ctx.fillStyle = DIM;
  ctx.font = "14.5px Georgia, serif";
  const count = countScore(G.stones);
  const counting = count.team === -1 ? "nobody counting yet"
    : `${TEAMS[count.team].name} counting ${count.points}`;
  ctx.fillText(counting, 640, 89);

  // Right: totals and the ends table.
  ctx.textAlign = "right";
  TEAMS.forEach((team, i) => {
    const y = 40 + i * 30;
    ctx.fillStyle = team.colour;
    ctx.beginPath(); ctx.arc(918, y - 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(team.name, 1046, y);
    ctx.font = "bold 27px Georgia, serif";
    ctx.fillText(String(G.score[i]), 1096, y + 1);
    // Stones still to throw, as little handles.
    for (let k = 0; k < STONES_PER_END; k++) {
      ctx.globalAlpha = k < G.stonesLeft[i] ? 1 : 0.18;
      ctx.fillStyle = team.colour;
      ctx.beginPath(); ctx.arc(1124 + k * 13, y - 6, 4.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = DIM;
  ctx.font = "12.5px Georgia, serif";
  const endsLine = G.endScores.map((e, i) => `${i + 1}:${e[0]}-${e[1]}`).join("   ");
  ctx.fillText(endsLine || "score by ends appears here", 1218, 92);
}

export function drawControlBar(ctx, G) {
  ctx.fillStyle = "rgba(5,22,38,0.88)";
  roundRect(ctx, 40, 636, VIEW.w - 80, 76, 14); ctx.fill();
  ctx.strokeStyle = "rgba(120,220,205,0.35)"; ctx.lineWidth = 1.4;
  roundRect(ctx, 40, 636, VIEW.w - 80, 76, 14); ctx.stroke();

  // Commentary ticker, the club's own voice.
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "italic 16.5px Georgia, serif";
  ctx.fillText(G.ticker, 62, 664);
  ctx.fillStyle = DIM;
  ctx.font = "13.5px Georgia, serif";
  ctx.fillText(G.hint, 62, 690);

  if (G.phase === "aim") drawWeightMeter(ctx, G);
  if (G.phase === "sliding") drawSweepMeter(ctx, G);
  for (const b of G.buttons) drawButton(ctx, b, G);
}

function drawWeightMeter(ctx, G) {
  const x = 700, y = 650, w = 300;
  ctx.fillStyle = DIM;
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(`WEIGHT ${G.shotName} · turn ${G.spin > 0 ? "IN (curls down)" : "OUT (curls up)"}`, x, y - 2);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#2e9e8f"); grad.addColorStop(0.55, "#ffd98a"); grad.addColorStop(1, "#e8492f");
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, x, y + 6, w, 14, 7); ctx.fill();
  const frac = (G.weight - WEIGHT.min) / (WEIGHT.max - WEIGHT.min);
  ctx.fillStyle = grad;
  roundRect(ctx, x, y + 6, Math.max(14, w * frac), 14, 7); ctx.fill();
  // Named weight zones a skip actually calls.
  ctx.fillStyle = "rgba(234,246,251,0.85)";
  ctx.font = "10.5px Georgia, serif";
  ctx.textAlign = "center";
  for (const [label, weight, dx] of [["GUARD", 352, -12], ["DRAW", 408, 14], ["HIT", 560, 0], ["PEEL", 730, 0]]) {
    const zx = x + w * (weight - WEIGHT.min) / (WEIGHT.max - WEIGHT.min);
    ctx.fillRect(zx, y + 6, 1.6, 14);
    ctx.fillText(label, zx + dx, y + 34);
  }
}

function drawSweepMeter(ctx, G) {
  const x = 700, y = 650, w = 300;
  ctx.fillStyle = DIM;
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(G.sweeping > 0.1 ? "SWEEPING — line held, stone carrying" : "hold SPACE / mouse to sweep", x, y - 2);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, x, y + 6, w, 14, 7); ctx.fill();
  ctx.fillStyle = G.sweeping > 0.55 ? "#ffd98a" : "#2ee6b4";
  roundRect(ctx, x, y + 6, Math.max(8, w * clamp(G.sweeping, 0, 1)), 14, 7); ctx.fill();
  ctx.fillStyle = "rgba(234,246,251,0.85)";
  ctx.font = "11px Georgia, serif";
  ctx.fillText("sweeping = farther + straighter · let go and the curl bites", x, y + 38);
}

export function drawButton(ctx, b, G) {
  const hover = G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h;
  ctx.fillStyle = b.active ? "#14665e" : hover ? "#1d4a63" : "rgba(18,52,78,0.92)";
  roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
  ctx.strokeStyle = b.active ? "#2ee6b4" : "rgba(159,195,216,0.55)";
  ctx.lineWidth = b.active ? 2.2 : 1.3;
  roundRect(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `bold ${b.fontSize || 14.5}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
  if (b.sub) {
    ctx.fillStyle = DIM;
    ctx.font = "11px Georgia, serif";
    ctx.fillText(b.sub, b.x + b.w / 2, b.y + b.h / 2 + 20);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(4,20,36,0.90)";
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "rgba(120,220,205,0.6)"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
}

export function drawTitlePanel(ctx, G) {
  panel(ctx, 64, 150, 560, 432);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText("AURORA BUTTON", 96, 212);
  ctx.fillStyle = INK;
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText("A curling match under the northern lights,", 96, 244);
  ctx.fillText("at the little Kiviharju Ice Club.", 96, 270);
  ctx.font = "16px Georgia, serif";
  ctx.fillStyle = "#cfe8f2";
  const lines = [
    "You skip the teal Aurora rink. Sanna Ember skips the reds,",
    "and she reads the ice like a letter from home.",
    "",
    "Aim with the mouse · wheel or W/S sets the weight",
    "A/D chooses the turn · 1-4 call draw, guard, takeout, freeze",
    "SPACE delivers — then hold SPACE to sweep the line straight.",
    "Closest stone scores; the hammer throws last.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 96, 308 + i * 24));
  // Two hero stones on the panel edge.
  drawStone(ctx, { team: 0, x: 540, y: 196, angle: 0.6, id: 0.31 }, G);
  drawStone(ctx, { team: 1, x: 578, y: 228, angle: 2.2, id: 0.77 }, G);
}

export function drawHelpPanel(ctx, G) {
  panel(ctx, 300, 132, 680, 452);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("How a Kiviharju end works", 340, 182);
  ctx.fillStyle = "#d9eef7";
  ctx.font = "16.5px Georgia, serif";
  const lines = [
    "Each end, both rinks throw 8 stones, taking turns. The team",
    "with the hammer throws last — a real advantage, so the team",
    "that scores gives the hammer away. A blank end keeps it.",
    "",
    "Only the closest stone's team scores: one point for every",
    "stone of theirs nearer the button than your best. Guards in",
    "front of the house protect a counting stone; takeouts remove",
    "theirs; a freeze parks touching the shot stone.",
    "",
    "A stone that stops short of the far hog line without touching",
    "anything is removed. Sweeping makes a stone travel farther",
    "and curl less — sweep to hold a line, stop to let it bend.",
    "",
    "Mouse aims · wheel/W/S weight · A/D turn · 1-4 shot calls",
    "SPACE deliver & sweep · H shout · M mute · R restart · ? help",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 340, 220 + i * 23));
}

export function drawEndSummary(ctx, G) {
  panel(ctx, 356, 196, 568, 300);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(G.summaryTitle, 640, 258);
  ctx.fillStyle = INK;
  ctx.font = "19px Georgia, serif";
  G.summaryLines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 30));
}

export function drawMatchEnd(ctx, G) {
  panel(ctx, 150, 158, 664, 404);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText(G.summaryTitle, 482, 228);
  ctx.fillStyle = INK;
  ctx.font = "19.5px Georgia, serif";
  G.summaryLines.forEach((line, i) => ctx.fillText(line, 482, 278 + i * 32));
  // The club trophy: a little golden button on a plinth.
  ctx.save();
  ctx.translate(482, 452);
  ctx.fillStyle = "#8a6a42"; ctx.fillRect(-46, 34, 92, 12);
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath(); ctx.arc(0, 8, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8a83c";
  ctx.beginPath(); ctx.arc(0, 8, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(-8, -2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
