import * as T from "three";
import {
  batchSolids,
  box,
  cylinder,
  glow,
  group,
  mesh,
  oval,
  shade,
  smooth,
  tau,
  texture,
  visibleSurface,
} from "./art";
import { machineSite } from "./walking";
import { charmModel } from "./charms";
import { dollarModel } from "./dollars";

const red = "#be182e",
  cherry = "#ec263d",
  maroon = "#650f25",
  black = "#201627";
const gold = "#e8a541",
  cream = "#ffe2a2";
const chrome = new T.MeshPhongMaterial({
  color: "#b4c3c8",
  specular: "#fffaff",
  shininess: 24,
  flatShading: true,
});
const colours = [
  "#29c4e8",
  "#f84c46",
  "#ffbc28",
  "#796aed",
  "#68cd6b",
  "#f45499",
  "#fff3b9",
];

function sign(width, height, label, price = false) {
  const map = texture(512, 152, (c, w, h) => {
    c.fillStyle = price ? black : maroon;
    c.fillRect(0, 0, w, h);
    c.lineWidth = 9;
    c.strokeStyle = gold;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = price ? "#ffc949" : "#ffecc1";
    c.font = "900 107px monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, w / 2, h * 0.546, 448);
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map }),
  );
  return m;
}

function cabinet(root, cost) {
  const shell = group(root);
  shade(root, 0, -0.94, 0, 2.88, 2.76, 0.96);
  for (const [top, bottom, h, y, color] of [
    [0.88, 0.96, 0.127, -0.876, black],
    [0.871, 0.886, 0.066, -0.782, gold],
    [0.74, 0.867, 0.261, -0.636, maroon],
    [0.745, 0.77, 1.038, 0.005, red],
    [0.776, 0.772, 0.066, 0.51, maroon],
    [0.79, 0.79, 0.066, 0.569, gold],
    [0.84, 0.768, 0.136, 0.65, cherry],
    [0.79, 0.826, 0.042, 0.729, maroon],
    [0.658, 0.706, 0.066, 2.178, gold],
    [0.561, 0.749, 0.148, 2.272, cherry],
    [0.448, 0.594, 0.091, 2.379, red],
    [0.211, 0.463, 0.08, 2.457, maroon],
    [0.104, 0.159, 0.084, 2.531, gold],
  ])
    cylinder(shell, color, top, bottom, h, 0, y, 0, 24);
  oval(shell, gold, 0.119, 0.119, 0.12, 0, 2.63, 0);
  box(shell, maroon, 1.055, 1.179, 0.295, 0, -0.107, 0.568);
  box(shell, cherry, 1.003, 1.118, 0.267, 0, -0.101, 0.634);
  box(shell, gold, 0.812, 0.528, 0.071, 0, 0.174, 0.78);
  box(shell, black, 0.748, 0.476, 0.077, 0, 0.174, 0.786);
  box(shell, "#633749", 0.695, 0.439, 0.078, 0, 0.174, 0.797);
  const header = sign(1.133, 0.29, "GUMBALL");
  header.position.set(0, 0.677, 0.868);
  shell.add(header);
  const tag = sign(0.512, 0.146, cost + " MP", true);
  tag.position.set(0, -0.16, 0.806);
  tag.rotation.y = -0.01;
  shell.add(tag);
  const crank = group(root, 0, 0.179, 0.861);
  for (const [r, z, color] of [
    [0.201, 0, gold],
    [0.166, 0.019, chrome],
    [0.137, 0.039, black],
  ]) {
    cylinder(crank, color, r, r, 0.049, 0, 0, z, 24).rotation.x = Math.PI / 2;
  }
  box(crank, chrome, 0.558, 0.089, 0.062, 0, 0, 0.103);
  for (const s of [-1, 1]) {
    oval(crank, gold, 0.058, 0.074, 0.074, s * 0.244, 0, 0.106);
    oval(shell, gold, 0.043, 0.043, 0.043, s * 0.321, 0.338, 0.837);
    oval(shell, gold, 0.043, 0.043, 0.043, s * 0.321, 0.008, 0.837);
    // Brass cage and the two raised ears on the lid.
    cylinder(shell, gold, 0.032, 0.038, 1.53, s * 0.721, 1.423, -0.16, 8);
    oval(shell, maroon, 0.223, 0.229, 0.097, s * 0.513, 2.367, -0.105);
    oval(shell, red, 0.146, 0.143, 0.069, s * 0.52, 2.401, -0.051);
  }
  box(shell, gold, 0.873, 0.419, 0.113, 0, -0.46, 0.751);
  box(shell, black, 0.793, 0.349, 0.124, 0, -0.463, 0.757);
  box(shell, chrome, 0.855, 0.055, 0.409, 0, -0.637, 0.906);
  for (const s of [-1, 1])
    box(shell, chrome, 0.059, 0.161, 0.406, s * 0.401, -0.591, 0.908);
  box(shell, gold, 0.844, 0.087, 0.039, 0, -0.589, 1.095);
  const gate = group(root, 0, -0.287, 0.845);
  box(gate, "#4d3432", 0.747, 0.293, 0.018, 0, -0.146, 0);
  box(gate, chrome, 0.755, 0.052, 0.022, 0, -0.268, 0.013);
  const arrow = group(gate, 0, -0.167, 0.024);
  for (const s of [-1, 1])
    box(arrow, cream, 0.134, 0.035, 0.016, s * 0.05, 0.02, 0).rotation.z =
      s * 0.606;
  batchSolids(shell);
  return { crank, gate };
}

