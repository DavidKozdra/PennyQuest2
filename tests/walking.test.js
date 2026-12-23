// Exercise production Three.js geometry and Koz Engine input. The browser
// tests cover the rendered pixels. Here we can sample exact animation times.
"use strict";
const esbuild = require("esbuild");
const T = require("three");
const engine = {
  Rendering3D: { cameraRig: require("koz-engine-lib/Rendering3D/cameraRig") },
  UI: { characterController: require("koz-engine-lib/UI/characterController") },
};
const { outputFiles } = esbuild.buildSync({
  stdin: {
    contents: `
      export * from "./walking";
      export { createCrew } from "./crew";
      export { raymond } from "./raymond";
      export { createMachine } from "./gumball";
    `,
    resolveDir: require("node:path").resolve(__dirname, "../game/3d"),
  },
  format: "cjs",
  platform: "node",
  bundle: true,
  external: ["three"],
  write: false,
});
const scene = { exports: {} };
const pads = [];
const context = {
  createRadialGradient: () => ({ addColorStop() {} }),
  fillRect() {},
  strokeRect() {},
  fillText() {},
};
new Function("module", "require", "navigator", "document", outputFiles[0].text)(
  scene,
  require,
  { getGamepads: () => pads },
  { createElement: () => ({ getContext: () => context }) },
);
const { createWalker, moveOnDeck, routeToMachine, machineSite } = scene.exports;
const chair = {
  focus: { x: 0, z: 2.52 },
  eyeHeight: 1.63,
  pitch: -0.28,
  yaw: -Math.PI / 2,
};

test("WASD moves in the direction of the camera and pauses clear held keys", () => {
  const w = createWalker(engine);
  const pos = () => w.pose(chair).focus;
  const tick = (active = true) => w.update(0.1, active, false, w.aim);
  const start = pos();
  expect(w.key("KeyW", true)).toBe(true);
  tick();
  expect(pos().z).toBeCloseTo(start.z - 0.38);
  expect(pos().x).toBeCloseTo(start.x);
  w.aim(Math.PI / 2, 0, 1);
  tick();
  expect(pos().x).toBeCloseTo(0.38);
  const paused = pos();
  tick(false);
  tick();
  expect(pos()).toEqual(paused);
  w.key("KeyD", true);
  w.key("KeyA", true);
  tick();
  expect(pos()).toEqual(paused);
  w.key("KeyD", false);
  tick();
  expect(pos().z).toBeLessThan(paused.z);
});

test("walking halts at the chair, table, machine and rails even on a long step", () => {
  const position = { x: 0, z: 7 };
  moveOnDeck(position, 0, -9);
  expect(position.z).toBeGreaterThanOrEqual(4.19);
  moveOnDeck(position, 2, 0);
  moveOnDeck(position, 0, -22);
  expect(position.z).toBeGreaterThanOrEqual(2.83);
  expect(position.z).toBeLessThan(3);
  moveOnDeck(position, 3, 0);
  moveOnDeck(position, 0, -21);
  expect(position.z).toBeGreaterThan(machineSite.z + 1.2);
  expect(position.z).toBeLessThan(machineSite.z + 1.37);
  moveOnDeck(position, 23, 0);
  moveOnDeck(position, 0, -14);
  expect(position).toEqual({ x: 6.48, z: -5.92 });
  moveOnDeck(position, -44, 0);
  moveOnDeck(position, 0, 28);
  expect(position).toEqual({ x: -6.48, z: 8.24 });
});

test("the crank has an unobstructed route from both sides of the desk", () => {
  for (const [x, z] of [
    [0, 6.8],
    [-2, 3],
    [-6, 1],
    [0, -5],
    [6.4, -5],
    [4.94, -0.82],
    [6.2, 1],
  ]) {
    const start = { x, z };
    const route = routeToMachine(start);
    expect(route.length).toBeGreaterThan(0);
    for (const end of route) {
      const dx = end.x - start.x,
        dz = end.z - start.z;
      const count = Math.ceil(Math.hypot(dx, dz) / 0.015);
      for (let i = 0; i < count; i++) moveOnDeck(start, dx / count, dz / count);
      expect(start.x).toBeCloseTo(end.x, 4);
      expect(start.z).toBeCloseTo(end.z, 4);
    }
    expect(start.x).toBeGreaterThan(3);
    expect(start.z).toBeGreaterThan(3);
  }
});

test("seat, stick, walking, approach cancellation and reduced motion transitions", () => {
  const w = createWalker(engine);
  const tick = (reduced = false) => w.update(0.1, true, reduced, w.aim);
  w.sit();
  expect(w.mode()).toBe("sitting");
  for (let i = 0; i < 6; i++) tick();
  expect(w.pose(chair)).toEqual(chair);
  w.key("KeyS", true);
  expect(w.mode()).toBe("standing");
  tick(true);
  w.clearInput();
  expect(w.mode()).toBe("walking");
  w.setStick(1, 0);
  tick();
  expect(w.pose(chair).focus.x).toBeGreaterThan(0);
  w.approachMachine();
  tick();
  expect(w.mode()).toBe("approaching");
  w.key("KeyA", true);
  expect(w.mode()).toBe("walking");
  w.approachMachine();
  tick(true);
  expect(w.mode()).toBe("machine");
  w.sit(true);
  expect(w.mode()).toBe("seated");
  expect(w.pose(chair).focus).toEqual(chair.focus);
});

