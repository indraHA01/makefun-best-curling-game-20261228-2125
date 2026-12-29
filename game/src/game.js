// Aurora Button — a full curling match at the Kiviharju Ice Club.
// You skip the teal Aurora rink against Sanna Ember's reds: aim, weight,
// turn, delivery, sweeping, guards, takeouts, hammer and ends, all on one
// aurora-lit sheet. This file owns match state, input and turn flow; the
// physics, AI skip, audio and drawing live in their own modules.

import {
  VIEW, SHEET, TEAMS, STONES_PER_END, WEIGHT, SHOT_PRESETS, DIFFICULTIES,
  clamp, countScore, inHouse,
} from "./sheet-geometry.js";
import { makeStone, stepStones, simulateDelivery, anyMoving, speedOf } from "./stone-physics.js";
import { chooseAiShot } from "./ai-skip.js";
import {
  ensureAudio, toggleMute, stoneClack, brushSwish, deliveryWhoosh, skipShout,
  setSlideRumble, crowdCheer, crowdGasp, uiClick, endBell,
} from "./club-audio.js";
import { drawBackdrop, drawSheet } from "./render-sheet.js";
import {
  drawScoreboard, drawControlBar, drawTitlePanel, drawHelpPanel,
  drawEndSummary, drawMatchEnd, drawButton,
} from "./render-hud.js";
import { applyShotScene } from "./screenshot-scenes.js";

const canvas = document.getElementById("sheet");
const ctx = canvas.getContext("2d");

const G = {
  phase: "title", // title | aim | aiAim | sliding | endSummary | matchEnd | help
  time: 0,
  stones: [],
  delivered: null,
  trail: [],
  effects: [],
  buttons: [],
  mouse: { x: 640, y: 370, down: false },
  end: 1,
  totalEnds: 6,
  hammer: 0,
  score: [0, 0],
  endScores: [],
  stonesLeft: [STONES_PER_END, STONES_PER_END],
  throwIndex: 0,
  turnTeam: 0,
  aimY: SHEET.centreY - 52,
  weight: 408,
  spin: 1,
  shotName: "DRAW",
  aimPath: null,
  aimEnd: null,
  sweeping: 0,
  sweepHeld: false,
  shoutTimer: 0,
  shoutsLeft: 2,
  aiTimer: 0,
  aiShot: null,
  difficulty: DIFFICULTIES[1],
  difficultyIndex: 1,
  ticker: "Welcome to Kiviharju. The ice is keen and the sky is awake.",
  hint: "Pick your ends and Sanna's mood, then start the match.",
  summaryTitle: "",
  summaryLines: [],
  measurePair: null,
  frozen: false,
  lastCount: { team: -1, points: 0 },
};

const CLUB_LINES = [
  "The wood stove in the clubhouse is doing its best.",
  "Someone's grandfather once scored five here. Allegedly.",
  "The aurora is out. The ice crew pretend not to notice.",
  "Kiviharju rule one: compliment the other skip's broom.",
  "A thermos of coffee changes hands in the gallery.",
];

function say(ticker, hint) {
  G.ticker = ticker;
  if (hint) G.hint = hint;
}

function teamToThrow() {
  return G.throwIndex % 2 === 0 ? 1 - G.hammer : G.hammer;
}

function startMatch() {
  G.score = [0, 0];
  G.endScores = [];
  G.end = 1;
  G.hammer = 0; // Aurora starts with last stone; Sanna throws first.
  startEnd();
  say("First end. Sanna throws first — you hold the hammer.",
    "Mouse aims · wheel/W/S weight · A/D turn · SPACE delivers, then hold to sweep.");
}

function startEnd() {
  G.stones = [];
  G.delivered = null;
  G.trail = [];
  G.effects = [];
  G.stonesLeft = [STONES_PER_END, STONES_PER_END];
  G.throwIndex = 0;
  G.measurePair = null;
  beginTurn();
}