// A shell of lacquered spheres around an inner core. Ring offsets keep
// the colours interlocked and let the drum churn during a pull.
function globe(root) {
  const drum = group(root, 0, 1.428, 0);
  const layers = [
    [-0.664, 0.31, 6],
    [-0.431, 0.581, 12],
    [-0.151, 0.7, 14],
    [0.145, 0.71, 14],
    [0.407, 0.585, 12],
    [0.644, 0.351, 7],
    [0.701, 0, 1],
  ];
  const count = layers.reduce((n, layer) => n + layer[2], 0);
  const balls = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.154, 1),
    new T.MeshPhongMaterial({
      color: "#ffffff",
      flatShading: true,
      specular: "#eec0ce",
      shininess: 22,
    }),
    count,
  );
  const model = new T.Object3D();
  let i = 0;
  for (const [y, r, n] of layers) {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + 1.39 * y;
      model.position.set(
        Math.sin(a) * r,
        y + 0.018 * Math.sin(i * 43),
        Math.cos(a) * r,
      );
      model.rotation.y = a * 4;
      model.updateMatrix();
      balls.setMatrixAt(i, model.matrix);
      balls.setColorAt(
        i,
        new T.Color(colours[(i * 13 + j * 4) % colours.length]),
      );
      i++;
    }
  }
  drum.add(balls);
  oval(drum, "#893661", 0.584, 0.574, 0.583, 0, 0, 0);
  mesh(
    root,
    new T.SphereGeometry(0.94, 32, 18),
    new T.MeshPhongMaterial({
      color: "#a0edf9",
      transparent: true,
      opacity: 0.157,
      depthWrite: false,
      specular: "#f3fdff",
      shininess: 16,
    }),
    0,
    1.428,
    0,
  );
  const reflection = new T.MeshBasicMaterial({
    color: "#fffbea",
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
  });
  // Narrow specular arcs make the glass readable in the software renderer.
  for (const [x, y, len, w] of [
    [-0.601, 0.157, 0.403, 0.059],
    [-0.733, 0.138, 0.235, 0.022],
    [0.746, -0.177, 0.237, 0.029],
  ]) {
    const points = [];
    for (let j = 0; j < 10; j++) {
      const b = y + (j / 9 - 0.5) * len;
      const a = x * (1 - 0.71 * b * b);
      points.push(new T.Vector3(a, b, Math.sqrt(0.94 ** 2 - a * a - b * b)));
    }
    mesh(
      root,
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 12, w, 6),
      reflection,
      0,
      1.428,
      0,
    );
  }
  return drum;
}

function prizes(parent) {
  const gift = group(parent);
  const aura = glow(gift, 0, 0, -0.17, 2.02, "#ffb042");
  const bundle = new T.Group();
  const wrappers = [];
  for (let i = 0; i < 3; i++) {
    const roll = group(bundle, (i - 1) * 0.314, 0, 0);
    roll.rotation.z = (1 - i) * 0.22;
    const paper = new T.MeshLambertMaterial({ flatShading: true });
    wrappers.push(paper);
    cylinder(roll, paper, 0.169, 0.169, 0.849, 0, 0, 0, 18);
    for (const side of [-1, 1]) {
      cylinder(roll, "#e8cf97", 0.172, 0.172, 0.069, 0, side * 0.341, 0, 18);
      cylinder(roll, "#e3924c", 0.147, 0.147, 0.023, 0, side * 0.423, 0, 18);
    }
  }
  const refund = new T.Group();
  const star = charmModel("masteryCharm");
  star.scale.multiplyScalar(0.591);
  refund.add(star);
  let selected;
  const bounds = new T.Box3();
  return {
    group: gift,
    bounds,
    show(result) {
      selected?.removeFromParent();
      if (result.itemKind === "dollar") {
        selected = dollarModel(result.itemType);
        selected.scale.setScalar(0.728);
      } else if (result.itemKind === "charm") {
        selected = charmModel(result.itemType);
        selected.scale.multiplyScalar(0.612);
      } else if (result.outcome === "bundle") {
        selected = bundle;
        wrappers.forEach((material, i) => material.color.set(result.colors[i]));
      } else selected = refund;
      // Include the open centre of ring- and horseshoe-shaped prizes.
      bounds.setFromObject(selected).expandByScalar(0.025);
      gift.add(selected);
    },
    update(t, progress) {
      gift.visible = progress > 0;
      if (!gift.visible) return;
      gift.scale.setScalar(progress);
      // Present the prize against the bowl, clear of the next turn’s crank.
      gift.position.set(
        0,
        -0.38 + 1.93 * progress + Math.sin(t * 2.68) * 0.04,
        1.038 + 0.494 * progress,
      );
      gift.rotation.set(
        0.068,
        Math.sin(t * 2.1) * 0.296 + (1 - progress) * tau,
        0,
      );
      aura.material.opacity = 0.42 + 0.091 * Math.sin(t * 2.1);
    },
  };
}