test("a real crew split only animates once and a seventh worker can take a seat", () => {
  const deck = new T.Scene();
  const mint = {
    geometry: new T.CylinderGeometry(),
    material: new T.MeshBasicMaterial(),
  };
  const crew = scene.exports.createCrew(deck, mint);
  const pack = { color: "#ffc782", size: 5 };
  const roster = Array.from({ length: 7 }, (_, i) => ({
    id: i + 1,
    enabled: true,
    job: "sorter",
    next: pack,
    last: pack,
    packs: 10,
  }));
  const spills = () => {
    const meshes = [];
    deck.traverseVisible((o) => {
      if (o.geometry === mint.geometry) meshes.push(o);
    });
    return meshes;
  };
  crew.sync(roster);
  expect(deck.children).toHaveLength(6);
  expect(crew.update(0.46, 0.46, false)).toBe(false);
  expect(spills()).toHaveLength(0);
  roster[6].packs++;
  crew.sync(roster);
  expect(crew.update(1, 0.46, false)).toBe(true);
  const [coins] = spills();
  expect(coins.count).toBe(5);
  const first = new T.Matrix4(),
    last = new T.Matrix4();
  coins.getMatrixAt(0, first);
  crew.sync(roster);
  expect(crew.update(1.42, 0.42, false)).toBe(false);
  coins.getMatrixAt(0, last);
  expect(first.elements[13]).toBeGreaterThan(last.elements[13]);
  crew.update(3, 1.6, false);
  expect(spills()).toHaveLength(0);
  crew.sync([]);
  expect(deck.children.every((s) => !s.visible)).toBe(true);
});

test("Raymond tracks the player and delivers one impact per slam", () => {
  const bear = scene.exports.raymond(new T.Scene());
  const target = new T.Vector3(-4, 1.93, 5);
  let time = 0;
  const update = (dt, reduced = false) =>
    bear.update({
      time: (time += dt),
      dt,
      target,
      active: true,
      collect: 0,
      reduced,
    });
  update(0.6);
  expect(bear.head.rotation.y).toBeLessThan(0);
  target.x = 4;
  update(0.6);
  expect(bear.head.rotation.y).toBeGreaterThan(0);
  const actions = [];
  for (let i = 0; i < 5; i++) {
    bear.provoke();
    let impacts = 0;
    for (let j = 0; j < 20; j++) if (update(0.1)) impacts++;
    actions.push(impacts);
  }
  expect(actions).toEqual([1, 0, 1, 0, 1]);
  bear.provoke();
  expect(update(0.7, true)).toBe(false);
});

test("the actual crank, prize and glass have distinct hit areas and the reveal fires once", () => {
  const deck = new T.Scene();
  const machine = scene.exports.createMachine(deck, 5);
  const world = (y, z) =>
    new T.Vector3(0, y, z)
      .applyAxisAngle(new T.Vector3(0, 1, 0), machineSite.yaw)
      .add(new T.Vector3(machineSite.x, 0, machineSite.z));
  const eye = world(1.46, 3.843);
  const ray = (y, z) => {
    const camera = new T.PerspectiveCamera(74, 1, 0.035, 130);
    camera.position.copy(eye);
    camera.lookAt(world(y, z));
    camera.updateMatrixWorld();
    const caster = new T.Raycaster();
    caster.setFromCamera(new T.Vector2(), camera);
    return caster;
  };
  deck.updateMatrixWorld();
  const glass = ray(1.44, 0);
  const crank = ray(0.18, 0.95);
  const charm = ray(1.55, 1.53);
  expect(machine.hit(glass)).toBe("machine");
  expect(machine.hit(glass, true)).toBeUndefined();
  expect(machine.hit(crank, true)).toBe("machine");
  const reward = {
    outcome: "item",
    itemKind: "charm",
    itemType: "panicButtonCharm",
  };
  machine.start(reward);
  expect(machine.update(0.72, 1, false)).toBeUndefined();
  expect(machine.busy).toBe(true);
  expect(machine.result).toBeNull();
  expect(machine.update(0.72, 1.72, false)).toBe("item");
  expect(machine.update(0.09, 1.81, false)).toBeUndefined();
  deck.updateMatrixWorld();
  expect(machine.busy).toBe(false);
  expect(machine.result).toBe(reward);
  expect(machine.hit(charm, true)).toMatchObject({
    kind: "charm",
    type: "panicButtonCharm",
  });
  expect(machine.hit(crank, true)).toBe("machine");
  machine.clear();
  expect(machine.result).toBeNull();
  expect(machine.hit(charm, true)).toBeUndefined();
  machine.start({ outcome: "nothing" });
  expect(machine.update(0.016, 2, true)).toBe("nothing");
  expect(machine.busy).toBe(false);
});
