import * as T from "three";
import { box, cylinder, glow, group, mesh, oval, shade } from "./art";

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
  const eyes = [];
  const paws = [];
  for (const side of [-1, 1]) {
    const half = group(head);
    half.scale.x = side;
    // Ear shells and tufts.
    oval(half, fur, 0.34, 0.36, 0.2, 0.805, 0.75, -0.11);
    oval(half, dark, 0.235, 0.245, 0.12, 0.83, 0.77, -0.01);
    oval(half, "#45202a", 0.144, 0.17, 0.1, 0.85, 0.76, 0.035);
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
    eyes.push(eye);
    oval(
      eye,
      new T.MeshBasicMaterial({ color: "#ffae25" }),
      0.167,
      0.093,
      0.063,
      0,
      0,
      0,
    );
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
    oval(eye, black, 0.041, 0.063, 0.016, -0.025, 0, 0.066);
    oval(
      eye,
      new T.MeshBasicMaterial({ color: "#ffffff" }),
      0.015,
      0.019,
      0.01,
      -0.038,
      0.023,
      0.083,
    );
    glow(eye, 0, 0, 0.02, 0.52, "#ff4900").material.opacity = 0.35;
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
    oval(half, fur, 0.75, 0.92, 0.69, 1.29, -1.14, 0.03).rotation.z = 0.25;
    const paw = group(body, side * 1.06, 0.168, 1.64);
    paws.push(paw);
    oval(paw, fur, 0.45, 0.26, 0.66, 0, 0.03, -0.19);
    shade(paw, 0, -0.165, 0.17, 1.15, 1);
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
  }
  oval(head, honey, 0.29, 0.32, 0.33, 0, -0.18, 0.805);
  oval(head, black, 0.305, 0.185, 0.181, 0, -0.243, 1.109);
  oval(head, "#663638", 0.135, 0.027, 0.087, -0.072, -0.118, 1.202);
  for (const side of [-1, 1])
    oval(head, "#080610", 0.066, 0.041, 0.042, side * 0.134, -0.257, 1.25);
  return (time, speaking = false, collect = 0) => {
    head.position.y = 1.45 + Math.sin(time * 1.83) * 0.025;
    head.rotation.y = Math.sin(time * 0.91) * 0.034;
    head.rotation.x = 0.025 + Math.sin(time * 1.63) * 0.017 + collect * 0.06;
    chin.position.y =
      -0.62 - (speaking ? 0.052 + 0.047 * Math.cos(20 * time) : 0);
    const blink = Math.min(1, Math.abs(((time + 1.4) % 5.1) - 4.7) * 10);
    for (const eye of eyes) eye.scale.y = blink;
    for (const [i, paw] of paws.entries()) {
      paw.position.z = 1.64 + 0.12 * collect;
      paw.rotation.x = -0.012 * Math.sin(1.6 * time + i) - 0.11 * collect;
    }
  };
}
