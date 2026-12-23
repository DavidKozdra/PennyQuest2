import * as T from "three";
import { batchSolids, box, cylinder, group, oval, shade } from "./art";
import { charmModel } from "./charms";
import { dollarModel } from "./dollars";

const brass = "#e3a246",
  dark = "#301c28",
  walnut = "#73392c";
function charmRack(parent) {
  const rack = group(parent, -1.931, 0, -0.038);
  rack.scale.setScalar(0.914);
  rack.rotation.y = 0.507;
  rack.userData.kind = "charm";
  const fixed = group(rack);
  shade(fixed, 0, 0.004, 0.063, 1.86, 0.95, 0.8);
  box(fixed, dark, 1.184, 0.088, 0.392, 0, 0.05, 0);
  box(fixed, brass, 1.153, 0.026, 0.372, 0, 0.093, 0);
  box(fixed, walnut, 1.156, 0.09, 0.318, 0, 0.122, 0);
  box(fixed, dark, 1.145, 0.568, 0.064, 0, 0.447, -0.084);
  box(fixed, "#102f34", 1.057, 0.534, 0.047, 0, 0.443, -0.044);
  for (const side of [-1, 1]) {
    box(fixed, walnut, 0.065, 0.633, 0.127, side * 0.559, 0.436, -0.038);
    box(fixed, brass, 0.042, 0.625, 0.025, side * 0.555, 0.424, 0.022);
    oval(fixed, brass, 0.059, 0.064, 0.059, side * 0.56, 0.734, -0.035);
  }
  box(fixed, walnut, 1.147, 0.067, 0.112, 0, 0.707, -0.036);
  box(fixed, brass, 1.102, 0.017, 0.122, 0, 0.722, -0.03);
  batchSolids(fixed);

  const rail = group(rack);
  const hooks = [];
  const jewels = [];
  const hangers = new Map();
  function hanger(key) {
    if (!hangers.has(key)) {
      const pivot = new T.Group();
      const model = charmModel(key);
      model.position.fromArray(model.userData.hook).negate();
      pivot.add(model);
      pivot.userData.item = { kind: "charm", type: key };
      hangers.set(key, pivot);
    }
    return hangers.get(key);
  }
  function arrange(types) {
    rail.clear();
    jewels.length = 0;
    rack.visible = !!types.length;
    if (!rack.visible) return;
    const rows = types.length <= 4 ? 1 : types.length <= 12 ? 2 : 3;
    const columns = Math.ceil(types.length / rows);
    const cell = Math.min(0.447, 1.05 / columns, 0.533 / rows);
    for (const [i, key] of types.entries()) {
      const row = Math.floor(i / columns);
      const count = Math.min(columns, types.length - row * columns);
      const x = ((i % columns) - (count - 1) / 2) * cell;
      const y = 0.447 + (0.5 * rows - row - 0.135) * cell;
      const pivot = hanger(key);
      pivot.scale.setScalar(cell * 0.48);
      pivot.position.set(x, y, 0.092);
      const pin = (hooks[i] ??= cylinder(
        rail,
        brass,
        0.011,
        0.011,
        0.151,
        x,
        y,
        0.04,
        8,
      ));
      pin.rotation.x = Math.PI / 2;
      pin.position.set(x, y, 0.04);
      rail.add(pin, pivot);
      jewels.push(pivot);
    }
  }
  function update(t) {
    for (const [i, pivot] of jewels.entries()) {
      pivot.rotation.z = 0.07 * Math.sin(t * 2.07 + i * 3.14);
      pivot.rotation.y = 0.195 * Math.cos(t * 1.49 + i * 0.8);
      pivot.rotation.x = -0.067;
    }
  }
  return { rack, arrange, update };
}

