import * as T from "three";
import { createMint } from "./mint";
export { pennyFace } from "./mint";
import { createPennies } from "./pennies";
import { forest, desk } from "./forest";
import { raymond } from "./raymond";
import { smooth } from "./art";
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
  let yaw,
    tilt,
    drag = null,
    anim = 0,
    reduced = false;
  function draw() {
    penny.rotation.set(Math.PI / 2 + tilt, yaw, 0, "YXZ");
    renderer.render(scene, camera);
  }
  function flip() {
    cancelAnimationFrame(anim);
    const from = yaw,
      pitch = tilt;
    const to = (Math.round(yaw / Math.PI) + 1) * Math.PI;
    const start = performance.now();
    function rotate(t) {
      const u = reduced ? 1 : smooth(0, 340, t - start);
      yaw = from + (to - from) * u;
      tilt = pitch * (1 - u);
      draw();
      if (u < 1 && canvas.isConnected) anim = requestAnimationFrame(rotate);
    }
    rotate(start);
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
    show(spec, reduceMotion) {
      cancelAnimationFrame(anim);
      drag = null;
      reduced = reduceMotion;
      yaw = -0.13;
      tilt = -0.085;
      mint.issue([spec], 512);
      draw();
    },
  };
}

export function createTable(source, engine, openingSeconds = 0.56) {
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
  const landscape = forest(scene, random);
  const lantern = desk(scene, random);
  const bear = raymond(scene);
  const pennies = createPennies(scene, camera, random);
  // Speed up only the hand, coin and camera choreography. Idle motion,
  // controls and Raymond's dialogue stay on the normal clock.
  const actionRate = 1.12 / openingSeconds;
  let width = 0,
    height = 0,
    time = 0,
    actionTime = -0.001,
    hasFeature = false,
    portrait = false;
  let introTime = 0,
    phoneShift = 0,
    look = { yaw: 0, pitch: 0 },
    dragging = null,
    lastMove = 0;
  const controller = new engine.UI.characterController.CharacterController({
    navigatorApi: navigator,
  });
  const center = { x: 0, y: 0, z: 0 };
  const limit = (value, max) => Math.min(max, Math.max(-max, value));
  function pan(x, y) {
    look = rig.applyLookDelta(look.yaw, look.pitch, x, y, {
      yawSensitivity: 0.002,
      pitchSensitivity: 0.002,
      minimumPitch: -0.41,
      maximumPitch: 0.22,
    });
    look.yaw = limit(look.yaw, portrait ? 0.27 : 0.62);
    lastMove = time;
  }
  function reset() {
    look = { yaw: 0, pitch: 0 };
    controller.clear();
    dragging = null;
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
    },
  ) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      portrait = width / height < 0.94;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio || 1, 1.75, 1650 / Math.max(width, height)),
      );
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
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
    const input = controller.sample();
    if (!phoneOpen && !blocked && !atMenu && !atIntro && input.active)
      pan(dt * input.x * 440, dt * input.y * 400);
    if (atMenu || atIntro || phoneOpen || blocked) reset();
    if (!dragging && time - lastMove > 1.5) {
      const factor = 1 - rig.exponentialSmoothingAlpha(3, dt);
      look.yaw *= factor;
      look.pitch *= factor;
    }
    const zoom = reduceMotion ? 0 : focus;
    const approach = atIntro && !reduceMotion ? smooth(0, 2.9, introTime) : 1;
    const fov = atIntro ? (portrait ? 67 : 46) : portrait ? 70 : 58;
    camera.fov = rig.resolveCameraFov({
      firstPerson: true,
      firstPersonFov: fov - zoom * 5,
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
    const pose = rig.computeFirstPersonPose({
      focus: {
        x: cameraX + (0.92 - cameraX) * phoneShift,
        z: atIntro
          ? 2.48 - (portrait ? 0.37 : 1.03) * approach
          : 2.52 - zoom * 0.69,
      },
      yaw: -Math.PI / 2 + center.x * (1 - zoom),
      pitch: atIntro
        ? portrait
          ? -0.135
          : -0.105
        : (atMenu ? -0.182 : -0.276) + center.y * (1 - zoom) - zoom * 0.453,
      eyeHeight:
        (atIntro ? 1.26 : 1.63) - zoom * 0.2 + Math.sin(t * 1.54) * 0.012,
    });
    camera.position.copy(pose.position);
    camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    landscape(t, portrait);
    lantern(t);
    const collect = smooth(1.91, 2.34, age) - smooth(2.34, 2.56, age);
    bear(t, speaking && !reduceMotion, collect);
    pennies.update({
      time: t,
      age,
      pack,
      powered,
      portrait,
      canCrack,
      showHands: !atMenu && !atIntro,
      closeUp,
      turn: reduceMotion ? -0.08 : 0.34 * Math.sin((actionTime - 2.53) * 1.9),
    });
    renderer.render(scene, camera);
  }
  return {
    canvas,
    frame,
    reset,
    key: (code, down) => controller.setKey(code, down),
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
      pan(dx, dy);
    },
    endPointer() {
      const tap = dragging && dragging.dist < 9;
      dragging = null;
      return tap;
    },
    crack(coins, reduceMotion, focusIndex = -1) {
      reset();
      actionTime = reduceMotion ? 1.26 : 0;
      hasFeature = focusIndex >= 0;
      pennies.scatter(coins, portrait, focusIndex);
    },
    clear() {
      actionTime = -0.001;
      phoneShift = 0;
      reset();
    },
  };
}
