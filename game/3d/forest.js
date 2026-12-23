import * as T from "three";
import { box, cylinder, glow, group, mesh, shade, texture, tau } from "./art";

// A continuous dusk sky for the full turn around the trading post.
export function forest(scene, random) {
  const sky = texture(8, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [t, color] of [
      [0, "#130f2f"],
      [0.215, "#312047"],
      [0.348, "#873653"],
      [0.412, "#ed5d39"],
      [0.473, "#ffae53"],
      [0.5, "#ffbc62"],
      [0.63, "#72283b"],
      [1, "#260f28"],
    ])
      g.addColorStop(t, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const dome = mesh(
    scene,
    new T.SphereGeometry(91, 32, 30),
    new T.MeshBasicMaterial({ map: sky, side: T.DoubleSide }),
  );
  dome.renderOrder = 10;
  const sun = group(scene, -16, 5.4, -36);
  mesh(
    sun,
    new T.CircleGeometry(3.25, 56),
    new T.MeshBasicMaterial({ color: "#ffec9c" }),
  );
  glow(sun, 0, 0, 0.2, 19, "#ff9b3a");
  const temp = new T.Object3D();
  function place(instances, index, x, y, z, w, h, d, yaw) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, yaw, 0);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    instances.setMatrixAt(index, temp.matrix);
  }
  const haze = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      color: "#ffd094",
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    78,
  );
  for (let i = 0; i < haze.count; i++) {
    const a = tau * random();
    place(
      haze,
      i,
      Math.sin(a) * 41,
      random() * 15,
      Math.cos(a) * 41,
      random() * 9 + 3,
      random() * 0.29 + 0.035,
      0.04,
      a,
    );
  }
  scene.add(haze);
  // Overlapping layers get cooler and darker toward the platform.
  for (const [distance, color, scale] of [
    [46, "#c24949", 0.24],
    [31, "#8b354b", 0.19],
  ]) {
    const peaks = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 5),
      new T.MeshBasicMaterial({ color }),
      55,
    );
    for (let i = 0; i < 55; i++) {
      const a = (i * tau) / 55;
      const h = distance * scale * (0.57 + random() * 0.58);
      place(
        peaks,
        i,
        distance * Math.sin(a),
        h / 2 - 3.55,
        distance * Math.cos(a),
        h * 0.88,
        h,
        h * 0.57,
        random(),
      );
    }
    peaks.renderOrder = distance > 40 ? 8 : 7;
    scene.add(peaks);
  }
  for (const [radius, color, height, count] of [
    [24, "#652540", 7, 222],
    [17, "#3c1c37", 5.6, 160],
    [12.9, "#231831", 5.2, 117],
  ]) {
    const trees = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 5),
      new T.MeshBasicMaterial({ color }),
      count * 3,
    );
    for (let i = 0; i < count; i++) {
      const a = ((i + random() * 0.8) * tau) / count,
        d = radius + random() * 2;
      const h =
        height * (0.64 + random() * 0.6) * (Math.cos(a) < -0.72 ? 0.78 : 1);
      for (let j = 0; j < 3; j++) {
        const w = h * (0.097 + 0.049 * j);
        place(
          trees,
          i * 3 + j,
          d * Math.sin(a),
          h * (0.81 - j * 0.205) - 2.76,
          d * Math.cos(a),
          w,
          h * 0.437,
          w,
          a,
        );
      }
    }
    trees.renderOrder = radius / 5;
    scene.add(trees);
  }
  // Nearby trunks give the player parallax landmarks when walking.
  const treeGroup = group(scene);
  const trunks = new T.InstancedMesh(
    new T.CylinderGeometry(0.126, 0.21, 1, 6),
    new T.MeshLambertMaterial({ color: "#3c2330", flatShading: true }),
    36,
  );
  const firs = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 7),
    new T.MeshLambertMaterial({ flatShading: true }),
    trunks.count * 4,
  );
  const greens = ["#17353d", "#213541", "#22283b", "#31213b"];
  for (let i = 0; i < trunks.count; i++) {
    const a = ((i + random() * 0.63) * tau) / trunks.count;
    const x = Math.sin(a),
      z = Math.cos(a);
    const d = Math.min(8.7 / Math.abs(x), 9.35 / Math.abs(z)) + random() * 1.3;
    const h =
      (z < -0.67 && Math.abs(x) < 0.74 ? 3.8 : 5.8) * (0.66 + random() * 0.72);
    place(trunks, i, d * x, h * 0.296 - 1.6, d * z + 1.21, 1, h * 0.65, 1, 0);
    for (let j = 0; j < 4; j++) {
      const r = h * (0.081 + j * 0.031);
      place(
        firs,
        i * 4 + j,
        d * x,
        h * (0.82 - j * 0.155) - 1.47,
        d * z + 1.21,
        r,
        h * 0.338,
        r,
        a + 0.26 * j,
      );
      firs.setColorAt(i * 4 + j, new T.Color(greens[j]));
    }
  }
  trunks.renderOrder = firs.renderOrder = 2;
  treeGroup.add(trunks, firs);
  box(scene, "#251421", 91, 0.2, 91, 0, -1.65, 0);
  const sparks = new T.BufferGeometry();
  const dots = [];
  for (let i = 0; i < 370; i++)
    dots.push(23 * random() - 11.5, random() * 5 - 1, 20 * random() - 10);
  sparks.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const fireflies = new T.Points(
    sparks,
    new T.PointsMaterial({
      color: "#ffcc74",
      size: 0.016,
      transparent: true,
      opacity: 0.77,
    }),
  );
  scene.add(fireflies);
  return (time, portrait, position) => {
    dome.position.copy(position);
    sun.position.x = portrait ? -9 : -16;
    fireflies.position.set(
      0.16 * Math.sin(time),
      0.22 * Math.sin(time * 0.72),
      0,
    );
  };
}

