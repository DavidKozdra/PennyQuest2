import * as T from "three";
import {
  box,
  cylinder,
  glow,
  group,
  mesh,
  oval,
  shade,
  texture,
  batchSolids,
  tau,
} from "./art";
import { chairZ } from "./walking";

const brass = "#e8a64e",
  dark = "#301823",
  beam = "#552836",
  wood = "#89402e";
const cushion = "#145451";
const beamCap = "#a95736";

// A little maker's mark in brass on the back of the chair.
function pawCrest(parent, x, y, z) {
  const crest = group(parent, x, y, z);
  const rim = mesh(crest, new T.TorusGeometry(0.245, 0.018, 6, 32), brass);
  rim.rotation.y = 0;
  oval(crest, brass, 0.11, 0.076, 0.018, 0, -0.065, 0.021);
  oval(crest, brass, 0.073, 0.068, 0.02, 0, -0.018, 0.026);
  for (let i = -2; i <= 2; i++) {
    oval(
      crest,
      brass,
      0.029,
      0.048,
      0.019,
      i * 0.067,
      0.104 - i * i * 0.013,
      0.025,
    ).rotation.z = -i * 0.24;
  }
}

// The seat faces -Z, with a carved back, brass tacks and a padded seat.
function makeChair(scene) {
  const chair = group(scene, 0, 0, chairZ);
  shade(chair, 0, -0.943, 0, 2.66, 2.24, 0.86);
  const fixed = group(chair);
  for (const side of [-1, 1]) {
    for (const rear of [-1, 1]) {
      const x = 0.585 * side,
        z = 0.451 * rear;
      box(fixed, wood, 0.131, 0.74, 0.127, x, -0.571, z);
      box(fixed, brass, 0.135, 0.062, 0.136, x, -0.91, z);
      box(fixed, dark, 0.146, 0.074, 0.138, x, -0.814, z);
    }
    box(fixed, beam, 0.1, 0.093, 0.92, side * 0.58, -0.68, 0);
    box(fixed, wood, 0.152, 1.21, 0.166, side * 0.61, 0.302, 0.495);
    box(fixed, brass, 0.161, 0.08, 0.174, side * 0.61, 0.826, 0.495);
    oval(fixed, brass, 0.102, 0.106, 0.102, side * 0.61, 0.957, 0.496);
    box(fixed, wood, 0.1, 0.44, 0.1, side * 0.637, -0.014, -0.392);
    box(fixed, brass, 0.117, 0.073, 0.114, side * 0.637, 0.122, -0.392);
    box(fixed, beamCap, 0.17, 0.085, 1.048, side * 0.637, 0.194, 0.014);
    box(fixed, wood, 0.187, 0.047, 1.066, side * 0.637, 0.146, 0.015);
  }
  box(fixed, wood, 1.356, 0.16, 1.144, 0, -0.28, 0);
  box(fixed, brass, 1.369, 0.024, 1.155, 0, -0.282, 0);
  box(fixed, cushion, 1.254, 0.163, 1.016, 0, -0.128, -0.032);
  oval(fixed, "#227467", 0.634, 0.115, 0.556, 0, -0.092, -0.032);
  box(fixed, wood, 1.14, 0.96, 0.127, 0, 0.37, 0.49);
  for (const side of [-1, 1]) {
    box(fixed, "#c77d3b", 1.06, 0.824, 0.04, 0, 0.392, 0.485 + 0.075 * side);
    box(fixed, cushion, 0.995, 0.769, 0.065, 0, 0.392, 0.485 + 0.098 * side);
    for (const x of [-0.447, 0.447])
      for (let j = 0; j < 5; j++)
        oval(
          fixed,
          brass,
          0.022,
          0.022,
          0.018,
          x,
          0.071 + j * 0.16,
          0.485 + 0.131 * side,
        );
  }
  pawCrest(fixed, 0, 0.396, 0.624);
  box(fixed, beamCap, 1.344, 0.133, 0.197, 0, 0.865, 0.492);
  box(fixed, brass, 1.383, 0.026, 0.199, 0, 0.802, 0.494);
  box(fixed, wood, 1.217, 0.054, 0.135, 0, -0.7, 0.455);
  batchSolids(fixed);
  return chair;
}

function lampPost(scene, x, z, high) {
  const post = group(scene, x, -0.94, z);
  const h = high ? 2.38 : 1.16;
  box(post, beam, 0.216, h, 0.216, 0, h / 2, 0);
  for (const y of [0.14, h - 0.13])
    box(post, brass, 0.224, 0.064, 0.224, 0, y, 0);
  box(post, beamCap, 0.36, 0.1, 0.36, 0, h, 0);
  box(post, dark, 0.306, 0.09, 0.31, 0, h + 0.064, 0);
  box(
    post,
    new T.MeshBasicMaterial({ color: "#ffd379" }),
    0.207,
    0.363,
    0.207,
    0,
    h + 0.277,
    0,
  );
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(post, dark, 0.028, 0.375, 0.028, i * 0.106, h + 0.28, j * 0.106);
  box(post, dark, 0.33, 0.062, 0.33, 0, h + 0.47, 0);
  cylinder(post, wood, 0.07, 0.282, 0.16, 0, h + 0.58, 0, 4).rotation.y =
    Math.PI / 4;
  glow(post, 0, h + 0.267, 0, 1.66, "#ff7814").material.opacity = 0.53;
  batchSolids(post);
}

