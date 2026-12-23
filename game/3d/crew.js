import * as T from "three";
import {
  batchSolids,
  box,
  cylinder,
  group,
  link,
  mesh,
  oval,
  shade,
  smooth,
  visibleSurface,
} from "./art";

// The first two stations are on Raymond's counter. The rest are along
// the narrower side benches. Reuse the same six rigs for larger crews.
const seats = [2.39, -2.39, 3.58, -3.58, 4.83, -4.83];
const uniforms = {
  sorter: "#168e8b",
  historian: "#564ca2",
  scrapper: "#bd5b20",
  hype: "#c83976",
  red: "#aa1d2a",
};
const skin = "#efb875",
  fur = "#814229",
  dark = "#391921";
const copper = "#e27c38",
  gold = "#ffcb61";

function monkeyHead(parent, uniform) {
  const head = group(parent, 0, 1.09, 0);
  const fixed = group(head);
  oval(fixed, fur, 0.43, 0.411, 0.379, 0, 0, 0);
  oval(fixed, skin, 0.275, 0.187, 0.16, 0, -0.129, 0.278);
  oval(fixed, dark, 0.085, 0.044, 0.04, 0, -0.123, 0.42);
  oval(fixed, dark, 0.091, 0.028, 0.023, 0, -0.218, 0.394);
  oval(fixed, "#cf523b", 0.052, 0.017, 0.019, 0, -0.23, 0.401);
  const eyes = [];
  for (const side of [-1, 1]) {
    oval(fixed, fur, 0.191, 0.192, 0.118, side * 0.41, 0.035, 0);
    oval(fixed, "#ce7957", 0.116, 0.133, 0.08, side * 0.435, 0.039, 0.064);
    oval(fixed, skin, 0.206, 0.204, 0.108, side * 0.137, 0.047, 0.272);
    const eye = group(head, side * 0.15, 0.035, 0.372);
    eyes.push(eye);
    oval(eye, "#1e1220", 0.047, 0.074, 0.026, 0, 0, 0);
    oval(eye, "#fffae0", 0.014, 0.016, 0.008, -0.01, 0.029, 0.022);
    oval(
      fixed,
      dark,
      0.068,
      0.017,
      0.016,
      side * 0.154,
      0.153,
      0.358,
    ).rotation.z = side * 0.2;
  }
  batchSolids(fixed);
  oval(head, uniform, 0.422, 0.216, 0.391, 0, 0.288, -0.028);
  oval(head, uniform, 0.41, 0.035, 0.252, 0, 0.258, 0.309).rotation.x = 0.072;
  oval(head, gold, 0.049, 0.033, 0.053, 0, 0.499, -0.021);
  const badge = cylinder(head, gold, 0.079, 0.079, 0.022, 0, 0.357, 0.328, 12);
  badge.rotation.x = Math.PI / 2 - 0.32;
  box(head, dark, 0.014, 0.092, 0.013, 0, 0.356, 0.347).rotation.x = -0.32;
  return { head, eyes };
}

function makeArm(parent, side, paper) {
  const anchor = new T.Vector3(side * 0.274, 0.553, 0);
  const elbow = new T.Vector3();
  const upper = oval(parent, fur, 0.124, 1, 0.125, 0, 0, 0);
  const lower = oval(parent, fur, 0.104, 1, 0.116, 0, 0, 0);
  const hand = group(parent);
  // Finger tips curve over the wrapper. Both sleeves pivot with the
  // corresponding hand so the torn edges separate at the centre seam.
  oval(hand, skin, 0.134, 0.111, 0.123, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    oval(
      hand,
      skin,
      0.034,
      0.064,
      0.056,
      side * (i * 0.054 - 0.091),
      0.022,
      0.111,
    );
  }
  oval(hand, skin, 0.058, 0.043, 0.07, -side * 0.056, 0.106, 0.031);
  batchSolids(hand);
  const sleeve = group(hand, -side * 0.096, 0.021, 0.03);
  const wrap = cylinder(sleeve, paper, 0.109, 0.109, 0.267, 0, 0, 0, 16);
  wrap.rotation.z = Math.PI / 2;
  for (const x of [-0.075, 0.076]) {
    cylinder(sleeve, "#ffe4ae", 0.111, 0.111, 0.023, x, 0, 0, 16).rotation.z =
      Math.PI / 2;
  }
  cylinder(
    sleeve,
    copper,
    0.098,
    0.098,
    0.013,
    -side * 0.135,
    0,
    0,
    16,
  ).rotation.z = Math.PI / 2;
  return { side, anchor, elbow, upper, lower, hand, sleeve };
}

