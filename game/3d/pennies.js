import * as T from "three";
import {
  box,
  cylinder,
  group,
  mesh,
  oval,
  shade,
  smooth,
  texture,
  tau,
} from "./art";

function mint() {
  // A single atlas covers both embossed faces and the reeded edge. This keeps
  // a hundred spinning pennies down to one instanced draw call.
  const map = texture(512, 512, (c, w, h) => {
    const metal = c.createLinearGradient(0, 0, w, h);
    for (const [p, color] of [
      [0, "#ffca77"],
      [0.2, "#fb9941"],
      [0.48, "#c75020"],
      [0.75, "#ffc170"],
      [1, "#c64a13"],
    ])
      metal.addColorStop(p, color);
    c.fillStyle = metal;
    c.fillRect(0, 0, w, h);
    for (const [r, color, width] of [
      [245, "#6e270f", 11],
      [239, "#ffdb8a", 10],
      [211, "#7e2410", 4],
      [207, "#ffe197", 4],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.arc(256, 256, r, 0, tau);
      c.stroke();
    }
    c.textAlign = "center";
    c.font = "bold 260px Georgia,serif";
    for (const [n, color] of [
      [9, "#792d16"],
      [-5, "#ffdd89"],
      [0, "#e08035"],
    ]) {
      c.fillStyle = color;
      c.fillText("1¢", 256, 329 + n);
    }
    c.fillStyle = "#8e3216";
    c.font = "bold 38px monospace";
    c.fillText("COPPER", 256, 139);
    c.fillText("★  ★  ★", 256, 393);
    for (let i = 0; i < 64; i++) {
      c.fillRect(
        256 + 223 * Math.cos((tau * i) / 64) - 3,
        256 + 223 * Math.sin((tau * i) / 64) - 3,
        6,
        6,
      );
    }
    for (let i = 0; i < 128; i++) {
      c.fillStyle = i % 2 ? "#ee8a3c" : "#9e361b";
      c.fillRect(i * 4, 0, 4, 10);
    }
  });
  const geo = new T.CylinderGeometry(1, 1, 1, 36);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(geo.attributes.normal.getY(i)) < 0.5) uv.setY(i, 0.99);
    else
      uv.setXY(
        i,
        0.5 + (uv.getX(i) - 0.5) * 0.95,
        0.5 + (uv.getY(i) - 0.5) * 0.95,
      );
  }
  geo.clearGroups();
  const mat = new T.MeshPhongMaterial({
    map,
    shininess: 29,
    specular: 0x77442a,
  });
  return { geo, mat };
}

function hand(parent, side) {
  // Each pose is a right hand in local space. The left mirrors at the wrist.
  const h = group(parent);
  h.scale.x = side;
  const leather = "#592e20",
    hide = "#ba6029",
    stitch = "#f0ab52";
  const arm = group(h, 0.115, -0.13, 0.12);
  arm.rotation.z = 0.8;
  arm.rotation.x = -0.8;
  cylinder(arm, "#15494a", 0.115, 0.165, 0.59, 0, -0.26, 0, 10);
  for (const y of [-0.08, -0.13])
    cylinder(arm, "#24645e", 0.133, 0.135, 0.037, 0, y, 0, 10);
  cylinder(arm, "#321b1b", 0.122, 0.13, 0.08, 0, 0, 0);
  cylinder(arm, hide, 0.125, 0.129, 0.041, 0, 0, 0);
  box(arm, stitch, 0.068, 0.053, 0.02, 0, 0, 0.126);
  oval(h, leather, 0.128, 0.111, 0.129, 0.055, -0.055, 0.002);
  oval(h, hide, 0.115, 0.092, 0.085, 0.081, -0.048, 0.074);
  // Four curved fingertips cupping the underside and the opposing thumb.
  for (let i = 0; i < 4; i++) {
    const x = 0.087 - i * 0.048;
    const finger = group(h, x, -0.046, -0.055);
    finger.rotation.x = 0.16 * i;
    oval(finger, leather, 0.034, 0.044, 0.095, 0, -0.035, -0.012);
    oval(finger, hide, 0.034, 0.084 - i * 0.006, 0.046, 0, 0.019, -0.076);
    oval(finger, "#df8540", 0.033, 0.045, 0.049, 0, 0.067 - i * 0.006, -0.045);
  }
  const thumb = group(h, 0.016, -0.024, 0.084);
  thumb.rotation.z = 0.91;
  oval(thumb, leather, 0.053, 0.115, 0.059, 0, 0.022, 0);
  oval(thumb, hide, 0.047, 0.074, 0.052, 0, 0.078, 0.006);
  oval(thumb, "#d48645", 0.029, 0.04, 0.012, 0, 0.109, 0.049);
  return h;
}