function beginTurn() {
  G.turnTeam = teamToThrow();
  G.delivered = null;
  G.sweeping = 0;
  G.sweepHeld = false;
  G.shoutsLeft = 2;
  if (G.turnTeam === 1) {
    G.aiShot = chooseAiShot(G);
    G.aimY = G.aiShot.aimY;
    G.weight = G.aiShot.weight;
    G.spin = G.aiShot.spin;
    G.shotName = G.aiShot.kind.toUpperCase();
    G.phase = "aiAim";
    G.aiTimer = 1.25;
    say(G.aiShot.call, "Watch her line — sweeping bends it straighter.");
    refreshAimPreview();
  } else {
    G.phase = "aim";
    G.shotName = "DRAW";
    G.weight = 408;
    say(G.throwIndex === 15 ? "Last stone of the end. The club goes quiet."
      : CLUB_LINES[(G.end + G.throwIndex) % CLUB_LINES.length],
      "Mouse aims · wheel/W/S weight · A/D turn · 1-4 calls · SPACE delivers.");
    refreshAimPreview();
  }
  refreshButtons();
}

function refreshAimPreview() {
  const sim = simulateDelivery(G.stones, G.turnTeam, G.aimY, G.weight, G.spin, true);
  G.aimPath = sim.path;
  G.aimEnd = sim.delivered.live ? { x: sim.delivered.x, y: sim.delivered.y } : null;
}

function deliver() {
  const stone = makeStone(G.turnTeam, SHEET.hackX, SHEET.centreY);
  const angle = Math.atan2(G.aimY - SHEET.centreY, SHEET.house.x - SHEET.hackX);
  stone.vx = Math.cos(angle) * G.weight;
  stone.vy = Math.sin(angle) * G.weight;
  stone.spin = G.spin;
  G.stones.push(stone);
  G.delivered = stone;
  G.stonesLeft[G.turnTeam]--;
  G.trail = [];
  G.phase = "sliding";
  G.lastCount = countScore(G.stones.filter((s) => s !== stone));
  ensureAudio();
  deliveryWhoosh();
  if (G.turnTeam === 0) {
    say("Away she goes. Sweep to hold the line — let go to let her curl.",
      "Hold SPACE / mouse to sweep · H to shout HURRY HARD.");
  }
  refreshButtons();
}

function settleStone() {
  const stone = G.delivered;
  setSlideRumble(0);
  // Hog-line rule: a delivery that stops short of the far hog line without
  // touching another stone is taken out of play.
  if (stone && stone.live && !stone.touched && stone.x + SHEET.stoneR < SHEET.farHogX) {
    stone.live = false;
    say("Short of the hog line and touching nothing — that stone comes off.",
      "A little more weight next time, skip.");
    crowdGasp();
  } else if (stone) {
    commentOnRest(stone);
  }
  G.delivered = null;
  G.throwIndex++;
  if (G.throwIndex >= STONES_PER_END * 2) finishEnd();
  else beginTurn();
}

function commentOnRest(stone) {
  const count = countScore(G.stones);
  const before = G.lastCount;
  const mine = stone.team === 0;
  if (count.team === stone.team && count.points > (before.team === stone.team ? before.points : 0)) {
    say(mine ? `Counting ${count.points}! The gallery approves.`
      : `Sanna is counting ${count.points}. The reds look pleased with themselves.`,
      mine ? "Protect it with a guard, or bury another." : "You will need a takeout or a better draw.");
    if (mine) crowdCheer(count.points >= 3);
  } else if (!stone.live) {
    say(mine ? "Through the house and gone. The back boards say hello."
      : "Sanna slides through — a gift, and she knows it.", "Weight is a promise; keep it smaller.");
    if (!mine) crowdCheer(false);
  } else if (inHouse(stone)) {
    say(mine ? "In the house. Now make Sanna work for it."
      : "Sanna sits in the house, waiting behind her guard.", "Closest stone scores — check the dashed ring.");
  } else {
    say(mine ? "A guard, parked in front. Sanna must come around it."
      : "A red guard. The way in just got narrower.", "Guards protect; takeouts answer.");
  }
}

