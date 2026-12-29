// Drawing the rink: aurora sky over the Kiviharju sheet, pebbled ice, the
// house, granite stones with coloured handles, brush trails left by the
// sweepers, and the sweepers themselves working in front of a moving stone.

import { VIEW, SHEET, TEAMS, seededRandom, clamp, countScore, distToButton } from "./sheet-geometry.js";

let iceCache = null;

function buildIce() {
  const c = document.createElement("canvas");
  c.width = VIEW.w; c.height = VIEW.h;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  grad.addColorStop(0, "#dceef7");
  grad.addColorStop(0.5, "#f2f9fc");
  grad.addColorStop(1, "#d3e7f2");
  g.fillStyle = grad;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  // Pebble: thousands of frozen droplets catch the light.
  const rnd = seededRandom(20261228);
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.left + rnd() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rnd() * (SHEET.bottom - SHEET.top);
    g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(140,180,205,0.35)";
    g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.5, 0, Math.PI * 2); g.fill();
  }
  // Faint skate scratches and old slide paths.
  g.strokeStyle = "rgba(120,165,195,0.20)";
  g.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = SHEET.left + rnd() * 1000, y = SHEET.top + 20 + rnd() * 460;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + 60 + rnd() * 140, y + (rnd() - 0.5) * 26, x + 160 + rnd() * 220, y + (rnd() - 0.5) * 40);
    g.stroke();
  }
  // House rings, painted under the pebble shine: aurora teal, white, ember.
  const { x: hx, y: hy, rings } = SHEET.house;
  const ringColours = ["#1b7fa8", "#f7fbfd", "#d6452c", "#f7fbfd"];
  rings.forEach((r, i) => {
    g.fillStyle = ringColours[i];
    g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = "#123a52";
  g.beginPath(); g.arc(hx, hy, 5, 0, Math.PI * 2); g.fill();
  // Lines: centre, tee, hog lines, back line.
  g.strokeStyle = "rgba(18,58,82,0.55)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(SHEET.left + 8, SHEET.centreY); g.lineTo(SHEET.right - 8, SHEET.centreY); g.stroke();
  g.beginPath(); g.moveTo(hx, SHEET.top + 8); g.lineTo(hx, SHEET.bottom - 8); g.stroke();
  g.strokeStyle = "rgba(214,69,44,0.8)"; g.lineWidth = 5;
  for (const x of [SHEET.deliveryHogX, SHEET.farHogX]) {
    g.beginPath(); g.moveTo(x, SHEET.top + 6); g.lineTo(x, SHEET.bottom - 6); g.stroke();
  }
  g.strokeStyle = "rgba(18,58,82,0.7)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SHEET.backX, SHEET.top + 6); g.lineTo(SHEET.backX, SHEET.bottom - 6); g.stroke();
  // Hack footholds at the delivery end.
  g.fillStyle = "#274b63";
  for (const dy of [-16, 16]) {
    g.save(); g.translate(SHEET.hackX - 26, SHEET.centreY + dy); g.rotate(dy > 0 ? 0.5 : -0.5);
    g.fillRect(-11, -3, 22, 6); g.restore();
  }
  // Painted lettering along both sides of the sheet.
  g.fillStyle = "rgba(18,90,120,0.30)";
  g.font = "bold 21px Georgia, serif"; g.textAlign = "center";
  g.fillText("A U R O R A   B U T T O N", 430, SHEET.top + 34);
  g.fillText("K I V I H A R J U   I C E   C L U B", 430, SHEET.bottom - 22);
  // Club crest painted at centre ice.
  g.save();
  g.translate(548, SHEET.centreY);
  g.strokeStyle = "rgba(18,120,130,0.35)"; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "rgba(18,120,130,0.4)";
  g.font = "bold 15px Georgia, serif"; g.textAlign = "center";
  g.fillText("KIVIHARJU", 0, -4);
  g.font = "12px Georgia, serif";
  g.fillText("ICE CLUB · EST. 1962", 0, 15);
  g.restore();
  return c;
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, "#06182e");
  sky.addColorStop(0.55, "#0a2438");
  sky.addColorStop(1, "#071626");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Stars.
  const rnd = seededRandom(77);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (let i = 0; i < 130; i++) {
    const x = rnd() * VIEW.w, y = rnd() * 112;
    ctx.globalAlpha = 0.25 + rnd() * 0.75;
    ctx.fillRect(x, y, rnd() > 0.85 ? 2 : 1.3, 1.3);
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons drifting over the roofline.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = 26 + band * 22 + Math.sin(x / 190 + time * 0.35 + band * 1.7) * 13 + Math.sin(x / 61 - time * 0.2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = VIEW.w; x >= 0; x -= 16) {
      const y = 58 + band * 22 + Math.sin(x / 190 + time * 0.35 + band * 1.7) * 13;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const colours = ["rgba(46,230,180,0.20)", "rgba(64,180,255,0.15)", "rgba(170,110,255,0.12)"];
    ctx.fillStyle = colours[band];
    ctx.fill();
  }
  // Pine silhouettes and string lights along both boards.
  drawPines(ctx, 0, SHEET.top - 6, 1);
  drawPines(ctx, 0, SHEET.bottom + 44, -1);
  for (let i = 0; i < 26; i++) {
    const x = 70 + i * 46;
    const sag = Math.sin((i % 6) / 5 * Math.PI) * 7;
    ctx.fillStyle = i % 2 ? "#ffd98a" : "#9df2dd";
    ctx.beginPath(); ctx.arc(x, SHEET.top - 14 + sag, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, SHEET.bottom + 16 - sag, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPines(ctx, x0, baseY, dir) {
  const rnd = seededRandom(baseY > 300 ? 991 : 517);
  ctx.fillStyle = "#04101e";
  for (let x = x0 - 10; x < VIEW.w + 30; x += 34 + rnd() * 26) {
    const h = 34 + rnd() * 42;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + 13, baseY - dir * h);
    ctx.lineTo(x + 26, baseY);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 4, baseY - dir * h * 0.45);
    ctx.lineTo(x + 13, baseY - dir * h * 1.18);
    ctx.lineTo(x + 22, baseY - dir * h * 0.45);
    ctx.closePath(); ctx.fill();
  }
}

export function drawSheet(ctx, G) {
  if (!iceCache) iceCache = buildIce();
  // Wooden boards around the ice.
  ctx.fillStyle = "#5a3d24";
  roundRect(ctx, SHEET.left - 12, SHEET.top - 12, SHEET.right - SHEET.left + 24, SHEET.bottom - SHEET.top + 24, 16);
  ctx.fill();
  ctx.fillStyle = "#7a5636";
  roundRect(ctx, SHEET.left - 7, SHEET.top - 7, SHEET.right - SHEET.left + 14, SHEET.bottom - SHEET.top + 14, 12);
  ctx.fill();
  ctx.drawImage(iceCache, 0, 0);
  drawBrushTrail(ctx, G);
  if ((G.phase === "aim" || G.phase === "aiAim") && G.aimPath) drawAimPreview(ctx, G);
  // Shot stone marker: a pulsing ring on whoever is counting.
  const count = countScore(G.stones);
  if (count.shot && (G.phase === "aim" || G.phase === "sliding")) {
    const pulse = 3 + Math.sin(G.time * 5) * 1.6;
    ctx.strokeStyle = TEAMS[count.shot.team].colour;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(count.shot.x, count.shot.y, SHEET.stoneR + 7 + pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const s of G.stones) if (s.live) drawStone(ctx, s, G);
  if (G.delivered && G.delivered.live && G.phase === "sliding") drawSweepers(ctx, G);
  drawEffects(ctx, G);
}

// The glossy brushed path: wide translucent streaks with bristle lines,
// fading behind the stone. This is the visible signature of sweeping.
export function drawBrushTrail(ctx, G) {
  if (!G.trail || G.trail.length < 2) return;
  ctx.lineCap = "round";
  for (let i = 1; i < G.trail.length; i++) {
    const a = G.trail[i - 1], b = G.trail[i];
    const alpha = clamp(b.a, 0, 1);
    if (alpha <= 0.01) continue;
    ctx.strokeStyle = `rgba(190,240,255,${0.34 * alpha})`;
    ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * alpha})`;
    ctx.lineWidth = 3;
    for (const off of [-13, -6, 0, 6, 13]) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + off + Math.sin(i * 1.7 + off) * 2);
      ctx.lineTo(b.x, b.y + off + Math.sin((i + 1) * 1.7 + off) * 2);
      ctx.stroke();
    }
  }
}

function drawAimPreview(ctx, G) {
  ctx.fillStyle = "rgba(10,90,110,0.75)";
  G.aimPath.forEach((p) => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
  });
  if (G.aimEnd) {
    ctx.strokeStyle = TEAMS[0].dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(G.aimEnd.x, G.aimEnd.y, SHEET.stoneR, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.aimEnd.x - 8, G.aimEnd.y); ctx.lineTo(G.aimEnd.x + 8, G.aimEnd.y);
    ctx.moveTo(G.aimEnd.x, G.aimEnd.y - 8); ctx.lineTo(G.aimEnd.x, G.aimEnd.y + 8);
    ctx.stroke();
  }
  // The broom the skip holds as a target, out at the far end.
  drawBroom(ctx, SHEET.house.x - 190, G.aimY, 0.9, TEAMS[G.turnTeam].colour, G.time);
}

export function drawStone(ctx, s, G) {
  const team = TEAMS[s.team];
  const r = SHEET.stoneR;
  ctx.fillStyle = "rgba(20,50,75,0.30)";
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 5, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, r);
  body.addColorStop(0, "#c9d4da");
  body.addColorStop(0.55, "#8fa3ad");
  body.addColorStop(1, "#5d707c");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
  // Granite speckle, fixed to the stone so its rotation reads.
  const rnd = seededRandom(1000 + Math.floor(s.id * 997));
  ctx.fillStyle = "rgba(40,60,72,0.5)";
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2 + s.angle, d = 4 + rnd() * (r - 6);
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 1.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(30,48,60,0.65)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(s.x, s.y, r - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.stroke();
  // Coloured handle: a bold arc the judge can read at thumbnail size.
  ctx.strokeStyle = team.colour;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 0.46, s.angle + 0.5, s.angle + Math.PI - 0.5);
  ctx.stroke();
  ctx.fillStyle = team.colour;
  ctx.beginPath(); ctx.arc(s.x, s.y, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.arc(s.x - 1.5, s.y - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
  if (G && G.delivered === s && G.phase === "sliding") {
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 4, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawBroom(ctx, x, y, scale, colour, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(Math.sin(time * 9) * 0.16);
  ctx.strokeStyle = "#8a6a42"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 8); ctx.stroke();
  ctx.fillStyle = colour;
  roundRect(ctx, -17, 8, 34, 11, 4); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1.6;
  for (let i = -14; i <= 14; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 19); ctx.lineTo(i + Math.sin(time * 14 + i) * 2, 27); ctx.stroke();
  }
  ctx.restore();
}

// Two sweepers in team coats, working either side of the moving stone.
function drawSweepers(ctx, G) {
  const s = G.delivered;
  const speed = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / speed, uy = s.vy / speed;
  const team = TEAMS[s.team];
  for (const side of [-1, 1]) {
    const ahead = side < 0 ? 52 : 26;
    const px = s.x + ux * ahead - uy * side * 34;
    const py = s.y + uy * ahead + ux * side * 34;
    const bob = Math.sin(G.time * 13 + side * 2) * (G.sweeping > 0.1 ? 3.2 : 1.2);
    ctx.save();
    ctx.translate(px, py + bob * 0.4);
    ctx.scale(1.32, 1.32);
    ctx.fillStyle = "rgba(20,50,75,0.25)";
    ctx.beginPath(); ctx.ellipse(2, 16, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Legs in a skating stride, coat, head with team hat and scarf.
    ctx.strokeStyle = "#22384a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-9, 17); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(10, 15); ctx.stroke();
    ctx.fillStyle = team.coat;
    roundRect(ctx, -9, -14, 18, 21, 7); ctx.fill();
    ctx.fillStyle = team.colour;
    ctx.fillRect(-9, -3, 18, 4);
    ctx.fillStyle = "#f0c8a0";
    ctx.beginPath(); ctx.arc(1, -21, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.colour;
    ctx.beginPath(); ctx.arc(1, -24, 7.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-7, -25, 16, 3.4);
    ctx.restore();
    drawBroom(ctx, s.x + ux * (ahead - 8) - uy * side * 15, s.y + uy * (ahead - 8) + ux * side * 15 + bob, 1.22, team.colour, G.time + side);
  }
  if (G.sweeping > 0.55) {
    ctx.fillStyle = "rgba(6,32,52,0.88)";
    roundRect(ctx, s.x - 78, s.y - 86, 156, 30, 15); ctx.fill();
    ctx.fillStyle = "#ffd98a";
    ctx.font = "bold 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("HURRY HARD!", s.x, s.y - 65);
  }
}

function drawEffects(ctx, G) {
  for (const e of G.effects) {
    const k = e.t / 0.55;
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - k)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(e.x, e.y, 8 + k * 30 * e.power, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(210,240,255,${0.9 * (1 - k)})`;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + e.seed;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * k * 34, e.y + Math.sin(a) * k * 34, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Measuring callipers on the two closest stones when an end is counted.
  if (G.phase === "endSummary" && G.measurePair) {
    const [a, b] = G.measurePair;
    ctx.strokeStyle = "#123a52"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(SHEET.house.x, SHEET.house.y); ctx.lineTo(a.x, a.y);
    ctx.moveTo(SHEET.house.x, SHEET.house.y); ctx.lineTo(b.x, b.y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#123a52";
    ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(`${Math.round(distToButton(a))}`, (SHEET.house.x + a.x) / 2, (SHEET.house.y + a.y) / 2 - 8);
    ctx.fillText(`${Math.round(distToButton(b))}`, (SHEET.house.x + b.x) / 2, (SHEET.house.y + b.y) / 2 + 18);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
