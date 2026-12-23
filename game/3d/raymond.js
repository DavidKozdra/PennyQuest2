import * as T from "three";
import {
  batchSolids,
  box,
  cylinder,
  glow,
  group,
  link,
  oval,
  shade,
  smooth,
} from "./art";

export function raymond(scene) {
  const fur = "#652e23",
    dark = "#321721",
    black = "#160e19",
    honey = "#d78645";
  const body = group(scene, 0, 0, -2.88);
  oval(body, fur, 1.68, 1.85, 1.1, 0, 0, -0.36);
  oval(body, dark, 0.96, 0.9, 0.6, 0, 0.31, 0.24);
  const head = group(body, 0, 1.45, 0.04);
  oval(head, fur, 1.09, 0.98, 0.81, 0, 0.04, 0);
  const chin = group(head, 0, -0.62, 0.54);
  oval(chin, dark, 0.53, 0.29, 0.39, 0, -0.04, 0);
  oval(chin, black, 0.47, 0.17, 0.37, 0, 0.012, 0.13);
  oval(chin, "#9d5138", 0.29, 0.068, 0.18, 0, -0.12, 0.26);
  // The lower teeth travel with the jaw when he bares his fangs.
  for (const side of [-1, 1]) {
    cylinder(
      chin,
      "#f3c68b",
      0.007,
      0.044,
      0.128,
      side * 0.243,
      -0.065,
      0.373,
      6,
    ).rotation.z = side * 0.15;
  }
  batchSolids(chin);
  const eyes = [];
  const amber = new T.Color("#ffae25"),
    scarlet = new T.Color("#ff310f");
  const iris = new T.MeshBasicMaterial({ color: amber });
  const breath = [];
  const paws = [];
  for (const side of [-1, 1]) {
    const half = group(head);
    half.scale.x = side;
    // Ear shells and tufts.
    const ear = group(half, 0.805, 0.75, -0.11);
    oval(ear, fur, 0.34, 0.36, 0.2, 0, 0, 0);
    oval(ear, dark, 0.235, 0.245, 0.12, 0.025, 0.02, 0.1);
    oval(ear, "#45202a", 0.144, 0.17, 0.1, 0.045, 0.01, 0.145);
    batchSolids(ear);
    for (let i = 0; i < 3; i++) {
      const tuft = cylinder(
        half,
        i === 1 ? "#552222" : fur,
        0.24,
        0.015,
        0.54,
        0.9 - 0.068 * i,
        -i * 0.205,
        0.11,
        5,
      );
      tuft.rotation.z = 0.62;
    }
    oval(half, dark, 0.48, 0.46, 0.32, 0.5, -0.14, 0.49).rotation.z = 0.37;
    const socket = group(half, 0.425, 0.005, 0.793);
    socket.rotation.z = 0.3;
    socket.rotation.y = 0.34;
    oval(socket, black, 0.262, 0.158, 0.08, 0, 0, 0);
    const eye = group(socket, 0, 0, 0.047);

    oval(eye, iris, 0.167, 0.093, 0.063, 0, 0, 0);
    oval(
      eye,
      new T.MeshBasicMaterial({ color: "#fff3ac" }),
      0.113,
      0.075,
      0.06,
      -0.01,
      0,
      0.009,
    );
    const pupil = group(eye);
    oval(pupil, black, 0.041, 0.063, 0.016, -0.025, 0, 0.066);
    oval(
      pupil,
      new T.MeshBasicMaterial({ color: "#ffffff" }),
      0.015,
      0.019,
      0.01,
      -0.038,
      0.023,
      0.083,
    );
    const shine = glow(eye, 0, 0, 0.02, 0.52, "#ff4900");
    const brow = oval(half, "#35151a", 0.444, 0.106, 0.136, 0.397, 0.14, 0.83);
    brow.rotation.set(0, 0.34, 0.39);
    // Cream muzzle, fangs and nostrils.
    oval(half, honey, 0.33, 0.267, 0.32, 0.193, -0.335, 0.849).rotation.z =
      -0.29;
    const fang = cylinder(
      half,
      "#ffe4af",
      0.056,
      0.005,
      0.213,
      0.342,
      -0.605,
      1.005,
      7,
    );
    fang.rotation.z = -0.1;
    const nostril = oval(
      half,
      "#080610",
      0.066,
      0.041,
      0.042,
      0.134,
      -0.257,
      1.25,
    );
    eyes.push({ side, eye, brow, pupil, ear, shine, nostril });
    for (let i = 0; i < 4; i++) {
      const vapor = new T.MeshBasicMaterial({
        color: "#ffe3c3",
        transparent: true,
        depthWrite: false,
      });
      const puff = oval(head, vapor, 0, 0, 0, 0, 0, 0);
      puff.visible = false;
      breath.push({ puff, side, delay: i * 0.065 });
    }

    const shoulder = oval(body, fur, 0.75, 0.92, 0.69, side * 1.29, 0.31, 0.07);
    shoulder.rotation.z = side * 0.25;
    const forearm = oval(body, fur, 0.486, 1, 0.45, 0, 0, 0);
    const paw = group(body, side * 1.06, 0.168, 1.64);
    const wrist = new T.Vector3();
    const shadow = shade(body, side * 1.06, 0.003, 1.81, 1.15, 1);
    paws.push({ side, paw, forearm, wrist, shoulder, shadow });
    oval(paw, fur, 0.45, 0.26, 0.66, 0, 0.03, -0.19);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.196;
      const z = 0.25 - Math.abs(x) * 0.27;
      oval(paw, i % 2 ? "#713422" : "#60291e", 0.13, 0.18, 0.255, x, 0, z);
      const claw = cylinder(
        paw,
        "#ffe1a1",
        0.058,
        0.007,
        0.23,
        x,
        -0.092,
        z + 0.226,
        6,
      );
      claw.rotation.x = -0.78;
    }
    batchSolids(paw);
  }
  oval(head, honey, 0.29, 0.32, 0.33, 0, -0.18, 0.805);
  oval(head, black, 0.305, 0.185, 0.181, 0, -0.243, 1.109);
  oval(head, "#663638", 0.135, 0.027, 0.087, -0.072, -0.118, 1.202);

  // Wind-up, strike, recoil and recovery. Provoking him cycles through a
  // different sequence from the idle scowls, without changing the ledger.
  const gestures = ["huff", "left", "snarl", "right", "double"];
  const reactions = ["double", "snarl", "right", "huff", "left"];
  let gesture = "",
    age = 3,
    wait = 1.65,
    idle = 0,
    taps = 0,
    gaze = 0;
  function begin(name) {
    gesture = name;
    age = 0;
    wait = 4.55 + (idle % 3) * 0.46;
  }
  function provoke() {
    if (age >= 0.88 || taps === 0) begin(reactions[taps++ % reactions.length]);
  }
  function update({
    dt,
    time,
    target,
    speaking,
    collect,
    urgent,
    reduced,
    active,
  }) {
    const previous = age;
    if (!reduced) {
      age += dt;
      wait -= dt * (urgent ? 1.62 : 1);
      if (wait <= 0 && !collect) begin(gestures[idle++ % gestures.length]);
    }
    const t = reduced ? 3 : age;
    const slam = ["left", "right", "double"].includes(gesture);
    const impact = slam && previous < 0.68 && t >= 0.68 && t < 1.1;
    const arc = (a, b, c, d) => smooth(a, b, t) - smooth(c, d, t);
    const glare = arc(0, 0.31, 1.19, 1.92);
    const growl =
      gesture === "snarl" || gesture === "double"
        ? arc(0.31, 0.62, 1.12, 1.63)
        : 0;
    const huff = gesture === "huff" ? arc(0.16, 0.52, 0.9, 1.38) : 0;
    const windup = slam ? arc(0, 0.44, 0.49, 0.68) : 0;
    const recoil = slam ? arc(0.6, 0.68, 0.7, 1.02) : 0;
    const tension = Math.min(1, glare + (urgent ? 0.28 : 0));
    const dx = target.x,
      dz = target.z - body.position.z;
    // Raymond turns his head as far as his shoulders allow. Don't snap
    // from left to right when the player walks directly behind him.
    const facing = Math.atan2(dx, Math.max(1.6, dz));
    gaze +=
      (T.MathUtils.clamp(facing, -0.83, 0.83) - gaze) *
      (reduced ? 1 : 1 - Math.exp(-dt * 7));
    const nod = Math.sin(time * 1.83);
    head.position.set(
      0.15 * gaze,
      1.45 + nod * 0.025 + 0.09 * windup - 0.145 * recoil - 0.085 * growl,
      0.04 + 0.32 * growl + 0.165 * huff + 0.11 * recoil - 0.081 * windup,
    );
    head.rotation.y = gaze + Math.sin(time * 0.91) * 0.034;
    head.rotation.z =
      (gesture === "right" ? -0.105 : 0.105) * windup +
      growl * 0.033 * Math.sin(t * 26);
    head.rotation.x =
      0.025 +
      Math.sin(time * 1.63) * 0.017 +
      collect * 0.06 +
      recoil * 0.13 -
      growl * 0.107 +
      huff * 0.058 -
      (target.y - 1.6) * 0.08;
    const dialogue = speaking ? 0.052 + 0.047 * Math.cos(20 * time) : 0;
    chin.position.y =
      -0.62 -
      dialogue -
      growl * (0.18 + 0.018 * Math.sin(34 * t)) +
      0.024 * huff;
    chin.rotation.x = growl * 0.225;
    chin.position.z = 0.54 + 0.02 * growl;
    const blink = Math.min(1, Math.abs(((time + 1.4) % 5.1) - 4.7) * 10);
    iris.color.lerpColors(amber, scarlet, tension);
    for (const { side, eye, brow, pupil, shine, ear, nostril } of eyes) {
      pupil.position.x =
        side * 0.052 * T.MathUtils.clamp(facing - gaze * 0.61, -1, 1);
      pupil.scale.x = 1 - tension * 0.39;
      eye.scale.y = blink * (1 - 0.28 * tension + 0.39 * growl);
      shine.material.opacity = 0.35 + 0.35 * tension;
      brow.rotation.z = 0.39 + tension * 0.17 - 0.14 * growl;
      brow.position.y = 0.14 - 0.027 * tension + 0.042 * growl;
      ear.rotation.z = -0.76 * tension;
      ear.position.y = 0.75 - 0.127 * tension;
      ear.position.x = 0.805 + 0.123 * tension;
      ear.position.z = -0.11 - 0.08 * tension;
      nostril.scale.set(
        0.066 + 0.022 * huff,
        0.041 + 0.016 * huff,
        0.042 + 0.018 * huff,
      );
    }
    for (const { puff, side, delay } of breath) {
      const v = (t - 0.55 - delay) / 0.66;
      puff.visible = gesture === "huff" && v > 0 && v < 1;
      if (!puff.visible) continue;
      puff.position.set(
        side * (0.134 + 0.51 * v),
        -0.257 - 0.39 * v + 0.38 * v * v,
        1.25 + 0.84 * v,
      );
      puff.scale.setScalar(0.025 + v * 0.107);
      puff.material.opacity = 0.52 * Math.sin(Math.PI * v);
    }
    for (const { side, paw, forearm, wrist, shoulder, shadow } of paws) {
      const striking =
        gesture === "double" || gesture === (side > 0 ? "right" : "left");
      const lift = striking ? windup : 0;
      const hit = striking ? recoil : 0;
      const sweep = collect * (1 - lift);
      shoulder.position.y = 0.31 + 0.21 * lift - 0.055 * hit + nod * 0.009;
      paw.position.set(
        side * (1.06 + 0.096 * lift - 0.09 * sweep),
        0.168 + 0.717 * lift,
        1.64 + 0.15 * sweep - 0.08 * lift + 0.082 * hit,
      );
      paw.rotation.x =
        -0.012 * Math.sin(1.6 * time + side) - 0.11 * sweep - 0.54 * lift;
      paw.rotation.z = side * 0.19 * lift;
      shadow.position.z = paw.position.z + 0.17;
      shadow.material.opacity = 0.62 - 0.49 * lift;
      wrist.copy(paw.position);
      wrist.z -= 0.18;
      link(forearm, shoulder.position, wrist, 0.21);
    }
    return active && impact;
  }
  return { head, provoke, update };
}
