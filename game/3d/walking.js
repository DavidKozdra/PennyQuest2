import { MathUtils, Vector3 } from "three";
import { smooth, tau } from "./art";

// Table height is world Y=0. The player's eyes and the seat are above a
// wooden deck at -0.96. Box extents include room for the player's shoulders.
export const chairZ = 3.34;
export const machineSite = { x: 4.93, z: 0.277, yaw: -0.402 };
const machineSpot = {
  x: machineSite.x + 3.843 * Math.sin(machineSite.yaw),
  z: machineSite.z + 3.843 * Math.cos(machineSite.yaw),
};
const limits = { left: -6.48, right: 6.48, back: -5.92, front: 8.24 };
const obstacles = [
  [-3.69, 3.69, -1.68, 2.83], // desktop
  [-0.98, 0.98, 2.48, 4.19], // chair
  [-2.15, 2.15, -4.65, -1.08], // Raymond
  [-5.63, 5.63, -2.98, -0.91], // work benches
  [
    machineSite.x - 1.08,
    machineSite.x + 1.08,
    machineSite.z - 1.05,
    machineSite.z + 1.22,
  ], // gumball machine
];

function clear(x, z) {
  return !obstacles.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
}

// Resolve each axis independently so holding a diagonal slides along a
// desk or rail. Substeps also keep a slow frame from crossing the chair.
export function moveOnDeck(position, dx, dz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.13));
  for (let i = 0; i < steps; i++) {
    const x = MathUtils.clamp(
      position.x + dx / steps,
      limits.left,
      limits.right,
    );
    const z = MathUtils.clamp(
      position.z + dz / steps,
      limits.back,
      limits.front,
    );
    if (clear(x, position.z)) position.x = x;
    if (clear(position.x, z)) position.z = z;
  }
}

// There are only a few corners on the deck. Clicking the machine or
// using the shortcut walks to its crank via clear segments around them.
function straight(a, b) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.062);
  for (let i = 1; i < steps; i++) {
    if (
      !clear(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)
    )
      return false;
  }
  return true;
}
export function routeToMachine(from) {
  const nodes = [machineSpot];
  for (const [left, right, back, front] of obstacles)
    for (const x of [left - 0.08, right + 0.08])
      for (const z of [back - 0.08, front + 0.08])
        if (clear(x, z)) nodes.push({ x, z });
  const visited = new Set();
  const cost = new Map([[from, 0]]);
  const prev = new Map();
  let current = from;
  while (current !== machineSpot) {
    visited.add(current);
    let next,
      nearest = Infinity;
    for (const point of nodes) {
      if (visited.has(point)) continue;
      const distance =
        cost.get(current) +
        Math.hypot(current.x - point.x, current.z - point.z);
      if (
        distance < (cost.get(point) ?? Infinity) &&
        straight(current, point)
      ) {
        cost.set(point, distance);
        prev.set(point, current);
      }
      if (cost.get(point) < nearest) {
        next = point;
        nearest = cost.get(point);
      }
    }
    if (!next) return [];
    current = next;
  }
  const path = [];
  while (current !== from) {
    path.unshift(current);
    current = prev.get(current);
  }
  return path;
}