function cashBox(parent) {
  const wallet = group(parent, 1.929, 0, -0.021);
  wallet.scale.setScalar(0.933);
  wallet.rotation.y = -0.525;
  wallet.userData.kind = "dollar";
  const fixed = group(wallet);
  shade(fixed, 0, 0.006, 0.027, 1.87, 1.112, 0.8);
  box(fixed, dark, 1.111, 0.112, 0.447, 0, 0.077, 0);
  box(fixed, "#462532", 1.084, 0.352, 0.075, 0, 0.255, -0.182).rotation.x =
    -0.17;
  box(fixed, "#814632", 1.113, 0.196, 0.04, 0, 0.155, 0.215);
  box(fixed, "#67312b", 1.111, 0.118, 0.042, 0, 0.123, 0.231);
  for (const side of [-1, 1]) {
    box(fixed, walnut, 0.063, 0.196, 0.417, side * 0.527, 0.157, 0);
    for (let i = -9; i <= 9; i++)
      box(
        fixed,
        "#e8b072",
        0.031,
        0.007,
        0.011,
        i * 0.053,
        0.152 + 0.075 * side,
        0.251,
      );
  }
  box(fixed, dark, 0.162, 0.197, 0.035, 0, 0.172, 0.268);
  cylinder(fixed, brass, 0.049, 0.049, 0.042, 0, 0.169, 0.292).rotation.x =
    Math.PI / 2;
  batchSolids(fixed);
  const fan = group(wallet);
  const stack = group(wallet, 0.068, 0.444, -0.076);
  stack.rotation.set(-0.46, 0.011, 0.074);
  box(stack, "#ccbd94", 0.857, 0.392, 0.119, 0, 0, 0);
  box(stack, brass, 0.148, 0.409, 0.163, 0.188, 0, 0);
  let spare;
  function arrange(notes, extra) {
    fan.clear();
    wallet.visible = notes.length > 0;
    stack.visible = !!extra;
    if (!wallet.visible) return;
    if (extra) {
      spare?.removeFromParent();
      spare = dollarModel(extra.type);
      spare.userData.item = extra;
      spare.scale.setScalar(0.44);
      spare.position.z = 0.059;
      stack.add(spare);
    }
    // Put slot one in front. Each successive note sits a little higher,
    // rotated around the clasp, leaving a visible corner of every colour.
    const n = notes.length;
    for (const [i, note] of notes.entries()) {
      const f = n > 1 ? i / (n - 1) : 0.5;
      const bill = dollarModel(note.type);
      bill.userData.item = note;
      bill.scale.setScalar(n > 1 ? 0.404 : 0.464);
      bill.position.set(
        (f - 0.5) * 0.293,
        0.319 + 0.111 * f,
        0.127 - 0.212 * f,
      );
      bill.rotation.set(-0.214 - 0.211 * f, 0, (0.5 - f) * 0.612, "XYZ");
      fan.add(bill);
    }
  }
  return { wallet, arrange };
}

export function deskDisplay(scene) {
  const root = group(scene);
  const charms = charmRack(root),
    cash = cashBox(root);
  let key = "";
  const bounds = new T.Box3();
  function sync({ types, bills, extra }) {
    const id = JSON.stringify([types, bills, extra]);
    if (key === id) return;
    key = id;
    charms.arrange(types);
    cash.arrange(bills, extra);
    root.visible = !!(types.length || bills.length);
    bounds.setFromObject(root);
  }
  sync({ types: [], bills: [] });
  return {
    sync,
    update: charms.update,
    hit(ray) {
      if (!root.visible || !ray.ray.intersectsBox(bounds)) return;
      const hits = ray.intersectObjects(
        root.children.filter((obj) => obj.visible),
        true,
      );
      for (const { object } of hits) {
        if (object.material.transparent) continue;
        let item = null;
        for (let node = object; node !== root; node = node.parent) {
          if (!node.visible) {
            item = null;
            break;
          }
          if (node.userData.item) item = node.userData.item;
          if (node.userData.kind) item ??= { kind: node.userData.kind };
        }
        if (item) return item;
      }
    },
  };
}