function finishEnd() {
  const count = countScore(G.stones);
  const scored = [0, 0];
  if (count.team !== -1) scored[count.team] = count.points;
  G.score[0] += scored[0];
  G.score[1] += scored[1];
  G.endScores.push(scored);
  // Measuring pair: closest stone of each team, for the calliper lines.
  const sorted = G.stones.filter((s) => s.live && inHouse(s))
    .sort((a, b) => Math.hypot(a.x - SHEET.house.x, a.y - SHEET.house.y)
      - Math.hypot(b.x - SHEET.house.x, b.y - SHEET.house.y));
  const a = sorted[0];
  const b = sorted.find((s) => a && s.team !== a.team);
  G.measurePair = a && b ? [a, b] : null;
  endBell();
  const matchOver = G.end >= G.totalEnds && G.score[0] !== G.score[1];
  if (count.team === -1) {
    G.summaryTitle = `End ${G.end} blanked`;
    G.summaryLines = [
      "Nobody scores. The hammer stays where it is —",
      `${TEAMS[G.hammer].name} keeps last stone, as tradition demands.`,
      `Score: AURORA ${G.score[0]} — ${G.score[1]} EMBER`,
    ];
  } else {
    G.summaryTitle = `${TEAMS[count.team].name} scores ${count.points}`;
    G.summaryLines = [
      count.team === 0 ? "The teal stones were closest when it mattered."
        : "Sanna's reds were closest. She accepts the applause modestly.",
      `Score: AURORA ${G.score[0]} — ${G.score[1]} EMBER`,
      matchOver ? "That settles the match." : `Hammer passes to ${TEAMS[1 - count.team].name}.`,
    ];
    if (count.team === 0) crowdCheer(count.points >= 3);
    G.hammer = 1 - count.team;
  }
  if (matchOver) {
    G.phase = "matchEnd";
    const won = G.score[0] > G.score[1];
    G.summaryTitle = won ? "AURORA WINS THE CLUB CUP" : "EMBER TAKES THE CUP";
    G.summaryLines = [
      `Final score: AURORA ${G.score[0]} — ${G.score[1]} EMBER`,
      won ? "Sanna shakes your hand. \"Good ice,\" she says. \"Better skip.\""
        : "Sanna shakes your hand. \"Rematch next club night. Bring weight.\"",
      "The aurora applauds in green and violet.",
    ];
    say(won ? "Aurora wins at Kiviharju!" : "Ember takes it. The stove is still warm, though.",
      "Rematch, or back to the title screen.");
  } else {
    G.phase = "endSummary";
    say(G.summaryTitle + ".", G.end >= G.totalEnds ? "Tied — one extra end decides it." : "Next end when you are ready.");
  }
  refreshButtons();
}

// ---- buttons ---------------------------------------------------------------

function refreshButtons() {
  const B = [];
  if (G.phase === "title") {
    [4, 6, 8].forEach((n, i) => B.push({
      id: `ends-${n}`, x: 96 + i * 118, y: 452, w: 104, h: 42,
      label: `${n} ENDS`, active: G.totalEnds === n,
    }));
    B.push({ id: "difficulty", x: 96, y: 506, w: 340, h: 42, label: `SANNA: ${G.difficulty.name}` });
    B.push({ id: "start", x: 452, y: 452, w: 150, h: 96, label: "START", sub: "the match", fontSize: 21 });
  } else if (G.phase === "aim") {
    SHOT_PRESETS.forEach((p, i) => B.push({
      id: `preset-${i}`, x: 64 + i * 128, y: 128, w: 118, h: 36,
      label: `${p.key} ${p.name}`, active: G.shotName === p.name, fontSize: 13.5,
    }));
    B.push({ id: "deliver", x: 1024, y: 646, w: 194, h: 56, label: "DELIVER", sub: "space", fontSize: 19 });
  } else if (G.phase === "sliding" && G.turnTeam === 0) {
    B.push({ id: "shout", x: 1024, y: 646, w: 194, h: 56, label: "HURRY HARD!", sub: `H · ${G.shoutsLeft} shouts left`, fontSize: 17 });
  } else if (G.phase === "endSummary") {
    B.push({ id: "next-end", x: 520, y: 420, w: 240, h: 54, label: G.end >= G.totalEnds ? "EXTRA END" : "NEXT END", fontSize: 18 });
  } else if (G.phase === "matchEnd") {
    B.push({ id: "rematch", x: 292, y: 492, w: 180, h: 52, label: "REMATCH", fontSize: 17 });
    B.push({ id: "title", x: 492, y: 492, w: 180, h: 52, label: "TITLE", fontSize: 17 });
  } else if (G.phase === "help") {
    B.push({ id: "close-help", x: 540, y: 516, w: 200, h: 48, label: "BACK TO ICE", fontSize: 16 });
  }
  G.buttons = B;
}