export function createMachine(scene, cost) {
  const root = group(scene, machineSite.x, 0, machineSite.z);
  root.rotation.y = machineSite.yaw;
  const { crank, gate } = cabinet(root, cost);
  const drum = globe(root);
  const capsule = group(root);
  const lids = [cherry, cream].map((color, i) => {
    const half = mesh(
      capsule,
      new T.SphereGeometry(0.147, 18, 9, 0, tau, 0, Math.PI / 2),
      color,
    );
    half.rotation.x = Math.PI * i;
    return half;
  });
  const reward = prizes(root);
  const volume = new T.Sphere(
    new T.Vector3(machineSite.x, 0.87, machineSite.z),
    2.31,
  );
  const plate = new T.Box3(
    new T.Vector3(-0.42, -0.136, 0.79),
    new T.Vector3(0.42, 0.463, 1.02),
  );
  const local = new T.Ray();
  const inverse = new T.Matrix4();
  function over(ray, group, bounds) {
    inverse.copy(group.matrixWorld).invert();
    return local.copy(ray.ray).applyMatrix4(inverse).intersectsBox(bounds);
  }
  let spin = null,
    age = 0;
  function clear() {
    spin = null;
    drum.rotation.set(0, 0, 0);
    capsule.visible = reward.group.visible = false;
    crank.rotation.z = gate.rotation.x = 0;
  }
  clear();
  return {
    clear,
    start(result) {
      age = 0;
      spin = result;
      reward.show(result);
      reward.group.visible = false;
    },
    hit(ray, focused = false) {
      if (!ray.ray.intersectsSphere(volume)) return;
      if (
        reward.group.visible &&
        spin.itemKind &&
        over(ray, reward.group, reward.bounds)
      )
        return { kind: spin.itemKind, type: spin.itemType, id: spin.id };
      if (focused) {
        // Only the crank plate is a purchase target in the close-up.
        if (over(ray, root, plate)) return "machine";
        return;
      }
      if (ray.intersectObject(root, true).some(visibleSurface))
        return "machine";
    },
    update(dt, time, reduced) {
      if (!spin) return;
      const previous = age;
      age = reduced ? 2 : age + dt;
      const turn = smooth(0, 0.56, age);
      crank.rotation.z = -tau * turn;
      drum.rotation.y = tau * smooth(0.05, 0.78, age);
      drum.rotation.z = 0.155 * Math.sin(turn * tau);
      gate.rotation.x =
        -1.455 * (smooth(0.43, 0.63, age) - smooth(0.76, 0.996, age));
      capsule.visible = age > 0.504 && age < 1.264;
      const slide = smooth(0.511, 0.843, age);
      const pop = smooth(0.861, 1.244, age);
      capsule.position.set(
        0,
        -0.393 - 0.062 * slide + 0.047 * Math.sin(slide * Math.PI),
        0.615 + slide * 0.396,
      );
      capsule.rotation.x = slide * Math.PI * 2;
      capsule.scale.setScalar(1 - pop);
      for (const [i, lid] of lids.entries()) {
        lid.position.x = (i ? 1 : -1) * 0.498 * pop;
        lid.rotation.z = (i ? -1 : 1) * pop * 2.28;
      }
      reward.update(time, smooth(0.887, 1.385, age));
      if (previous < 1.23 && age >= 1.23) return spin.outcome;
    },
    get busy() {
      return !!spin && age < 1.39;
    },
    get result() {
      return age >= 1.23 ? spin : null;
    },
  };
}