export function createWalker(engine) {
  const rig = engine.Rendering3D.cameraRig;
  const { CharacterController, normalizeCharacterInput } =
    engine.UI.characterController;
  const feet = new CharacterController({
    bindings: { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"] },
    navigatorApi: navigator,
  });
  const eyes = new CharacterController({
    bindings: {
      up: ["ArrowUp"],
      down: ["ArrowDown"],
      left: ["ArrowLeft"],
      right: ["ArrowRight"],
    },
  });
  const pos = { x: 0, z: 0 };
  const marker = new Vector3();
  let look,
    stride = 0,
    amount = 0,
    gait = 0,
    stick = null,
    seated = false,
    blend = 0;
  let settle = 0;
  let path = [],
    machine = false;
  const mode = () =>
    machine
      ? "machine"
      : path.length
        ? "approaching"
        : seated
          ? blend === 1
            ? "seated"
            : "sitting"
          : blend === 0
            ? "walking"
            : "standing";
  function clearInput() {
    feet.clear();
    eyes.clear();
    stick = null;
    amount = 0;
  }
  function spawn() {
    clearInput();
    path = [];
    machine = false;
    pos.x = 0;
    pos.z = 6.8;
    settle = 0;
    look = { yaw: 0, pitch: -0.306 };
    stride = gait = blend = 0;
    seated = false;
  }
  spawn();
  function sit(immediate = false) {
    clearInput();
    leaveMachine();
    seated = true;
    // The dedicated interaction key can also recall the seat from behind
    // the counter. Don't interpolate through the bear or his workbench.
    if (immediate || pos.z < 2.42 || Math.abs(pos.x) > 4.25) blend = 1;
    look.yaw = Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw));
  }
  function stand() {
    clearInput();
    seated = false;
    pos.x = 0;
    pos.z = 5.85;
    look = { yaw: 0, pitch: -0.366 };
  }
  function leaveMachine() {
    machine = false;
    path = [];
  }
  function approachMachine() {
    if (mode() !== "walking") return;
    clearInput();
    path = routeToMachine(pos);
  }
  function approach(dt, reduced) {
    const goal = path[0];
    const dx = goal.x - pos.x,
      dz = goal.z - pos.z;
    const distance = Math.hypot(dx, dz);
    const theta =
      path.length === 1
        ? Math.atan2(machineSite.x - pos.x, pos.z - machineSite.z)
        : Math.atan2(dx, -dz);
    const turn = theta - look.yaw;
    const rate = rig.exponentialSmoothingAlpha(8, dt);
    look.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * rate;
    look.pitch += (-0.22 - look.pitch) * rate;
    const travel = Math.min(distance, dt * 4.8);
    if (reduced || travel === distance) {
      if (reduced) path = [];
      path.shift();
      Object.assign(pos, path.length ? goal : machineSpot);
      if (!path.length) {
        look = { yaw: -machineSite.yaw, pitch: -0.22 };
        gait = 0;
        machine = true;
      }
    } else {
      pos.x += (dx * travel) / distance;
      pos.z += (dz * travel) / distance;
    }
  }
  function aim(dx, dy, sensitivity) {
    if (machine || path.length) return;
    look = rig.applyLookDelta(look.yaw, look.pitch, dx, dy, {
      minimumPitch: -1.38,
      maximumPitch: 1.22,
      yawSensitivity: sensitivity,
      pitchSensitivity: sensitivity,
    });
    look.yaw %= tau;
  }
  function key(code, down) {
    if (down && /^Key[WASD]$/.test(code)) leaveMachine();
    if (down && seated && blend === 1 && /^Key[WASD]$/.test(code)) stand();
    return feet.setKey(code, down) || eyes.setKey(code, down);
  }
  function update(dt, active, reduced, pan) {
    if (!active) clearInput();
    const lean = machine
      ? 1
      : path.length === 1
        ? 1 -
          smooth(
            0,
            1.68,
            Math.hypot(pos.x - machineSpot.x, pos.z - machineSpot.z),
          )
        : 0;
    settle +=
      (lean - settle) * (reduced ? 1 : rig.exponentialSmoothingAlpha(16, dt));
    const target = seated ? 1 : 0;
    blend = reduced
      ? target
      : MathUtils.clamp(blend + ((seated ? 1 : -1) * dt) / 0.56, 0, 1);
    if (!active || blend !== target) return;
    // Limit movement on tab restores without slowing the game clock.
    const delta = Math.min(0.12, dt);
    if (path.length) return approach(delta, reduced);
    if (machine) return;
    const arrows = eyes.keyboardVector();
    let pad = null;
    try {
      pad = navigator.getGamepads?.()[0];
    } catch {
      /* unavailable in some frames */
    }
    const right = normalizeCharacterInput(pad?.axes[2], pad?.axes[3], 0.18);
    const turn = arrows.active ? arrows : right;
    if (turn.active) pan(delta * turn.x * 500, delta * turn.y * 430, 0.0036);
    if (seated) return;
    const input = stick?.active ? stick : feet.sample();
    const v = rig.mapLocalMovementToWorld(input, look.yaw - Math.PI / 2);
    const x = pos.x,
      z = pos.z;
    moveOnDeck(pos, v.x * delta * 3.8, v.y * delta * 3.8);
    const travelled = Math.hypot(pos.x - x, pos.z - z);
    stride += travelled * 3.65;
    amount +=
      (Math.min(1, travelled / (delta * 3.8 || 1)) - amount) *
      rig.exponentialSmoothingAlpha(12, delta);
    gait = reduced ? 0 : Math.sin(stride * 2) * amount * 0.024;
  }
  function pose(options) {
    const w = smooth(0, 1, blend);
    return {
      ...options,
      focus: {
        x: MathUtils.lerp(pos.x, options.focus.x, w),
        z: MathUtils.lerp(pos.z, options.focus.z, w),
      },
      eyeHeight: MathUtils.lerp(
        1.94 - 0.48 * settle + gait,
        options.eyeHeight,
        w,
      ),
      yaw: MathUtils.lerp(look.yaw - Math.PI / 2, options.yaw, w),
      pitch: MathUtils.lerp(look.pitch, options.pitch, w),
    };
  }
  function chairMarker(camera) {
    if (mode() !== "walking") return null;
    marker.set(0, 0.34, chairZ + 0.59).project(camera);
    const x = (marker.x + 1) / 2,
      y = (1 - marker.y) / 2;
    return {
      x,
      y,
      visible:
        pos.z > 2.5 &&
        marker.z < 1 &&
        marker.z > -1 &&
        x > 0.08 &&
        x < 0.92 &&
        y > 0.17 &&
        y < 0.84,
    };
  }
  return {
    mode,
    spawn,
    sit,
    stand,
    approachMachine,
    leaveMachine,
    update,
    pose,
    aim,
    key,
    clearInput,
    chairMarker,
    setStick(x, y) {
      stick = normalizeCharacterInput(x, y, 0.08);
    },
    get machineBlend() {
      return settle;
    },
    get blend() {
      return blend;
    },
    get seated() {
      return seated;
    },
  };
}
