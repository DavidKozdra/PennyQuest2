import * as T from "three";
import { mesh, tau, texture } from "./art";

// Fictional treasury notes, tinted and engraved by issue. Front and
// reverse have independent printing and meet along a thin folded edge.
const issues = {
  allWork: ["ALL WORK AND NO PLAY", "#8a4619", "#ffe8a2", "bolt"],
  smudgeDollar: ["DOLLAR OF SMUDGE", "#462b63", "#debbed", "smudge"],
  plainSimple: ["PLAIN AND SIMPLE", "#18463a", "#cee2b4", "cent"],
  princess: ["PRINCESS", "#842447", "#ffd2e7", "crown"],
  trumpDollar: ["MARKET", "#20396a", "#bdd7f2", "chart"],
  redDollar: ["RED", "#871328", "#ffa095", "red"],
  treeDollar: ["TREE", "#174332", "#92dd91", "tree"],
  printedDollar: ["PRINTED", "#21475d", "#94dcd9", "printer"],
  masteryDollar: ["MASTERY", "#512257", "#f2cd72", "star"],
};

function insignia(c, mark, ink, paper) {
  c.fillStyle = ink;
  c.strokeStyle = ink;
  const fill = (...points) => {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
  };
  const oval = (x, y, w, h) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  };
  switch (mark) {
    case "bolt":
      fill(
        [5, -64],
        [-37, 7],
        [-4, 7],
        [-19, 65],
        [38, -13],
        [9, -13],
        [38, -64],
      );
      break;
    case "smudge":
      oval(0, 16, 40, 28);
      oval(0, -1, 28, 24);
      for (let i = -2; i <= 2; i++) oval(i * 23, -39 + 4 * i * i, 9, 14);
      break;
    case "crown":
      fill(
        [-48, 25],
        [-60, -37],
        [-24, -9],
        [0, -51],
        [24, -9],
        [60, -37],
        [48, 25],
      );
      c.fillRect(-48, 30, 96, 11);
      for (const s of [-1, 0, 1]) oval(61 * s, s ? -41 : -53, 7, 7);
      c.fillStyle = paper;
      fill([0, -18], [12, 1], [0, 18], [-12, 1]);
      break;
    case "chart":
      for (let i = 0; i < 3; i++)
        c.fillRect(-45 + 34 * i, 22 - i * 21, 21, 21 + i * 21);
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(-52, 8);
      c.lineTo(-19, -24);
      c.lineTo(3, -7);
      c.lineTo(40, -45);
      c.stroke();
      fill([14, -48], [51, -54], [41, -18]);
      break;
    case "tree":
      for (let i = 0; i < 3; i++)
        fill(
          [0, -65 + i * 25],
          [-39 - i * 9, -16 + i * 25],
          [39 + i * 9, -16 + i * 25],
        );
      c.fillRect(-9, 31, 18, 22);
      break;
    case "printed":
    case "printer":
      c.fillRect(-55, -18, 110, 49);
      c.fillRect(-36, -50, 72, 30);
      c.fillStyle = paper;
      c.fillRect(-41, 8, 82, 35);
      oval(40, -5, 5, 5);
      c.fillStyle = ink;
      c.fillRect(-36, 13, 72, 35);
      c.fillStyle = paper;
      c.fillRect(-29, 21, 58, 18);
      break;
    case "star":
      fill(
        ...Array.from({ length: 10 }, (_, i) => {
          const a = (i * tau) / 10,
            r = i % 2 ? 35 : 66;
          return [Math.sin(a) * r, -Math.cos(a) * r];
        }),
      );
      c.font = "900 29px serif";
      c.fillStyle = paper;
      c.fillText("MP", 0, 4);
      break;
    default:
      c.font = "bold 129px serif";
      c.fillText(mark === "red" ? "R" : "¢", 0, 2);
  }
}
function print(type, reverse) {
  const [name, ink, paper, mark] = issues[type];
  return texture(768, 358, (c, w, h) => {
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.strokeStyle = ink;
    const label = (text, x, y, s, maxWidth, font = "serif") => {
      c.font = "bold " + s + "px " + font;
      c.fillText(text, x, y, maxWidth);
    };
    const oval = (x, y, r1, r2, weight, fill) => {
      c.lineWidth = weight;
      c.beginPath();
      c.ellipse(x, y, r1, r2, 0, 0, tau);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      c.stroke();
    };
    // Layers of fine oscillating lines and nested loops engrave the
    // border, corner seals and centre vignette.
    for (const [offset, weight] of [
      [11, 3],
      [19, 6],
      [26, 1.5],
      [39, 2.5],
    ]) {
      c.lineWidth = weight;
      c.strokeRect(offset, offset, w - 2 * offset, h - 2 * offset);
    }
    c.lineWidth = 1.35;
    for (const y of [33, h - 33]) {
      for (let i = 30; i < 744; i += 12) oval(i, y, 10, 4, 1);
    }
    for (let i = 0; i < 54; i++) {
      c.beginPath();
      for (let x = 43; x <= 725; x += 3) {
        const a = x * 0.061 + i * 0.237;
        c.lineTo(x, 52 + i * 4.8 + 6 * Math.sin(a) + 3 * Math.sin(2.1 * a));
      }
      c.globalAlpha = 0.21;
      c.stroke();
    }
    c.globalAlpha = 1;
    const rosette = (x, y, rx, ry, n) => {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      c.lineWidth = 1 / rx;
      for (let j = 0; j < 9; j++) {
        c.beginPath();
        for (let i = 0; i <= 300; i++) {
          const a = (tau * i) / 300;
          const r = 0.901 - 0.013 * j + 0.096 * Math.cos(a * n + 0.29 * j);
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.stroke();
      }
      c.restore();
    };
    for (const x of [76, w - 76])
      for (const y of [70, h - 70]) {
        rosette(x, y, 59, 49, 14);
        oval(x, y, 38, 32, 2, ink);
        c.fillStyle = paper;
        label("1", x, y + 2, 56, 48);
      }
    for (const x of [92, w - 92]) {
      rosette(x, h / 2, 62, 67, 16);
      oval(x, h / 2, 39, 45, 3, paper);
      c.fillStyle = ink;
      label("$", x, h / 2 + 2, 66, 60);
    }
    rosette(384, 179, 141, 129, 31);
    oval(384, 179, 103, 93, 6, paper);
    oval(384, 179, 94, 86, 2);
    c.save();
    c.translate(384, 179);
    insignia(c, reverse ? "smudge" : mark, ink, paper);
    c.restore();
    for (const y of [65, 293]) {
      c.fillStyle = ink;
      c.fillRect(145, y - 17, 478, 34);
      c.fillStyle = paper;
      c.fillRect(149, y - 14, 470, 28);
    }
    c.fillStyle = ink;
    label(reverse ? "THE FOREST RESERVE" : "BANK OF KOZDRA", 384, 66, 30, 456);
    label(reverse ? "IN COPPER WE TRUST" : name, 384, 295, 28, 446);
    const issue = String(Object.keys(issues).indexOf(type) + 1).padStart(
      2,
      "0",
    );
    for (const side of [-1, 1]) {
      const x = 384 + side * 172;
      label("KQ " + issue + " A", x, 126, 17, 103, "monospace");
      label(side < 0 ? "ONE" : "DOLLAR", x, 179, 31, 109);
      label(reverse ? "★  ★  ★" : "R. Bear", x, 235, 21, 96);
    }
  });
}

const halfWidth = 0.979,
  halfHeight = 0.456,
  thickness = 0.013;
function fold(x, y) {
  return (
    0.045 * Math.sin(4.6 * x + 0.9 * y) + 0.028 * x * y + 0.053 * Math.abs(x)
  );
}
function face(side) {
  const page = new T.PlaneGeometry(halfWidth * 2, halfHeight * 2, 32, 4);
  if (side < 0) page.rotateY(Math.PI);
  const p = page.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, fold(p.getX(i), p.getY(i)) + (side * thickness) / 2);
  page.computeVertexNormals();
  return page;
}
function edging() {
  const vertices = [],
    indices = [];
  function side(x, y, x2, y2, n) {
    for (let i = 0; i <= n; i++) {
      const a = T.MathUtils.lerp(x, x2, i / n),
        b = T.MathUtils.lerp(y, y2, i / n);
      const z = fold(a, b);
      const j = vertices.length / 3;
      vertices.push(a, b, z - thickness / 2, a, b, z + thickness / 2);
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  for (const s of [-1, 1]) {
    side(-halfWidth, halfHeight * s, halfWidth, halfHeight * s, 32);
    side(halfWidth * s, -halfHeight, halfWidth * s, halfHeight, 4);
  }
  const edge = new T.BufferGeometry();
  edge.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  edge.setIndex(indices);
  edge.computeVertexNormals();
  return edge;
}
const front = face(1),
  back = face(-1),
  edges = edging();
const edgeMaterial = new T.MeshLambertMaterial({
  color: "#e6c899",
  side: T.DoubleSide,
});
const notes = new Map();
export function dollarModel(type) {
  if (!notes.has(type)) {
    const bill = new T.Group();
    for (const geometry of [front, back]) {
      mesh(
        bill,
        geometry,
        new T.MeshLambertMaterial({ map: print(type, geometry === back) }),
      );
    }
    mesh(bill, edges, edgeMaterial);
    notes.set(type, bill);
  }
  return notes.get(type).clone();
}