function pressButton(id) {
  ensureAudio();
  uiClick();
  if (id.startsWith("ends-")) { G.totalEnds = Number(id.slice(5)); refreshButtons(); }
  else if (id === "difficulty") {
    G.difficultyIndex = (G.difficultyIndex + 1) % DIFFICULTIES.length;
    G.difficulty = DIFFICULTIES[G.difficultyIndex];
    say(`Sanna, ${G.difficulty.name.toLowerCase()}: ${G.difficulty.blurb}.`, G.hint);
    refreshButtons();
  }
  else if (id === "start") startMatch();
  else if (id.startsWith("preset-")) callPreset(Number(id.slice(7)));
  else if (id === "deliver" && G.phase === "aim") deliver();
  else if (id === "shout") shout();
  else if (id === "next-end") { G.end++; startEnd(); say(`End ${G.end}. ${TEAMS[G.hammer].name} holds the hammer.`, G.hint); }
  else if (id === "rematch") startMatch();
  else if (id === "title") { G.phase = "title"; refreshButtons(); }
  else if (id === "close-help") { G.phase = G.helpReturn || "title"; refreshButtons(); }
}

function callPreset(i) {
  const preset = SHOT_PRESETS[i];
  G.shotName = preset.name;
  G.weight = preset.weight;
  say(`${preset.name}: ${preset.blurb}.`, "Adjust aim, weight and turn, then deliver.");
  refreshAimPreview();
  refreshButtons();
}

function shout() {
  if (G.phase !== "sliding" || G.turnTeam !== 0 || G.shoutsLeft <= 0) return;
  G.shoutsLeft--;
  G.shoutTimer = 1.25;
  ensureAudio();
  skipShout();
  say("HURRY HARD! The sweepers dig in.", "That shout buys distance and holds the line.");
  refreshButtons();
}

// ---- input -----------------------------------------------------------------

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * VIEW.w / rect.width,
    y: (ev.clientY - rect.top) * VIEW.h / rect.height,
  };
}

canvas.addEventListener("pointermove", (ev) => {
  G.mouse = { ...canvasPoint(ev), down: G.mouse.down };
  if (G.phase === "aim") {
    G.aimY = clamp(G.mouse.y, SHEET.top + 26, SHEET.bottom - 26);
    refreshAimPreview();
  }
});

canvas.addEventListener("pointerdown", (ev) => {
  ensureAudio();
  const p = canvasPoint(ev);
  G.mouse = { ...p, down: true };
  const button = G.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (button) { pressButton(button.id); return; }
  if (G.phase === "sliding" && G.turnTeam === 0) G.sweepHeld = true;
});

window.addEventListener("pointerup", () => {
  G.mouse.down = false;
  G.sweepHeld = false;
});

canvas.addEventListener("wheel", (ev) => {
  if (G.phase !== "aim") return;
  ev.preventDefault();
  G.weight = clamp(G.weight - Math.sign(ev.deltaY) * 9, WEIGHT.min, WEIGHT.max);
  G.shotName = "CUSTOM";
  refreshAimPreview();
  refreshButtons();
}, { passive: false });

window.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if (key === " ") ev.preventDefault();
  if (ev.repeat) return;
  ensureAudio();
  if (key === "m") { say(toggleMute() ? "Sound off. The ice whispers instead." : "Sound on.", G.hint); return; }
  if (key === "?" || key === "h" && G.phase !== "sliding") {
    if (G.phase !== "help") { G.helpReturn = G.phase; G.phase = "help"; refreshButtons(); }
    return;
  }
  if (key === "escape" && G.phase === "help") { pressButton("close-help"); return; }
  if (key === "r" && G.phase !== "title") { startMatch(); return; }
  if (G.phase === "title" && (key === "enter" || key === " ")) { startMatch(); return; }
  if (G.phase === "aim") {
    if (key === " " || key === "enter") deliver();
    else if (key === "a") { G.spin = -1; refreshAimPreview(); }
    else if (key === "d") { G.spin = 1; refreshAimPreview(); }
    else if (key === "w") { G.weight = clamp(G.weight + 9, WEIGHT.min, WEIGHT.max); G.shotName = "CUSTOM"; refreshAimPreview(); refreshButtons(); }
    else if (key === "s") { G.weight = clamp(G.weight - 9, WEIGHT.min, WEIGHT.max); G.shotName = "CUSTOM"; refreshAimPreview(); refreshButtons(); }
    else if (key === "arrowup") { G.aimY = clamp(G.aimY - 7, SHEET.top + 26, SHEET.bottom - 26); refreshAimPreview(); }
    else if (key === "arrowdown") { G.aimY = clamp(G.aimY + 7, SHEET.top + 26, SHEET.bottom - 26); refreshAimPreview(); }
    else if (["1", "2", "3", "4"].includes(key)) callPreset(Number(key) - 1);
  } else if (G.phase === "sliding") {
    if (key === " ") G.sweepHeld = true;
    else if (key === "h") shout();
  } else if (G.phase === "endSummary" && (key === "enter" || key === " ")) pressButton("next-end");
  else if (G.phase === "matchEnd" && key === "enter") startMatch();
});

