import * as T from "three";
import { createPennies } from "./pennies";
import { forest, desk } from "./forest";
import { raymond } from "./raymond";
import { smooth } from "./art";
import { createSoftwareRenderer } from "./software";

export function createTable(canvas, engine, openingSeconds = 0.56) {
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
    // The price is already credited at 1.12. Keep the settled faces in view
    // for a beat before Raymond takes them. A new crack interrupts this part.
    if (actionTime >= 0) {
      actionTime += dt * actionRate;
      if (actionTime > 2.56) actionTime = -0.28;
    } else actionTime = Math.min(-0.0001, actionTime + dt * actionRate);
    const age = reduceMotion ? (actionTime >= 0 ? 1.55 : -0.001) : actionTime;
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
    crack(coins, reduceMotion) {
      reset();
      actionTime = reduceMotion ? 1.26 : 0;
      pennies.scatter(coins, portrait);
    },
    clear() {
      actionTime = -0.001;
      phoneShift = 0;
      reset();
    },
  };
}
