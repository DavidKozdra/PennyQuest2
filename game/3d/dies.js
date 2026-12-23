// Penny Quest's two original dies. Work in a 512-unit square at any output
// resolution. Red encodes surface height, green residue and blue oxidation.
// This lets one strike supply the lit metal, the relief map and small previews.
import { tau } from "./art";

const field = "#590000";
const raised = "#dc0000";

function randomFor(id) {
  // Separate from both the game's roll stream and the table's motion stream.
  // The same penny should have the same little nicks after loading a save.
  let state = 2166136261;
  for (const c of String(id))
    state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function oval(ctx, x, y, rx, ry = rx, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, tau);
  ctx.fill();
}

function ring(ctx, radius, width, color) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.stroke();
}

function legend(ctx, words, radius, step, reverse = false) {
  for (let i = 0; i < words.length; i++) {
    ctx.save();
    ctx.rotate((i - (words.length - 1) / 2) * (reverse ? -step : step));
    ctx.fillText(words[i], 0, reverse ? radius : -radius);
    ctx.restore();
  }
}

// A pair of curved wheat stalks. The valleys between grains stay unstruck.
function wheat(ctx) {
  ctx.lineWidth = 4;
  ctx.strokeStyle = ctx.fillStyle;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.arc(0, 0, 181, -0.48, 1.2);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate(0.91 - i * 0.15);
      for (const sign of [-1, 1])
        oval(ctx, 181 + 11 * sign, 0, 5.4, 16, sign * 0.49);
      ctx.restore();
    }
    ctx.restore();
  }
}

function front(ctx, ghost, chip) {
  ctx.fillStyle = ghost ? "#9c0000" : raised;
  ctx.font = "bold 53px Georgia, serif";
  legend(ctx, "LIBERTY", 178, 0.281);
  ctx.font = "bold 215px Georgia, serif";
  ctx.fillText("1¢", -4, -17, 278);
  if (ghost) return;
  wheat(ctx);

  if (chip) {
    // A sliver of broken die fills the gap between B and E in LIBERTY.
    ctx.save();
    ctx.rotate(-0.141);
    ctx.fillStyle = "#fb0000";
    ctx.beginPath();
    ctx.moveTo(-4, -197);
    for (const [x, y] of [
      [5, -194],
      [4, -185],
      [8, -180],
      [5, -168],
      [7, -159],
      [-6, -158],
      [-4, -170],
      [-9, -181],
      [-4, -187],
    ])
      ctx.lineTo(x, y);
    ctx.fill();
    ctx.restore();
  }
}

function dateAndMint(ctx, coin, ghost) {
  ctx.fillStyle = ghost ? "#9c0000" : raised;
  ctx.font =
    coin.variety === "Small Date"
      ? "bold 40px Georgia, serif"
      : "bold 54px Georgia, serif";
  ctx.fillText(coin.year, 0, 110, 145);
  if (ghost) return;
  const punched = coin.marks.includes("Repunched Mint Mark");
  // Unlettered Philadelphia pennies use the collection's P on a repunch.
  const mint = coin.mint || (punched ? "P" : "");
  ctx.font = "bold 53px Georgia, serif";
  if (punched) {
    ctx.fillStyle = "#aa0000";
    ctx.fillText(mint, -19, 176, 55);
  }
  ctx.fillStyle = raised;
  ctx.fillText(mint, punched ? 6 : 0, 165, 55);
}

