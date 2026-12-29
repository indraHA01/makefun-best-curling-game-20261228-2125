// Sheet geometry and match constants for Aurora Button.
// The sheet runs left (hack) to right (house) so a whole end fits one screen.

export const VIEW = { w: 1280, h: 720 };

export const SHEET = {
  left: 54, right: 1226, top: 116, bottom: 624,
  centreY: 370,
  hackX: 148,
  deliveryHogX: 336,
  farHogX: 752,
  teeX: 1016,
  backX: 1196,
  house: { x: 1016, y: 370, rings: [168, 112, 60, 24] },
  stoneR: 17,
};

export const TEAMS = [
  { id: 0, name: "AURORA", skip: "You, skip of the Aurora rink", colour: "#12b5a5", dark: "#067a70", light: "#8ff2df", coat: "#0d6e7e" },
  { id: 1, name: "EMBER", skip: "Sanna Ember, visiting skip", colour: "#e8492f", dark: "#9c2716", light: "#ffb59d", coat: "#8e2f22" },
];

export const STONES_PER_END = 8;
export const WEIGHT = { min: 235, max: 815 }; // delivery speed, px per second
export const FRICTION = 96;                   // ice deceleration, px per second^2
export const CURL = 2950;                     // lateral curl strength, grows as speed falls
export const RESTITUTION = 0.94;              // granite on granite

export const SHOT_PRESETS = [
  { key: "1", name: "DRAW", weight: 408, blurb: "slide into the house and stop" },
  { key: "2", name: "GUARD", weight: 352, blurb: "park in front of the house" },
  { key: "3", name: "TAKEOUT", weight: 665, blurb: "remove their stone, stay or roll" },
  { key: "4", name: "FREEZE", weight: 420, blurb: "come to rest touching theirs" },
];

export const DIFFICULTIES = [
  { name: "CLUB NIGHT", aimError: 15, weightError: 17, blurb: "Sanna is friendly and a little loose" },
  { name: "SKIP'S GAME", aimError: 8, weightError: 9, blurb: "a proper club match" },
  { name: "AURORA PRO", aimError: 3.5, weightError: 4.5, blurb: "Sanna rarely misses her broom" },
];

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function distToButton(stone) { return dist(stone.x, stone.y, SHEET.house.x, SHEET.house.y); }
export function inHouse(stone) { return distToButton(stone) <= SHEET.house.rings[0] + SHEET.stoneR; }

// Small seeded generator so the pebbled ice is identical on every load.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Who is counting right now, and how many: closest stone's team scores every
// stone of theirs that beats the other team's best. Pure function of stones.
export function countScore(stones) {
  const live = stones.filter((s) => s.live && inHouse(s));
  if (!live.length) return { team: -1, points: 0, shot: null };
  const sorted = [...live].sort((a, b) => distToButton(a) - distToButton(b));
  const shot = sorted[0];
  const rivalBest = sorted.find((s) => s.team !== shot.team);
  const limit = rivalBest ? distToButton(rivalBest) : Infinity;
  const points = sorted.filter((s) => s.team === shot.team && distToButton(s) < limit).length;
  return { team: shot.team, points, shot };
}
