import * as T from "three";
import { box, cylinder, glow, group, mesh, shade, texture, tau } from "./art";

// Unlit mountain silhouettes recede from near-black spruce to the sun.
export function forest(scene, random) {
  const sky = texture(8, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [offset, color] of [
      [0, "#160e32"],
      [0.13, "#502041"],
      [0.35, "#892c45"],
      [0.51, "#f05935"],
      [0.66, "#ffb44d"],
      [1, "#fa8361"],
    ])
      g.addColorStop(offset, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  mesh(
    scene,
    new T.PlaneGeometry(340, 90),
    new T.MeshBasicMaterial({ map: sky }),
    0,
    18,
    -68,
  );
  const sun = group(scene, -16, 5.4, -36);
  mesh(
    sun,
    new T.CircleGeometry(3.25, 64),
    new T.MeshBasicMaterial({ color: "#ffec9c" }),
  );
  glow(sun, 0, 0, 0.2, 19, "#ff9b3a");
  const haze = new T.MeshBasicMaterial({
    color: "#ffd094",
    transparent: true,
    opacity: 0.15,
  });
  for (let i = 0; i < 32; i++) {
    box(
      scene,
      haze,
      random() * 10 + 2,
      0.02 + random() * 0.27,
      0.01,
      (random() - 0.5) * 90,
      random() * 12,
      -30,
    );
  }
  for (let i = 0; i < 38; i++) {
    const h = random() * 6 + 4;
    cylinder(
      scene,
      new T.MeshBasicMaterial({ color: i % 2 ? "#963644" : "#b84343" }),
      0,
      5 + random() * 6,
      h,
      (random() - 0.5) * 90,
      h / 2 - 4,
      -22 - random() * 5,
      5,
    );
  }
  // Batch the forest into a single draw per depth layer.
  for (const [depth, color, height] of [
    [18, "#8d3442", 5],
    [12, "#53223a", 4],
    [8, "#27162e", 3.7],
    [5, "#161327", 3.45],
  ]) {
    const count = depth > 8 ? 94 : 36;
    const trees = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 6),
      new T.MeshBasicMaterial({ color }),
      count * 4,
    );
    const tree = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const x = (i / count - 0.5) * depth * 4;
      const z = -depth - random() * 3;
      const h =
        height *
        (0.5 + 0.6 * random()) *
        (depth < 8 && Math.abs(x) > 5 ? 1.48 : 1);
      for (let level = 0; level < 4; level++) {
        const w = h * (0.068 + level * 0.036);
        tree.scale.set(w, h * 0.32, w);
        tree.position.set(x, h * (0.79 - level * 0.178) - 2.15, z);
        tree.rotation.y = random();
        tree.updateMatrix();
        trees.setMatrixAt(i * 4 + level, tree.matrix);
      }
    }
    scene.add(trees);
  }
  box(scene, "#251421", 80, 0.2, 80, 0, -1, 0);
  const sparks = new T.BufferGeometry();
  const dots = [];
  for (let i = 0; i < 170; i++)
    dots.push(14 * random() - 7, 5 * random() - 1, -6 * random());
  sparks.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const fireflies = new T.Points(
    sparks,
    new T.PointsMaterial({
      color: "#ffcc74",
      size: 0.017,
      transparent: true,
      opacity: 0.8,
    }),
  );
  scene.add(fireflies);
  return (time, portrait) => {
    sun.position.x = portrait ? -9 : -16;
    fireflies.position.set(
      0.1 * Math.sin(time),
      0.2 * Math.sin(time * 0.72),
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
  return (time) => {
    flame.intensity =
      2.4 + Math.cos(time * 8) * 0.19 + Math.sin(time * 5) * 0.2;
    halo.material.opacity = 0.77 + Math.sin(time * 4) * 0.08;
  };
}