function workstation(scene, slot, mint) {
  const x = seats[slot];
  const station = group(scene, x, 0, slot < 2 ? -1.84 : -2.38);
  const uniform = new T.MeshLambertMaterial({ flatShading: true });
  const paper = new T.MeshLambertMaterial({ flatShading: true });
  const fixed = group(station);
  const trayZ = 0.796;
  shade(fixed, 0, 0.004, trayZ, 1.48, 1);
  box(fixed, "#4f2424", 1.084, 0.074, 0.692, 0, 0.036, trayZ);
  box(fixed, "#cf8a3e", 1.088, 0.023, 0.693, 0, 0.053, trayZ);
  box(fixed, "#133f39", 1.003, 0.015, 0.594, 0, 0.074, trayZ);
  // Step stool, legs, work apron and suspenders.
  cylinder(fixed, "#73392b", 0.334, 0.414, 0.27, 0, -0.808, 0);
  for (const side of [-1, 1]) {
    oval(fixed, fur, 0.131, 0.39, 0.149, side * 0.151, -0.293, 0);
    oval(fixed, dark, 0.141, 0.092, 0.201, side * 0.151, -0.62, 0.044);
    box(
      fixed,
      "#e3ad61",
      0.063,
      0.38,
      0.054,
      side * 0.179,
      0.536,
      0.172,
    ).rotation.x = -0.41;
    oval(fixed, gold, 0.043, 0.044, 0.03, side * 0.157, 0.437, 0.242);
  }
  oval(fixed, fur, 0.316, 0.509, 0.24, 0, 0.346, 0);
  oval(fixed, skin, 0.179, 0.279, 0.09, 0, 0.335, 0.167);
  const tail = mesh(
    fixed,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        [
          [0, 0, -0.124],
          [0.13, 0.03, -0.439],
          [0.34, 0.218, -0.532],
          [0.439, 0.503, -0.394],
          [0.496, 0.49, -0.245],
          [0.485, 0.407, -0.22],
        ].map(([a, b, c]) => new T.Vector3(a * Math.sign(x), b, c)),
      ),
      16,
      0.05,
      6,
      false,
    ),
    fur,
  );
  tail.rotation.z = 0.17 * Math.sign(x);
  batchSolids(fixed);
  oval(station, uniform, 0.332, 0.368, 0.26, 0, 0.168, 0);
  box(station, uniform, 0.34, 0.323, 0.055, 0, 0.327, 0.236);
  const { head, eyes } = monkeyHead(station, uniform);
  const arms = [makeArm(station, -1, paper), makeArm(station, 1, paper)];
  const coins = new T.InstancedMesh(mint.geometry, mint.material, 7);
  coins.frustumCulled = false;
  station.add(coins);
  const piece = new T.Object3D();
  let worker,
    age = 3;
  function assign(info, split) {
    if (!info || info.id !== worker?.id) age = 3;
    worker = info;
    station.visible = !!info;
    if (!worker) return;
    if (split) age = 0;
    const color =
      uniforms[worker.job] || Object.values(uniforms)[(worker.id - 1) % 5];
    uniform.color.set(worker.enabled ? color : "#544053");
    paper.color.set(
      (age < 1.8 ? worker.last : worker.next)?.color || "#938998",
    );
  }
  function update(time, dt, reduced) {
    if (!worker) return;
    const before = age;
    age = reduced ? 3 : age + dt;
    const opening = age < 1.8;
    const holding = opening || !!worker.next;
    const sleepy = !holding && (!worker.enabled || worker.tired);
    const beat = time + worker.id * 1.11;
    const rocking = Math.sin(beat * 3.45);
    const prepare = holding && !opening ? 0.5 + 0.5 * rocking : 0;
    const raise = smooth(0, 0.28, age) - smooth(0.54, 1.26, age);
    const tear = smooth(0.325, 0.455, age) - smooth(1.29, 1.88, age);
    const tidy = smooth(1.05, 1.36, age) - smooth(1.57, 1.94, age);
    const take = holding ? smooth(1.58, 1.97, age) : 0;
    const loading = opening ? 1 : take;
    const blink = sleepy
      ? 0.07
      : Math.min(1, Math.abs((beat % 4.25) - 3.87) * 12);
    for (const eye of eyes) eye.scale.y = blink;
    head.position.y =
      1.106 +
      0.022 * Math.sin(beat * 2) +
      0.063 * raise -
      0.09 * tidy -
      (sleepy ? 0.15 : 0);
    head.rotation.x =
      (sleepy ? 0.52 : holding ? 0.23 : 0.016) +
      0.047 * rocking +
      0.195 * tidy -
      0.206 * raise;
    head.rotation.z = 0.047 * Math.cos(beat * 1.32) + 0.113 * raise;
    head.rotation.y =
      (holding ? 0.084 : 0.29) * Math.cos(beat * 1.96) - 0.13 * Math.sign(x);
    const shake = Math.sin(beat * 16) * prepare * 0.033;
    for (const { side, anchor, elbow, hand, upper, lower, sleeve } of arms) {
      const twist = opening ? 0 : Math.sin(beat * 3.2) * 0.18;
      const spread = 0.23 + 0.187 * tear + 0.062 * (1 - loading);
      hand.position.set(
        side * spread + 0.047 * shake,
        0.226 +
          loading * (0.184 + 0.122 * prepare) +
          raise * 0.281 -
          0.142 * tidy +
          side * spread * twist +
          shake,
        trayZ - 0.057 + 0.051 * rocking + 0.055 * raise - 0.146 * tidy,
      );
      hand.rotation.set(
        0.22 * rocking * loading,
        side * 0.32 * tear,
        twist + side * 0.841 * tear,
      );
      elbow.set(
        side * (0.384 + 0.114 * tear),
        0.273 + 0.148 * raise + 0.034 * prepare,
        0.33,
      );
      link(upper, anchor, elbow, 0.083);
      link(lower, elbow, hand.position, 0.057);
      sleeve.visible = holding && (age < 1.36 || (age > 1.74 && !!worker.next));
      sleeve.scale.setScalar(
        1 - smooth(1.04, 1.36, age) + smooth(1.74, 1.98, age),
      );
    }
    // Each coin first follows a free-flight parabola, then a shorter
    // bounce on the felt. The hand sweeps the coins off the tray together.
    coins.visible = age >= 0.36 && age < 1.77;
    if (coins.visible) {
      coins.count = Math.min(7, worker.last?.size || 5);
      for (let i = 0; i < coins.count; i++) {
        const u = Math.max(0, age - 0.36 - 0.033 * i);
        const flight = Math.min(1, u / 0.492);
        const bounce = smooth(0.492, 0.77, u);
        const sweep = smooth(1.3, 1.77, age);
        const y =
          0.095 +
          0.639 * (1 - flight * flight) +
          0.102 * Math.sin(bounce * Math.PI);
        piece.position.set(
          0.106 * (i - (coins.count - 1) / 2) * flight,
          y,
          trayZ + 0.136 * Math.sin(5 * i + 0.9) * flight - 0.36 * sweep,
        );
        piece.rotation.set(
          flight * (1 - flight) * 8,
          i * 2,
          Math.PI * (1 - flight) * 2.5,
        );
        piece.scale.set(0.079, 0.021, 0.079).multiplyScalar(1 - sweep);
        piece.updateMatrix();
        coins.setMatrixAt(i, piece.matrix);
      }
      coins.instanceMatrix.needsUpdate = true;
    }
    return !reduced && before < 0.375 && age >= 0.375 && age < 0.92;
  }
  return { station, assign, update };
}