function reverse(ctx, closeAM) {
  ctx.fillStyle = raised;
  ctx.font = "bold 40px Georgia, serif";
  legend(
    ctx,
    closeAM ? "KOZDRAMINT" : "KOZDRA MINT",
    187,
    closeAM ? 0.175 : 0.216,
  );
  ctx.font = "bold 44px Georgia, serif";
  legend(ctx, "ONE CENT", 179, 0.243, true);
  // A mountain range, setting sun and firs from Raymond's valley.
  oval(ctx, 49, -73, 46);
  const ridge = new Path2D("M-166 55 L-84 -86 L-46 -40 L-6 -118 L104 55 Z");
  ctx.fillStyle = "#a40000";
  ctx.fill(ridge);
  ctx.fillStyle = raised;
  ctx.fill(
    new Path2D(
      "M-166 55 L-84 -86 L-89 -35 L-66 -27 L-94 12 L-78 55 Z M-91 55 L-6 -118 L-14 -60 L5 -34 L-25 4 L-7 55 Z",
    ),
  );
  ctx.fillStyle = "#380000";
  ctx.fill(new Path2D("M-151 55 Q-35 17 100 36 L151 55 Q0 86 -151 55"));
  ctx.fillStyle = raised;
  for (const [x, y, s] of [
    [137, 46, 0.67],
    [96, 66, 0.96],
    [-125, 90, 0.68],
    [-78, 105, 0.98],
    [-42, 112, 0.55],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fill(
      new Path2D(
        "M-5 0 V-20 H-40 L-19 -57 H-31 L-13 -90 H-21 L0 -138 L21 -90 H13 L31 -57 H19 L40 -20 H5 V0 Z",
      ),
    );
    ctx.restore();
  }
  ctx.fillRect(-12, 88, 99, 5);
  ctx.fillRect(10, 103, 39, 4);
}

// Cache the shared relief without any per-penny data. Even a batch full of
// different years only needs the wreath, legend and ridges drawn once.
const plates = new Map();
function plate(size, back, double, chip, closeAM) {
  const key = [size, back, double, chip, closeAM].join("-");
  if (plates.has(key)) return plates.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.scale(size / 512, size / 512);
  ctx.translate(256, 256);
  ctx.fillStyle = field;
  oval(ctx, 0, 0, 246);
  ring(ctx, 238, 13, "#cf0000");
  ring(ctx, 228, 3.5, "#360000");
  ctx.fillStyle = "#aa0000";
  for (let i = 0; i < 96; i++)
    oval(
      ctx,
      218 * Math.cos((i * tau) / 96),
      218 * Math.sin((i * tau) / 96),
      3,
    );
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (back) reverse(ctx, closeAM);
  else {
    if (double) {
      // The secondary impression is strongest at the periphery.
      ctx.save();
      ctx.rotate(-0.079);
      ctx.translate(-7, 4);
      front(ctx, true, false);
      ctx.restore();
    }
    front(ctx, false, chip);
  }
  plates.set(key, canvas);
  return canvas;
}

// Positions in the same die coordinates as the artwork, plus the loupe's
// magnification. A misstrike moves the lettering but not later surface damage.
const driftX = 97,
  driftY = 12;
function pawCenter(coin) {
  return coin.marks.includes("Mystery Goo") ? [49, -61] : [74, -34];
}

export function markDetail(coin, mark) {
  const shifted = coin.marks.includes("Off-Center 25%");
  const x = shifted ? driftX : 0,
    y = shifted ? driftY : 0;
  switch (mark) {
    case "Double Die Obverse":
      return [x - 45, y - 152, 2.2];
    case "BIE Error":
      return [x - 25, y - 169, 3.4];
    case "Repunched Mint Mark":
      return [x - 7, y + 152, 3.2];
    case "Off-Center 25%":
      return [-119, 0, 1.85];
    case "Zinc Bubbles":
      return [-40, -38, 2.15];
    case "Mystery Goo":
      return [80, 32, 2.2];
    case "Raymond Mark": {
      const [px, py] = pawCenter(coin);
      return [px, py - 19, 2.5];
    }
    case "Smudge Mark":
      return [-85, 40, 1.83];
    default:
      return [0, 0, 1];
  }
}

function strike(ctx, coin, size, back) {
  if (coin.marks.includes("Off-Center 25%")) {
    // Two equal circles separated by about .395 radii leave a quarter of
    // the blank bare. Mirror X on the back so both dies miss the same edge.
    ctx.translate(back ? -driftX : driftX, driftY);
  }
  const double =
    !back &&
    (coin.variety === "DDO" || coin.marks.includes("Double Die Obverse"));
  const chip = !back && coin.marks.includes("BIE Error");
  const closeAM = back && coin.variety === "Close AM";
  ctx.drawImage(plate(size, back, double, chip, closeAM), -256, -256, 512, 512);
  if (back) {
    if (coin.variety === "VDB") {
      ctx.font = "bold 24px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = raised;
      ctx.fillText("V.D.B.", 0, 137);
    }
    return;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (double) {
    ctx.save();
    ctx.rotate(-0.079);
    ctx.translate(-7, 4);
    dateAndMint(ctx, coin, true);
    ctx.restore();
  }
  dateAndMint(ctx, coin, false);
}

function blisters(ctx, rng) {
  for (let i = 0; i < 21; i++) {
    const x = -127 + rng() * 175,
      y = -109 + rng() * 145;
    const r = i < 5 ? 13 + rng() * 9 : 2 + rng() * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.83);
    ctx.scale(i % 6 === 1 ? 1.7 : 1, 1);
    const dome = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    dome.addColorStop(0, "#ff0000");
    dome.addColorStop(0.52, "#c60000");
    dome.addColorStop(0.91, "#56000a");
    dome.addColorStop(1, "#380017");
    ctx.fillStyle = dome;
    oval(ctx, 0, 0, r);
    ctx.restore();
  }
}

function paw(ctx, coin) {
  // A recessed paw counterstamp with displaced metal around its lip.
  ctx.save();
  ctx.translate(...pawCenter(coin));
  ctx.rotate(0.38);
  for (const lip of [4, 0]) {
    ctx.fillStyle = lip ? "#ff0000" : "#170078";
    oval(ctx, 0, 22, 47 + lip, 30 + lip);
    oval(ctx, 0, 5, 30 + lip, 23 + lip);
    for (let i = -2; i <= 2; i++) {
      const y = -44 + i * i * 6;
      oval(ctx, i * 27, y, 10 + lip * 0.72, 18 + lip, i * 0.25);
      oval(ctx, i * 32, y - 29, 3 + lip * 0.5, 8 + lip * 0.5, i * 0.25);
    }
  }
  ctx.restore();
}

function residue(ctx, rng) {
  const spill = new Path2D(
    "M52 0 C39 -29 87 -41 98 -21 C118 12 146 -1 147 29 C148 56 118 56 130 79 C141 115 94 116 76 79 C59 50 28 83 18 49 C10 25 62 28 52 0",
  );
  const gel = ctx.createRadialGradient(85, 36, 5, 85, 36, 84);
  gel.addColorStop(0, "#59c42d");
  gel.addColorStop(0.77, "#a6ff00");
  gel.addColorStop(1, "#76ee1b");
  ctx.fillStyle = gel;
  ctx.fill(spill);
  ctx.strokeStyle = "#6bc02c";
  ctx.lineWidth = 5;
  ctx.stroke(spill);
  for (let i = 0; i < 13; i++) {
    const a = rng() * tau;
    oval(ctx, 82 + 80 * Math.cos(a), 35 + 87 * Math.sin(a), 2 + rng() * 9);
  }
  ctx.strokeStyle = "#efff00";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(60, -9);
  ctx.quadraticCurveTo(67, -26, 84, -18);
  ctx.moveTo(27, 48);
  ctx.quadraticCurveTo(30, 37, 49, 36);
  ctx.stroke();
}

function smudge(ctx, rng) {
  // A tarnished thumbprint. Broken arcs let lettering show through the oils.
  ctx.save();
  ctx.translate(-85, 43);
  ctx.rotate(-0.59);
  ctx.scale(0.81, 1.18);
  const oil = ctx.createRadialGradient(0, 0, 0, 0, 0, 127);
  oil.addColorStop(0, "#2700e56d");
  oil.addColorStop(0.68, "#3200e55c");
  oil.addColorStop(1, "#3100e500");
  ctx.fillStyle = oil;
  oval(ctx, 0, 0, 127);
  ctx.strokeStyle = "#3500ff97";
  ctx.lineCap = "round";
  for (let i = 1; i <= 17; i++) {
    ctx.beginPath();
    ctx.lineWidth = 2.4 + rng() * 1.7;
    const end = 6.4 + rng() * 1.3;
    for (let t = 1.15 + rng() * 0.55; t < end; t += 0.076) {
      const radius =
        i * (6.2 + Math.sin(t * 3 + 0.2) * 0.35 + Math.cos(t * 5) * 0.19) +
        rng();
      const x = radius * Math.cos(t);
      const y = radius * Math.sin(t) + i * 2 - 25;
      if (rng() < 0.035 || (i > 14 && rng() < 0.14)) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function wear(ctx, grade, rng) {
  if (!grade) return;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.29 + grade * 0.09;
  for (let i = 0; i < grade * 9; i++) {
    const a = rng() * tau;
    const radius = 210 * Math.sqrt(rng());
    const x = radius * Math.cos(a),
      y = radius * Math.sin(a);
    const length = 5 + 12 * grade * rng();
    const dir = rng() * tau;
    ctx.strokeStyle = "#100024";
    ctx.lineWidth = 0.65 + rng() * grade * 0.53;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length * Math.cos(dir), y + length * Math.sin(dir));
    ctx.stroke();
  }
  // Small contact dings and oxidation where other coins hit the rim.
  for (let i = 0; i < grade * 6; i++) {
    const a = rng() * tau;
    ctx.fillStyle = "#290083";
    oval(
      ctx,
      236 * Math.cos(a),
      236 * Math.sin(a),
      1 + rng() * grade,
      2 + rng() * grade,
      a,
    );
  }
  ctx.globalAlpha = 1;
}

export function drawDie(ctx, coin, size, back) {
  ctx.save();
  ctx.scale(size / 512, size / 512);
  ctx.translate(256, 256);
  ctx.fillStyle = "#740010";
  ctx.fillRect(-256, -256, 512, 512);
  ctx.save();
  strike(ctx, coin, size, back);
  ctx.restore();
  const random = randomFor(back ? "reverse-" + coin.grade : coin.id + "f");
  const has = (mark) => coin.marks.includes(mark);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 245, 0, tau);
  ctx.clip();
  if (!back && has("Zinc Bubbles")) blisters(ctx, randomFor(coin.id + "z"));
  if (!back && has("Raymond Mark")) paw(ctx, coin);
  wear(ctx, coin.grade, random);
  if (!back && has("Smudge Mark")) smudge(ctx, randomFor(coin.id + "s"));
  if (!back && has("Mystery Goo")) residue(ctx, randomFor(coin.id + "g"));
  ctx.restore();
  // Plain copper edge. Each face samples inside this narrow strip.
  ctx.fillStyle = field;
  ctx.fillRect(-256, -256, 512, 9);
  ctx.restore();
}