function wrapper(tape, color, label) {
  const map = texture(512, 512, (c, w, h) => {
    c.fillStyle = tape ? "#8695ab" : color;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 512; i += 6) {
      c.fillStyle = i % 4 ? "#0e132a25" : "#ffffff26";
      c.fillRect(0, i, w, 2);
      if (tape) c.fillRect(i, 0, 2, h);
    }
    for (const i of [15, 33, 465, 483]) {
      c.fillStyle = tape ? "#424958" : "#4e1e14";
      c.fillRect(0, i, w, 7);
    }
    if (tape) {
      c.fillStyle = "#e2e5ee72";
      c.beginPath();
      c.moveTo(80, 0);
      c.lineTo(110, 0);
      c.lineTo(320, 512);
      c.lineTo(260, 512);
      c.fill();
    }
    c.translate(256, 256);
    c.rotate(-Math.PI / 2);
    c.fillStyle = "#2b1921";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 74px monospace";
    c.fillText(label, 0, 0, 403);
    c.fillRect(-169, 42, 338, 4);
    c.fillRect(-169, -46, 338, 4);
  });
  return new T.MeshPhongMaterial({
    map,
    side: T.DoubleSide,
    shininess: tape ? 25 : 5,
    specular: 0x444444,
  });
}

function buttonLegend(label) {
  const map = texture(256, 256, (ctx, w, h) => {
    ctx.strokeStyle = "#ffb18e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 120, 0, tau);
    ctx.stroke();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = "bold 94px monospace";
    ctx.fillStyle = "#a80d17";
    ctx.fillText(label, 128, 142, 211);
    ctx.fillStyle = "#ffedc3";
    ctx.fillText(label, 128, 136, 211);
  });
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

export function createPennies(scene, camera, random) {
  const { geo, mat } = mint();
  const model = new T.Object3D();
  // The piles along the rails are static. Draw the coins as one mesh.
  const piles = [
    [1.69, -0.65, 11],
    [1.89, -0.24, 5],
    [1.63, -0.29, 7],
    [-1.59, 0.02, 4],
    [-1.72, 0.34, 7],
    [1.61, 0.55, 3],
  ];
  const loose = 20;
  const change = new T.InstancedMesh(
    geo,
    mat,
    loose + piles.reduce((count, pile) => count + pile[2], 0),
  );
  scene.add(change);
  let index = 0;
  function placeCoin(x, y, z, r, h) {
    model.position.set(x, y, z);
    model.rotation.set(0, random() * tau, 0);
    model.scale.set(r, h, r);
    model.updateMatrix();
    change.setMatrixAt(index++, model.matrix);
  }
  for (const [x, z, n] of piles) {
    shade(scene, x, 0.003, z, 0.65, 0.58);
    for (let i = 0; i < n; i++)
      placeCoin(
        x + 0.025 * random(),
        0.018 + i * 0.035,
        z + 0.02 * random(),
        0.115,
        0.035,
      );
  }
  for (let i = 0; i < loose; i++) {
    const x = (1.55 + random() * 0.89) * (i % 2 ? 1 : -1),
      z = random() * 1.4 - 0.25;
    placeCoin(x, 0.014, z, 0.103, 0.028);
    shade(scene, x, 0.002, z, 0.37, 0.35);
  }
  const held = group(camera);
  const palms = [hand(held, -1), hand(held, 1)];
  const roll = group(held);
  const stack = new T.InstancedMesh(geo, mat, 100);
  roll.add(stack);
  const rolls = new Map();
  const tapeGeo = new T.CylinderGeometry(0.104, 0.104, 1, 32, 1, true);
  // Put the UV seam on the back of the bundle.
  tapeGeo.rotateY(Math.PI);
  const wrap = mesh(roll, tapeGeo, null);
  wrap.rotation.z = -Math.PI / 2;
  const halves = [-1, 1].map((side) => {
    // Retain the correct half of the printed name on each torn sleeve.
    const cut = tapeGeo.clone();
    const uv = cut.attributes.uv;
    const pos = cut.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, uv.getY(i) * 0.5 + (side > 0 ? 0.5 : 0));
      if (pos.getY(i) * side < 0)
        pos.setY(i, pos.getY(i) + 0.043 * Math.cos(i * 2.4));
    }
    return mesh(held, cut, null);
  });
  const plunger = group(scene, 0, 0.021, 0.45);
  shade(plunger, 0, 0.005, 0, 1.72, 1.3);
  cylinder(plunger, "#211824", 0.425, 0.48, 0.125, 0, 0.065, 0, 16);
  cylinder(plunger, "#e09339", 0.409, 0.414, 0.044, 0, 0.145, 0, 16);
  cylinder(plunger, "#260f14", 0.389, 0.399, 0.049, 0, 0.179, 0, 16);
  const button = group(plunger);
  cylinder(button, "#a8101b", 0.33, 0.34, 0.145, 0, 0.242, 0, 28);
  cylinder(button, "#ff2424", 0.29, 0.33, 0.056, 0, 0.342, 0, 28);
  const keyLight = new T.PointLight("#ff250f", 0.55, 1.1);
  keyLight.position.set(0, 0.47, 0);
  button.add(keyLight);
  const legends = [buttonLegend("20%"), buttonLegend("100%")];
  const inscription = mesh(
    button,
    new T.CircleGeometry(0.278, 32),
    legends[0],
    0,
    0.371,
    0,
  );
  inscription.rotation.x = -Math.PI / 2;
  // A single pack always gets one model per penny. Large automatic presses
  // use a bounded pile while the gameplay ledger still settles every penny.
  const pool = new T.InstancedMesh(geo, mat, 160);
  pool.frustumCulled = false;
  scene.add(pool);
  // The raised gold rim is on the obverse. It turns with the actual marked
  // penny, even if that penny also has the special red finish.
  const ring = new T.RingGeometry(0.874, 0.961, 36);
  ring.rotateX(-Math.PI / 2);
  ring.translate(0, 0.52, 0);
  const marks = new T.InstancedMesh(
    ring,
    new T.MeshBasicMaterial({ color: "#ffed78" }),
    pool.instanceMatrix.count,
  );
  marks.frustumCulled = false;
  scene.add(marks);
  const shadow = shade(scene, 0, 0, 0, 0.32, 0.32, 0.55);
  shadow.removeFromParent();
  const shadows = new T.InstancedMesh(
    shadow.geometry,
    shadow.material,
    pool.instanceMatrix.count,
  );
  shadows.frustumCulled = false;
  scene.add(shadows);
  const copper = new T.Color("#ffffff"),
    red = new T.Color("#ff3527");
  let toss = [],
    currentKey = "",
    halfLength = 0;
  const setPack = ({ key, size, color, label }) => {
    if (key === currentKey) return;
    currentKey = key;
    const tape = key === "kozdra";
    if (!rolls.has(key)) rolls.set(key, wrapper(tape, color, label));
    wrap.material = rolls.get(key);
    halfLength = tape ? 0.172 : 0.234;
    const coverage = tape ? 0.2 : 0.427;
    wrap.scale.y = coverage;
    for (const half of halves) {
      half.material = wrap.material;
      half.scale.y = coverage * 0.49;
    }
    stack.count = Math.min(stack.instanceMatrix.count, size);
    const step = (2 * halfLength) / stack.count;
    model.scale.set(0.098, step * 0.95, 0.098);
    model.rotation.set(0, 0, -Math.PI / 2);
    for (let i = 0; i < stack.count; i++) {
      model.position.set(-halfLength + (i + 0.5) * step, 0, 0);
      model.updateMatrix();
      stack.setMatrixAt(i, model.matrix);
    }
    stack.instanceMatrix.needsUpdate = true;
    stack.computeBoundingSphere();
  };

  function scatter(coins, portrait) {
    const visible = Math.min(coins.length, pool.instanceMatrix.count);
    const perLayer = portrait ? 17 : 37;
    const spots = Math.min(perLayer, visible);
    // A golden-angle spiral gives each resting coin a stable place on the
    // felt. Extra layers land a little later, avoiding intersecting faces.
    toss = Array.from({ length: visible }, (_, i) => {
      const spot = i % spots;
      const layer = Math.floor(i / spots);
      const angle = spot * 2.39996 + random() * 0.062;
      const radius = Math.sqrt((spot + 0.33) / spots);
      return {
        x: radius * Math.sin(angle) * (portrait ? 0.52 : 1.04),
        z: radius * Math.cos(angle) * 0.64 + 0.18,
        y: 0.042 + layer * 0.034,
        duration: 0.49 + random() * 0.14,
        spin: random() * tau,
        red: coins[i].red,
        marked: coins[i].marked,
        delay: (i / visible) * 0.18,
      };
    });
  }

  // Ballistic release followed by two damped bounces, friction, and a
  // short wobble about the rim. Final radii keep the pile inside the mat.
  function flight(t, automated) {
    const g = 11,
      startY = automated ? 0.46 : 1.17,
      startZ = automated ? 0.45 : 1.19;
    pool.count = 0;
    marks.count = 0;
    shadows.count = 0;
    for (let i = 0; i < toss.length; i++) {
      const p = toss[i];
      const age = t - p.delay;
      if (age < 0) continue;
      const u = Math.min(1, age / p.duration);
      const post = Math.max(0, age - p.duration);
      const lift =
        (1 - u) * startY + 0.5 * g * p.duration * p.duration * u * (1 - u);
      let bounce = 0;
      let tail = post;
      for (const period of [0.25, 0.115]) {
        if (tail < period) {
          bounce = 0.5 * g * tail * (period - tail);
          break;
        }
        tail -= period;
      }
      const slide = 1 - 0.13 * Math.exp(-post * 10);
      const settle = 1 - smooth(0, 0.42, post);
      const tilt =
        (1 - u) * (tau * 1.4 + p.spin) + settle * Math.cos(post * 33) * 0.68;
      // After the price appears, slide the two halves of the pile under
      // Raymond's paws. Stagger each coin by its original release time.
      const collect = smooth(1.73, 2.16, age);
      if (collect === 1) continue;
      const paw = p.x < 0 ? -1 : 1;
      const x = p.x * u * slide * (1 - collect) + paw * collect;
      const z =
        (startZ + (p.z - startZ) * u * slide) * (1 - collect) - 1.23 * collect;
      model.position.set(
        x,
        p.y + lift + bounce + 0.08 * Math.abs(Math.sin(tilt)),
        z,
      );
      model.rotation.set(tilt, p.spin + u * tau, 0.47 * tilt);
      model.scale.set(0.105, 0.034, 0.105);
      model.updateMatrix();
      pool.setMatrixAt(pool.count, model.matrix);
      pool.setColorAt(pool.count++, p.red ? red : copper);
      if (p.marked) marks.setMatrixAt(marks.count++, model.matrix);
      if (p.y < 0.07 && lift < 0.84) {
        model.position.set(x, 0.023, z);
        model.rotation.set(-Math.PI / 2, 0, 0);
        model.scale.setScalar(1 - lift);
        model.updateMatrix();
        shadows.setMatrixAt(shadows.count++, model.matrix);
      }
    }
    pool.instanceMatrix.needsUpdate = true;
    marks.instanceMatrix.needsUpdate = true;
    shadows.instanceMatrix.needsUpdate = true;
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
  }

  return {
    scatter,
    update({ time, age, pack, powered, portrait, canCrack, showHands }) {
      setPack(pack);
      const cracking = age >= 0;
      const split = smooth(0.17, 0.51, age);
      const rise = smooth(0, 0.17, age);
      const exit = smooth(0.43, 0.83, age);
      const reenter = 1 - smooth(-0.28, 0, age);
      const recoil = rise - split;
      const sway = Math.sin(time * 1.65) * 0.006;
      // Drop the plunger below the table while the pile lands.
      const sink = smooth(0.19, 0.52, age) - smooth(2.34, 2.56, age);
      plunger.visible = !!powered && sink < 1;
      plunger.position.y = 0.021 - sink * 0.54;
      plunger.scale.setScalar(powered === 100 ? 1.15 : 1);
      inscription.material = legends[powered === 100 ? 1 : 0];
      button.position.y = -0.1 * (rise - smooth(0.22, 0.46, age));
      held.visible = showHands && (!cracking || age < 0.86);
      held.position.set(
        0,
        -0.204 + sway + recoil * 0.093 - exit * 0.45 - reenter * 0.38,
        -1.04,
      );
      held.scale.setScalar(portrait ? 0.81 : 1);
      held.rotation.set(
        0.09,
        -0.38 + Math.sin(time * 0.84) * 0.045,
        0.045 + recoil * 0.16,
      );
      roll.visible = canCrack && !powered && (!cracking || age < 0.2);
      for (const [i, palm] of palms.entries()) {
        const side = i ? 1 : -1;
        if (powered) {
          palm.visible = !!i;
          palm.position.set(
            0.27 - recoil * 0.19,
            -0.13 + recoil * 0.068,
            -0.04 - recoil * 0.52,
          );
          palm.rotation.z = 0.25 + recoil;
        } else if (!canCrack && !cracking) {
          palm.visible = true;
          palm.position.set(side * 0.405, -0.245, -0.08);
          palm.rotation.z = side * 0.72;
        } else {
          palm.visible = true;
          palm.position.set(
            side * (halfLength + 0.045 + split * 0.29),
            -0.022 - split * 0.045,
            0,
          );
          palm.rotation.z = side * split * 0.54;
        }
        const half = halves[i];
        half.visible = !powered && cracking && age >= 0.2;
        half.position.set(
          side * (half.scale.y * 0.5 + split * 0.29),
          -split * 0.044,
          0,
        );
        half.rotation.z = -Math.PI / 2 + side * split * 0.5;
      }
      marks.visible = shadows.visible = pool.visible = cracking && age >= 0.2;
      if (pool.visible) flight(age - 0.2, powered);
    },
  };
}