export function createCrew(scene, mint) {
  const rigs = [];
  let previous = new Map(),
    start = 0;
  function sync(workers) {
    const splits = new Set();
    for (const [index, worker] of workers.entries()) {
      const seen = previous.get(worker.id);
      if (seen === undefined || worker.packs <= seen) continue;
      splits.add(worker.id);
      // A larger payroll takes shifts at the six work surfaces.
      if (index < start || index >= start + seats.length) start = index;
    }
    previous = new Map(workers.map((w) => [w.id, w.packs]));
    if (workers.length <= seats.length || start >= workers.length) start = 0;
    const count = Math.min(seats.length, workers.length);
    while (rigs.length < count)
      rigs.push(workstation(scene, rigs.length, mint));
    rigs.forEach((rig, i) => {
      const worker = i < count ? workers[(start + i) % workers.length] : null;
      rig.assign(worker, splits.has(worker?.id));
    });
  }
  return {
    sync,
    update(time, dt, reduced) {
      let opened = false;
      for (const rig of rigs) {
        if (rig.update(time, dt, reduced)) opened = true;
      }
      return opened;
    },
    hit(ray) {
      return rigs.some(
        ({ station }) =>
          station.visible &&
          ray.intersectObject(station, true).some(visibleSurface),
      );
    },
  };
}