window.addEventListener("keyup", (ev) => {
  if (ev.key === " ") G.sweepHeld = false;
});

// ---- simulation ------------------------------------------------------------

let brushSoundTimer = 0;

function update(dt) {
  if (G.frozen) return;
  G.time += dt;
  for (const e of G.effects) e.t += dt;
  G.effects = G.effects.filter((e) => e.t < 0.55);
  for (const p of G.trail) p.a -= dt * 0.055;
  G.trail = G.trail.filter((p) => p.a > 0.02).slice(-260);

  if (G.phase === "aiAim") {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) deliver();
    return;
  }
  if (G.phase !== "sliding") return;

  // Sweeping: held by the player, shouted by the skip, or worked by
  // Sanna's sweepers on her own stones when the weight looks light.
  let want = 0;
  if (G.turnTeam === 0) {
    if (G.sweepHeld || G.mouse.down) want = 1;
    if (G.shoutTimer > 0) { G.shoutTimer -= dt; want = 1; }
  } else if (G.delivered && G.delivered.live) {
    const s = G.delivered;
    const light = G.aiShot && G.aiShot.weight < 520;
    want = light && s.x < SHEET.house.x - 60 && Math.sin(G.time * 2.1) > -0.25 ? 0.85 : 0;
  }
  G.sweeping += clamp(want - G.sweeping, -dt * 3.2, dt * 2.6);
  G.sweeping = clamp(G.sweeping, 0, 1);

  const sub = 3;
  for (let i = 0; i < sub; i++) {
    const impacts = stepStones(G.stones, dt / sub, G.sweeping, G.delivered);
    for (const hit of impacts) {
      G.effects.push({ x: hit.x, y: hit.y, t: 0, power: hit.power, seed: Math.random() * 6 });
      stoneClack(hit.power);
    }
  }
  const stone = G.delivered;
  if (stone && stone.live && speedOf(stone) > 24) {
    setSlideRumble(clamp(speedOf(stone) / 620, 0, 1));
    if (G.sweeping > 0.22) {
      const speed = speedOf(stone) || 1;
      G.trail.push({
        x: stone.x + stone.vx / speed * 30,
        y: stone.y + stone.vy / speed * 30,
        a: 0.35 + G.sweeping * 0.65,
      });
      brushSoundTimer -= dt;
      if (brushSoundTimer <= 0) { brushSwish(G.sweeping); brushSoundTimer = 0.24; }
    }
  }
  if (!anyMoving(G.stones)) settleStone();
}

function render() {
  drawBackdrop(ctx, G.time);
  drawSheet(ctx, G);
  drawScoreboard(ctx, G);
  drawControlBar(ctx, G);
  if (G.phase === "title") drawTitlePanel(ctx, G);
  if (G.phase === "help") drawHelpPanel(ctx, G);
  if (G.phase === "endSummary") drawEndSummary(ctx, G);
  if (G.phase === "matchEnd") drawMatchEnd(ctx, G);
  // Title and summary buttons sit on their panels, above the control bar.
  if (["title", "help", "endSummary", "matchEnd"].includes(G.phase)) {
    for (const b of G.buttons) drawButton(ctx, b, G);
  }
}

// Deterministic screenshot scenes (?shot=cover|sweep|house|result) pose the
// real game state; normal play never touches them.
const shotName = new URLSearchParams(location.search).get("shot");
if (shotName) applyShotScene(G, shotName, refreshAimPreview);
refreshButtons();
render();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small read-only handle for local play-testing.
window.__aurora = () => ({
  phase: G.phase, end: G.end, hammer: G.hammer, score: [...G.score],
  stonesLeft: [...G.stonesLeft], liveStones: G.stones.filter((s) => s.live).length,
  turnTeam: G.turnTeam, ticker: G.ticker,
});
