import * as T from "three";
import { createMint } from "./mint";
import { markDetail } from "./dies";
export { pennyFace } from "./mint";
import { createPennies } from "./pennies";
import { forest, desk } from "./forest";
import { deck } from "./deck";
import { createWalker } from "./walking";
import { createMachine } from "./gumball";
import { deskDisplay } from "./display";
import { dollarModel } from "./dollars";
import { charmModel } from "./charms";
import { createCrew } from "./crew";
import { raymond } from "./raymond";
import { smooth, visibleSurface } from "./art";
import { createSoftwareRenderer } from "./software";

function createRenderer(canvas) {
  let gl, renderer;
  try {
    gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (gl) {
      renderer = new T.WebGLRenderer({ canvas, context: gl });
      canvas.dataset.renderer = "webgl2";
    }
  } catch {
    // GPU access can fail at context creation or during driver setup. A
    // canvas already bound to GL can't supply a 2D drawing context.
    if (gl) {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
    }
  }
  renderer ??= createSoftwareRenderer(canvas);
  return { canvas, renderer };
}

// A single reusable close-up, rendered on demand. Dragging changes the actual
// model and moving highlights, even when the main table is behind the phone.
export function createLoupe() {
  const { canvas, renderer } = createRenderer(document.createElement("canvas"));
  if (!renderer) return null;
  renderer.setSize(620, 620, false);
  const scene = new T.Scene();
  scene.background = new T.Color("#1a1222");
  const camera = new T.PerspectiveCamera(33, 1, 0.035, 10);
  scene.add(camera);
  camera.position.set(0, 0, 3.92);
  const key = new T.DirectionalLight("#fff1dc", 2.04);
  key.position.set(-3, 5, 6);
  const rim = new T.DirectionalLight("#ffc68e", 1.55);
  rim.position.set(4, -1.4, 1);
  scene.add(new T.HemisphereLight("#ffe8dc", "#daab97", 1.16), key, rim);
  // Subdivide only the specimen under the loupe. The bulk pile stays light
  // and software rendering uses the baked relief on its low-poly mesh.
  const mint =
    canvas.dataset.renderer === "webgl2"
      ? createMint(1, 192, 80)
      : createMint(1, 96);
  const penny = new T.InstancedMesh(mint.geometry, mint.material, 1);
  penny.frustumCulled = false;
  penny.setMatrixAt(0, new T.Matrix4().makeScale(1, 0.18, 1));
  scene.add(penny);
  const aim = new T.Vector3(0, 0, 1);
  const spot = new T.Vector3();
  let item = null;
  let coin,
    selected = "",
    yaw,
    tilt,
    drag = null,
    anim = 0,
    reduced = false;
  function draw() {
    if (item) {
      item.rotation.set(tilt, yaw, 0, "YXZ");
      renderer.render(scene, camera);
      return;
    }
    penny.rotation.set(Math.PI / 2 + tilt, yaw, 0, "YXZ");
    // Track a point on the struck face as the player tilts the penny.
    // The Z component of aim is the requested optical magnification.
    spot
      .set(aim.x / 256, aim.z > 1 ? 0.086 : 0, aim.y / 256)
      .applyQuaternion(penny.quaternion);
    camera.position.set(spot.x, spot.y, 3.92);
    camera.zoom = aim.z;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function moveTo(angle, pitch, mark, duration) {
    cancelAnimationFrame(anim);
    selected = mark;
    canvas.dispatchEvent(
      new CustomEvent("penny-zoom", { bubbles: true, detail: mark }),
    );
    const from = yaw,
      fromPitch = tilt;
    const startAim = aim.clone();
    const endAim = item ? startAim : new T.Vector3(...markDetail(coin, mark));
    const start = performance.now();
    function rotate(t) {
      const u = reduced ? 1 : smooth(0, duration, t - start);
      yaw = T.MathUtils.lerp(from, angle, u);
      tilt = T.MathUtils.lerp(fromPitch, pitch, u);
      aim.lerpVectors(startAim, endAim, u);
      draw();
      if (u < 1 && canvas.isConnected) anim = requestAnimationFrame(rotate);
    }
    rotate(start);
  }
  function flip() {
    moveTo((Math.round(yaw / Math.PI) + 1) * Math.PI, 0, "", 340);
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(anim);
    drag = { x: event.clientX, y: event.clientY, tilt, yaw, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const sensitivity = (Math.PI * 1.35) / canvas.clientWidth;
    yaw = drag.yaw + dx * sensitivity;
    tilt = T.MathUtils.clamp(drag.tilt + dy * sensitivity, -1.25, 1.25);
    draw();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    if (!drag.moved) flip();
    drag = null;
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
  });
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "button");
  canvas.addEventListener("keydown", (event) => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) return;
    if (event.key === "Enter" || event.key === " ") flip();
    else if (event.key.startsWith("Arrow")) {
      cancelAnimationFrame(anim);
      if (event.key === "ArrowLeft") yaw -= Math.PI / 12;
      if (event.key === "ArrowRight") yaw += Math.PI / 12;
      if (event.key === "ArrowUp") tilt = Math.max(-1.25, tilt - 0.16);
      if (event.key === "ArrowDown") tilt = Math.min(1.25, tilt + 0.16);
      draw();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  return {
    canvas,
    zoom(mark) {
      const front = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI;
      moveTo(front - 0.13, -0.085, selected === mark ? "" : mark, 260);
    },
    showItem(spec, reduceMotion) {
      cancelAnimationFrame(anim);
      drag = null;
      item?.removeFromParent();
      penny.visible = false;
      item =
        spec.kind === "dollar" ? dollarModel(spec.type) : charmModel(spec.type);
      scene.add(item);
      reduced = reduceMotion;
      yaw = spec.kind === "dollar" ? -0.161 : -0.247;
      tilt = spec.kind === "dollar" ? 0.042 : 0.19;
      camera.position.set(0, 0, 3.92);
      // Fit the entire swept volume, including handles and square corners,
      // in the viewer when the player tilts the miniature.
      const bounds = new T.Box3().setFromObject(item, true);
      const radius = bounds.getBoundingSphere(new T.Sphere()).radius;
      const aperture =
        camera.position.z * Math.sin(T.MathUtils.degToRad(camera.fov * 0.5));
      camera.zoom = Math.min(1, (aperture * 0.956) / radius);
      camera.updateProjectionMatrix();
      draw();
    },
    show(spec, reduceMotion) {
      cancelAnimationFrame(anim);
      item?.removeFromParent();
      item = null;
      penny.visible = true;
      drag = null;
      selected = "";
      coin = spec;
      aim.set(0, 0, 1);
      reduced = reduceMotion;
      yaw = -0.13;
      tilt = -0.085;
      mint.issue([spec], 736);
      draw();
    },
  };
}

export function createTable(
  source,
  engine,
  openingSeconds = 0.56,
  gumballCost = 5,
) {
  const { canvas, renderer } = createRenderer(source);
  if (!renderer) return null;
  const rig = engine.Rendering3D.cameraRig;
  const rng = new engine.World.seededRng.SeededStream(72111);
  const random = () => rng.random();
  const scene = new T.Scene();
  scene.background = new T.Color("#36182a");
  const camera = new T.PerspectiveCamera(58, 1, 0.035, 130);
  scene.add(camera);
  const key = new T.DirectionalLight("#ffdeaa", 2.15);
  key.position.set(-4, 7, 4);
  const rim = new T.DirectionalLight("#ff7826", 3.1);
  rim.position.set(-3, 2, -4);
  scene.add(new T.HemisphereLight("#ffe5e7", "#d98662", 1.56), key, rim);
  const scenery = new T.Group();
  scene.add(scenery);
  const backdrop = new T.Group();
  const landscape = forest(backdrop, random);
  const lantern = desk(scenery, random);
  const chair = deck(scenery);
  // Render the near geometry first so the forest and sky can skip
  // pixels already covered by the deck.
  scenery.add(backdrop);
  const walker = createWalker(engine);
  const machine = createMachine(scene, gumballCost);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const bear = raymond(scene);
  const pennies = createPennies(scene, camera, random);
  const crew = createCrew(scene, pennies.changeMint);
  const display = deskDisplay(scene);
  let moveLamp = false,
    furnished = false;
  function syncDesk({ workers, types, bills, extra }) {
    crew.sync(workers);
    display.sync({ types, bills, extra });
    moveLamp = !!(types.length || workers.length > 1);
    furnished = !!(workers.length || bills.length || types.length);
    pennies.makeRoom(types.length, bills.length);
  }
  // Speed up only the hand, coin and camera choreography. Idle motion,
  // controls and Raymond's dialogue stay on the normal clock.
  const actionRate = 1.12 / openingSeconds;
  let width = 0,
    height = 0,
    constrained = false,
    samples = 0,
    time = 0,
    actionTime = -0.001,
    hasFeature = false,
    portrait = false;
  let introTime = 0,
    phoneShift = 0,
    look = { yaw: 0, pitch: 0 },
    dragging = null,
    lastMove = 0;
  const center = { x: 0, y: 0, z: 0 };
  const limit = (value, max) => Math.min(max, Math.max(-max, value));
  function pan(x, y, sensitivity) {
    const rate = sensitivity || (portrait ? 0.006 : 0.0038);
    if (!walker.seated) {
      walker.aim(x, y, rate);
      return;
    }
    look = rig.applyLookDelta(look.yaw, look.pitch, x, y, {
      yawSensitivity: rate * 0.6,
      pitchSensitivity: rate * 0.6,
      minimumPitch: -0.41,
      maximumPitch: 0.22,
    });
    look.yaw = limit(look.yaw, 0.92);
    lastMove = time;
  }
  function reset() {
    look = { yaw: 0, pitch: 0 };
    walker.clearInput();
    dragging = null;
  }
  // Slow WebGL drivers can run the whole scene on the CPU. Limit just the
  // world buffer after repeated slow frames. Require sustained headroom
  // to restore it so that the resolution doesn't fluctuate during a toss.
  function fitView(dt) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (renderer.isWebGLRenderer) {
      const sample = constrained ? dt < 0.024 : dt > 0.056;
      samples = sample && dt > 0 && dt < 0.5 ? samples + 1 : 0;
      if (samples >= (constrained ? 150 : 12)) {
        constrained = !constrained;
        samples = 0;
        width = 0;
      }
    }
    if (width === w && height === h) return true;
    width = w;
    height = h;
    portrait = width / height < 0.94;
    const limit = constrained ? 900 : 1650;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, 1.75, limit / Math.max(width, height)),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    return true;
  }
  function frame(
    dt,
    {
      pack,
      powered,
      canCrack,
      atMenu,
      atIntro,
      speaking,
      reduceMotion,
      phoneOpen,
      blocked,
      urgent,
      sound,
    },
  ) {
    if (!fitView(dt)) return;
    time += dt;
    const t = reduceMotion ? 0 : time;
    // A marked find lifts into view after settlement at 1.12. Hold only
    // the camera and Raymond's sweep. A new crack can interrupt the pose.
    const hold = hasFeature && !reduceMotion ? 1.5 : 0;
    if (actionTime >= 0) {
      actionTime += dt * actionRate;
      if (actionTime > 2.56 + hold) actionTime = -0.28;
    } else actionTime = Math.min(-0.0001, actionTime + dt * actionRate);
    const age = reduceMotion
      ? actionTime >= 0
        ? 1.55
        : -0.001
      : actionTime - Math.min(hold, Math.max(0, actionTime - 1.65));
    const closeUp =
      hasFeature && actionTime >= 0
        ? reduceMotion
          ? 1
          : smooth(1.21, 1.72, actionTime) -
            smooth(1.51 + hold, 1.96 + hold, actionTime)
        : 0;
    const focus =
      age < 0 ? 0 : smooth(0.15, 0.86, age) - smooth(1.94, 2.56, age);
    introTime = atIntro ? introTime + dt : 0;
    const field = !atMenu && !atIntro;
    const active = field && !phoneOpen && !blocked;
    if (!active) reset();
    walker.update(dt, active, reduceMotion, pan);
    if (!dragging && time - lastMove > 3.5) {
      const factor = 1 - rig.exponentialSmoothingAlpha(3, dt);
      look.yaw *= factor;
      look.pitch *= factor;
    }
    const zoom = reduceMotion ? 0 : focus;
    const approach = atIntro && !reduceMotion ? smooth(0, 2.9, introTime) : 1;
    const atMachine = walker.mode() === "machine";
    const fov = atIntro ? (portrait ? 67 : 46) : portrait ? 70 : 58;
    camera.fov = rig.resolveCameraFov({
      firstPerson: true,
      firstPersonFov: field
        ? T.MathUtils.lerp(
            T.MathUtils.lerp(
              portrait ? 76 : 64,
              portrait ? 83 : 74,
              walker.machineBlend,
            ),
            fov - zoom * 5,
            smooth(0, 1, walker.blend),
          )
        : fov,
    });
    camera.updateProjectionMatrix();
    const target = rig.smoothPosition(
      center,
      { x: look.yaw, y: look.pitch, z: 0 },
      { deltaSeconds: dt, frequencyHz: 12 },
    );
    Object.assign(center, target);
    // Leave Raymond in the uncovered part of the view beside the handset.
    const phoneTarget = phoneOpen && !portrait ? 1 : 0;
    phoneShift +=
      (phoneTarget - phoneShift) *
      (reduceMotion || portrait ? 1 : rig.exponentialSmoothingAlpha(13, dt));
    const cameraX = atMenu && !portrait ? -1.25 : 0;
    const cameraSettings = {
      focus: {
        x: cameraX + (0.92 - cameraX) * phoneShift,
        z: atIntro
          ? 2.48 - (portrait ? 0.37 : 1.03) * approach
          : 2.52 - zoom * 0.69 + (furnished && field ? 0.296 * (1 - zoom) : 0),
      },
      yaw: -Math.PI / 2 + center.x * (1 - zoom),
      pitch: atIntro
        ? portrait
          ? -0.135
          : -0.105
        : (atMenu ? -0.182 : -0.276) + center.y * (1 - zoom) - zoom * 0.453,
      eyeHeight:
        (atIntro ? 1.26 : 1.63) -
        zoom * 0.2 +
        (renderer.isWebGLRenderer ? Math.sin(t * 1.54) * 0.012 : 0),
    };
    const pose = rig.computeFirstPersonPose(
      field ? walker.pose(cameraSettings) : cameraSettings,
    );
    camera.position.copy(pose.position);
    camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    chair.visible = field && walker.blend < 0.86;
    landscape(t, portrait, camera.position);
    lantern(t, moveLamp);
    renderer.cacheScenery?.(
      scenery,
      Number(chair.visible) + 2 * Number(moveLamp),
    );
    display.update(t);
    if (atMachine) {
      const outcome = machine.update(dt, t, reduceMotion);
      if (outcome && active)
        sound?.(
          outcome === "nothing"
            ? "thud"
            : outcome === "dollar"
              ? "jackpot"
              : "win",
        );
    } else machine.clear();
    const collect = smooth(1.91, 2.34, age) - smooth(2.34, 2.56, age);
    const impact = bear.update({
      dt,
      time: t,
      target: camera.position,
      speaking: speaking && !reduceMotion,
      collect,
      urgent,
      reduced: reduceMotion,
      active,
    });
    if (impact) sound?.("thud");
    if (crew.update(t, dt, reduceMotion) && active) sound?.("crack");
    pennies.update({
      time: t,
      age,
      pack,
      powered,
      portrait,
      canCrack,
      showHands: field && walker.mode() === "seated",
      closeUp,
      // Raise the featured penny a little on short screens so its bottom
      // edge clears the fixed-size price and inspection button.
      liftY: 0.041 + 0.037 * (1 - smooth(310, 390, height)),
      turn: reduceMotion ? -0.08 : 0.34 * Math.sin((actionTime - 2.53) * 1.9),
    });
    renderer.render(scene, camera);
    return active ? walker.chairMarker(camera) : null;
  }
  function targetAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((x - rect.left) * 2) / rect.width - 1,
      1 - ((y - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(pointer, camera);
    if (walker.mode() === "machine") return machine.hit(ray, true);
    if (walker.mode() !== "walking" && walker.mode() !== "seated") return;
    if (
      walker.mode() === "walking" &&
      camera.position.z >= 2.42 &&
      ray.intersectObject(chair, true).some(visibleSurface)
    )
      return "chair";
    if (walker.mode() === "walking" && machine.hit(ray)) return "machine";
    const item = display.hit(ray);
    if (item) return item;
    if (crew.hit(ray)) return "crew";
    if (
      (walker.mode() !== "seated" || pointer.y > 0.05) &&
      ray.intersectObject(bear.head, true).some(visibleSurface)
    )
      return "raymond";
    return walker.mode() === "seated" ? "crack" : null;
  }
  return {
    canvas,
    frame,
    reset,
    mode: walker.mode,
    setStick: walker.setStick,
    toggleSeat() {
      reset();
      if (walker.seated) {
        walker.stand();
        actionTime = -0.001;
      } else walker.sit();
    },
    targetAt,
    approachMachine: walker.approachMachine,
    leaveMachine: walker.leaveMachine,
    machine,
    provoke: bear.provoke,
    syncDesk,
    key(code, down) {
      const wasSeated = walker.seated;
      const handled = walker.key(code, down);
      if (wasSeated && !walker.seated) actionTime = -0.001;
      return handled;
    },
    beginPointer(x, y) {
      dragging = { x, y, dist: 0 };
    },
    movePointer(x, y) {
      if (!dragging) return;
      const dx = x - dragging.x,
        dy = y - dragging.y;
      dragging.dist += Math.hypot(dx, dy);
      dragging.x = x;
      dragging.y = y;
      if (dragging.dist >= 6) pan(dx, dy);
    },
    endPointer() {
      const tap = dragging && dragging.dist < 6;
      dragging = null;
      return tap;
    },
    crack(coins, reduceMotion, focusIndex = -1) {
      reset();
      walker.sit(true);
      actionTime = reduceMotion ? 1.26 : 0;
      hasFeature = focusIndex >= 0;
      pennies.scatter(coins, portrait, focusIndex);
    },
    clear() {
      actionTime = -0.001;
      phoneShift = 0;
      syncDesk({ workers: [], types: [], bills: [] });
      walker.spawn();
      reset();
    },
  };
}