function deckBoards() {
  return texture(1024, 1024, (c, w, h) => {
    for (let j = 0; j < 24; j++) {
      const top = (j * h) / 24,
        bottom = ((j + 1) * h) / 24;
      c.fillStyle = ["#683331", "#733634", "#703530", "#763b32", "#613031"][
        j % 5
      ];
      c.fillRect(0, top, w, bottom - top + 2);
      for (let i = 0; i < 145; i++) {
        const x = (i * 134 + j * 79) % w,
          y = top + 4 + ((i * 47 + j * 3) % 34);
        c.fillStyle = i % 3 ? "#ce88621c" : "#1e0e2138";
        c.fillRect(x, y, 3 + ((i * 131) % 106), 1);
      }
      const seam = 150 + ((j * 157) % 726);
      c.fillStyle = "#301825";
      c.fillRect(0, top, w, 2);
      c.fillRect(seam, top, 2, bottom - top);
      c.fillStyle = "#d38550";
      c.fillRect(0, top + 2, w, 1);
      for (const x of [24, seam - 10, seam + 12, w - 24]) {
        for (const y of [top + 9, bottom - 9]) {
          c.fillStyle = "#341c21";
          c.beginPath();
          c.arc(x, y, 2.5, 0, tau);
          c.fill();
        }
      }
    }
  });
}

export function deck(scene) {
  const fixed = group(scene);
  mesh(
    fixed,
    new T.PlaneGeometry(14.3, 15.1),
    new T.MeshLambertMaterial({ map: deckBoards() }),
    0,
    -0.95,
    1.2,
  ).rotation.x = -Math.PI / 2;
  // Fence and marker lanterns enclose a full circuit around the desk.
  for (const side of [-1, 1]) {
    for (const y of [-0.18, 0.216]) {
      box(fixed, wood, 0.136, 0.112, 14.72, 6.94 * side, y, 1.17);
      box(fixed, wood, 13.9, 0.112, 0.136, 0, y, 1.17 + side * 7.34);
    }
    for (let i = 0; i <= 6; i++) {
      const z = 1.17 + 7.34 * (i / 3 - 1);
      if (i % 3 === 0) lampPost(scene, 6.94 * side, z, i !== 3);
      else box(fixed, beam, 0.177, 1.33, 0.177, 6.94 * side, -0.307, z);
      if (i > 0 && i < 6) {
        const x = 6.94 * (i / 3 - 1);
        if (i === 1 || i === 5) lampPost(scene, x, 1.17 + side * 7.34, false);
        else
          box(fixed, beam, 0.177, 1.33, 0.177, x, -0.307, 1.17 + side * 7.34);
      }
    }
    for (const z of [-1.075, 2.225]) {
      box(fixed, wood, 0.38, 0.812, 0.38, side * 3.044, -0.544, z);
      box(fixed, beam, 0.414, 0.157, 0.414, side * 3.044, -0.87, z);
      box(fixed, brass, 0.407, 0.064, 0.407, side * 3.044, -0.784, z);
    }
    box(fixed, beam, 0.235, 0.398, 3.35, side * 3.026, -0.286, 0.59);
    // Smaller counters on either side for the crew.
    const bench = side * 4.334;
    box(fixed, wood, 2.208, 0.158, 1.03, bench, -0.09, -1.58);
    box(fixed, brass, 2.211, 0.04, 1.04, bench, -0.1, -1.58);
    box(fixed, beam, 0.27, 0.96, 0.727, side * 5.18, -0.47, -1.575);
    box(fixed, beam, 0.2, 0.8, 0.727, side * 3.626, -0.55, -1.575);
    box(fixed, beam, 0.207, 0.32, 2.77, side * 2.995, -0.65, 0.59);
  }
  box(fixed, beam, 6.12, 0.429, 0.13, 0, -0.333, 2.29);
  box(fixed, beamCap, 5.708, 0.263, 0.135, 0, -0.327, 2.303);
  box(fixed, "#572633", 5.63, 0.207, 0.138, 0, -0.327, 2.309);
  box(fixed, brass, 6.823, 0.034, 3.914, 0, -0.081, 0.59);
  shade(scene, 0, -0.94, 0.36, 10.9, 7.55, 0.82);
  shade(scene, 0, -0.938, -2.17, 9, 5, 0.85);
  for (const side of [-1, 1]) shade(scene, side * 4, -0.941, -1.55, 4.05, 2.43);
  batchSolids(fixed);
  return makeChair(scene);
}