export function desk(scene, random) {
  const wood = texture(2048, 1024, (c, w, h) => {
    for (let j = 0; j < 8; j++) {
      const top = (j * h) / 8;
      c.fillStyle = ["#9b5032", "#aa5932", "#99472a", "#914429"][j % 4];
      c.fillRect(0, top, w, 128);
      for (let i = 0; i < 260; i++) {
        const x = random() * w,
          y = top + random() * 128;
        c.fillStyle = i % 2 ? "#ffce7c28" : "#40122340";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + random() * 450, y - 2);
        c.lineTo(x + 12, y + 1 + random() * 4);
        c.fill();
      }
      c.fillStyle = "#36181a";
      c.fillRect(0, top, w, 5);
      c.fillStyle = "#da7c43";
      c.fillRect(0, top + 5, w, 3);
      for (const x of [45, w - 45]) {
        c.fillStyle = "#3f2423";
        c.beginPath();
        c.arc(x, top + 64, 8, 0, tau);
        c.fill();
      }
    }
  });
  const top = mesh(
    scene,
    new T.PlaneGeometry(6.8, 3.9),
    new T.MeshLambertMaterial({ map: wood }),
    0,
    0,
    0.59,
  );
  top.rotation.x = -Math.PI / 2;
  box(scene, "#572f27", 6.8, 0.14, 3.9, 0, -0.072, 0.59);
  const felt = texture(1024, 640, (c, w, h) => {
    const grad = c.createRadialGradient(512, 282, 70, 512, 310, 575);
    grad.addColorStop(0, "#29625a");
    grad.addColorStop(1, "#103031");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? "#e3da9933" : "#09202444";
      c.fillRect(random() * w, random() * h, random() * 6, 1.5);
    }
    c.strokeStyle = "#d9b574";
    c.lineWidth = 3;
    c.setLineDash([8, 7]);
    c.strokeRect(13, 13, w - 26, h - 26);
    c.setLineDash([]);
    c.strokeRect(28, 28, w - 56, h - 56);
    for (const x of [50, w - 50])
      for (const y of [50, h - 50]) {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.strokeRect(-9, -9, 18, 18);
        c.restore();
      }
    c.globalAlpha = 0.23;
    c.lineWidth = 4;
    for (const r of [145, 158]) {
      c.beginPath();
      c.arc(512, 320, r, 0, tau);
      c.stroke();
    }
    c.fillStyle = "#dfc487";
    c.textAlign = "center";
    c.font = "bold 228px serif";
    c.fillText("¢", 512, 372);
  });
  box(scene, "#291d1b", 2.95, 0.018, 1.85, 0, 0.01, 0.16);
  mesh(
    scene,
    new T.PlaneGeometry(2.92, 1.82),
    new T.MeshLambertMaterial({ map: felt }),
    0,
    0.02,
    0.16,
  ).rotation.x = -Math.PI / 2;
  // Iron hurricane lamp and its cage.
  const lamp = group(scene, -1.78, 0, -0.65);
  shade(lamp, 0, 0.004, 0, 1.1, 0.9);
  const iron = "#29212a",
    brass = "#a85d32";
  for (const [y, r1, r2, h, m] of [
    [0.05, 0.22, 0.26, 0.1, iron],
    [0.13, 0.19, 0.21, 0.06, brass],
    [0.71, 0.25, 0.26, 0.055, iron],
    [0.79, 0.12, 0.25, 0.14, iron],
    [0.88, 0.105, 0.115, 0.07, brass],
  ])
    cylinder(lamp, m, r1, r2, h, 0, y, 0);
  const lens = new T.MeshBasicMaterial({ color: "#ffe895" });
  cylinder(lamp, lens, 0.15, 0.18, 0.54, 0, 0.42, 0);
  for (let i = 0; i < 4; i++) {
    const theta = (tau * (i + 0.5)) / 4;
    cylinder(
      lamp,
      iron,
      0.016,
      0.016,
      0.56,
      Math.cos(theta) * 0.22,
      0.43,
      Math.sin(theta) * 0.22,
      6,
    );
  }
  mesh(lamp, new T.TorusGeometry(0.16, 0.015, 5, 18), iron, 0, 0.99, 0);
  const halo = glow(lamp, 0, 0.42, 0.18, 1.56, "#ff8f13");
  const flame = new T.PointLight("#ff9631", 2, 3);
  flame.position.set(0, 0.48, 0.3);
  lamp.add(flame);
  return (time, moveAside) => {
    if (moveAside) lamp.position.set(-2.955, 0, 0.095);
    else lamp.position.set(-1.78, 0, -0.65);
    flame.intensity =
      2.4 + Math.cos(time * 8) * 0.19 + Math.sin(time * 5) * 0.2;
    halo.material.opacity = 0.77 + Math.sin(time * 4) * 0.08;
  };
}
