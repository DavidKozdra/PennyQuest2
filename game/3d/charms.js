// Miniatures face +Z. The same models hang from the desk rack and turn
// under the close-up camera. Each has one brass eyelet at its balance point.
import * as T from "three";
import { box, cylinder, group, mesh, oval, tau } from "./art";

const brass = new T.MeshPhongMaterial({
  color: "#eaa249",
  specular: "#ffee99",
  shininess: 22,
  flatShading: true,
});
const silver = new T.MeshPhongMaterial({
  color: "#b9d7e6",
  specular: "#f3f9ff",
  shininess: 20,
  flatShading: true,
});
const dark = "#321c2b",
  red = "#db253a",
  honey = "#ffe378",
  teal = "#158b8c",
  white = "#fff0cb";

function relief(root, points, color, depth = 0.19, z = 0, bevel = 0.021) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(
    root,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
    }),
    color,
    0,
    0,
    z - depth / 2,
  );
}
function enamel(root, points, color) {
  relief(root, points, brass);
  relief(root, points, color, 0.055, 0.121, 0.01).scale.set(0.88, 0.88, 1);
}
function medallion(root, color, radius, z, h = 0.047) {
  const coin = cylinder(root, color, radius, radius, h, 0, 0, z, 32);
  coin.rotation.x = Math.PI / 2;
  return coin;
}
function paw(root, material, z) {
  oval(root, material, 0.273, 0.209, 0.031, 0, -0.131, z);
  oval(root, material, 0.171, 0.119, 0.032, 0, -0.005, z);
  for (let i = -2; i <= 2; i++) {
    oval(
      root,
      material,
      0.072,
      0.119,
      0.028,
      i * 0.16,
      0.213 - 0.033 * i * i,
      z,
    ).rotation.z = -i * 0.24;
  }
}
function spoke(root, color, x, y, w, h, z, angle = 0) {
  const strip = box(root, color, w, h, 0.066, x, y, z);
  strip.rotation.z = angle;
  return strip;
}
function star() {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.404 : 0.786;
    return [Math.sin(a) * r, Math.cos(a) * r];
  });
}
function mpLetters(root) {
  for (const x of [-0.28, -0.055, 0.068])
    spoke(root, dark, x, 0, 0.052, 0.291, 0.18);
  for (const side of [-1, 1])
    spoke(
      root,
      dark,
      -0.168 + side * 0.056,
      0.039,
      0.052,
      0.212,
      0.18,
      side * -0.56,
    );
  for (const y of [0.119, -0.024])
    spoke(root, dark, 0.162, y, 0.19, 0.054, 0.18);
  spoke(root, dark, 0.25, 0.049, 0.051, 0.18, 0.18);
}
function stamp(root) {
  cylinder(root, brass, 0.156, 0.302, 0.284, 0, 0.057, 0, 12);
  oval(root, "#91362b", 0.292, 0.267, 0.25, 0, 0.322, 0);
  box(root, "#7c372c", 1.22, 0.192, 0.75, 0, -0.181, 0);
  box(root, brass, 1.222, 0.039, 0.752, 0, -0.177, 0);
  box(root, dark, 1.16, 0.075, 0.69, 0, -0.31, 0);
  box(root, red, 1.022, 0.06, 0.581, 0, -0.376, 0);
  const mark = group(root, 0, -0.405, 0);
  mark.rotation.x = Math.PI / 2;
  mark.scale.setScalar(0.69);
  paw(mark, dark, 0.018);
}
function clock(root) {
  medallion(root, brass, 0.63, 0, 0.23);
  medallion(root, teal, 0.566, 0.117);
  medallion(root, white, 0.506, 0.141);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    spoke(
      root,
      dark,
      0.427 * Math.sin(a),
      0.427 * Math.cos(a),
      0.035,
      i % 3 ? 0.055 : 0.105,
      0.147,
      -a,
    );
  }
  spoke(root, dark, 0, 0.172, 0.052, 0.363, 0.196);
  spoke(root, dark, 0.119, -0.051, 0.292, 0.049, 0.202, -0.42);
  medallion(root, red, 0.062, 0.241);
  box(root, brass, 0.178, 0.123, 0.13, 0, 0.662, 0);
  paw(root, "#8c4721", -0.12);
}
function snowflake(root) {
  for (let i = 0; i < 6; i++) {
    const branch = group(root);
    branch.rotation.z = (i * tau) / 6;
    spoke(branch, silver, 0, 0.38, 0.105, 0.724, 0);
    spoke(branch, "#65d1ff", 0, 0.398, 0.058, 0.641, 0.041);
    for (const s of [-1, 1])
      spoke(branch, silver, s * 0.081, 0.497, 0.088, 0.309, 0, -s * 0.64);
    oval(branch, "#a5fcff", 0.078, 0.09, 0.078, 0, 0.726, 0);
  }
  oval(root, teal, 0.184, 0.18, 0.125, 0, 0, 0);
  oval(root, "#afeaff", 0.128, 0.122, 0.093, 0, 0, 0.066);
}
function crown(root) {
  enamel(
    root,
    [
      [-0.565, -0.39],
      [-0.742, 0.402],
      [-0.31, 0.056],
      [0, 0.566],
      [0.31, 0.056],
      [0.742, 0.402],
      [0.565, -0.39],
    ],
    honey,
  );
  box(root, brass, 1.204, 0.16, 0.286, 0, -0.34, 0);
  for (const s of [-1, 0, 1]) {
    oval(root, brass, 0.093, 0.093, 0.095, s * 0.75, s === 0 ? 0.566 : 0.42, 0);
    oval(
      root,
      s === 0 ? "#f42679" : teal,
      0.089,
      0.109,
      0.062,
      s * 0.402,
      -0.116,
      0.167,
    );
  }
}
function horseshoe(root) {
  const curve = new T.TorusGeometry(0.46, 0.181, 8, 18, Math.PI);
  mesh(root, curve, red, 0, -0.096, 0).rotation.z = Math.PI;
  for (const side of [-1, 1]) {
    cylinder(root, red, 0.181, 0.181, 0.44, side * 0.46, 0.122, 0, 8);
    cylinder(root, silver, 0.189, 0.189, 0.283, side * 0.46, 0.49, 0, 8);
    cylinder(root, brass, 0.192, 0.193, 0.051, side * 0.46, 0.359, 0, 8);
  }
  // A fine gold chain joins the two poles.
  for (const side of [-1, 1])
    spoke(root, brass, side * 0.22, 0.679, 0.033, 0.48, 0, side * 1.26);
}

function model(root, key) {
  switch (key) {
    case "energyCharm":
      enamel(
        root,
        [
          [-0.435, -0.042],
          [0.019, 0.715],
          [0.389, 0.715],
          [0.104, 0.158],
          [0.461, 0.158],
          [-0.199, -0.74],
          [-0.056, -0.042],
        ],
        "#ffe244",
      );
      return 0.742;
    case "smudgeCharm":
      medallion(root, brass, 0.667, 0, 0.179);
      medallion(root, "#b75a33", 0.589, 0.091);
      paw(root, "#433442", 0.119);
      paw(root, "#944129", -0.095);
      return 0.645;
    case "errorCharm": {
      const hammer = group(root);
      hammer.rotation.z = -0.39;
      cylinder(hammer, "#83422c", 0.096, 0.115, 1.219, 0, -0.11, 0);
      cylinder(hammer, brass, 0.119, 0.124, 0.086, 0, -0.659, 0);
      box(hammer, silver, 0.899, 0.375, 0.339, 0, 0.399, 0);
      for (const side of [-1, 1])
        box(hammer, dark, 0.162, 0.424, 0.394, side * 0.486, 0.399, 0);
      box(hammer, brass, 0.165, 0.39, 0.35, 0, 0.396, 0);
      return 0.638;
    }
    case "bananaCharm": {
      enamel(
        root,
        [
          [-0.634, 0.42],
          [-0.502, 0.291],
          [-0.434, 0.053],
          [-0.307, -0.115],
          [-0.151, -0.217],
          [0.073, -0.218],
          [0.265, -0.106],
          [0.426, 0.122],
          [0.477, 0.388],
          [0.609, 0.447],
          [0.678, 0.227],
          [0.626, -0.095],
          [0.447, -0.387],
          [0.163, -0.534],
          [-0.114, -0.539],
          [-0.407, -0.447],
          [-0.598, -0.189],
          [-0.698, 0.161],
        ],
        "#ffe42b",
      );
      for (const s of [-1, 1]) {
        spoke(root, dark, s * 0.568, 0.415, 0.145, 0.141, 0, -s * 0.526);
        spoke(root, brass, s * 0.277, 0.503, 0.037, 0.631, 0, s * 1.213);
      }
      return 0.63;
    }
    case "snowCharm":
      snowflake(root);
      return 0.767;
    case "foleyCharm": {
      const horn = group(root);
      horn.rotation.z = 0.22;
      box(horn, dark, 0.189, 0.611, 0.18, -0.273, -0.258, 0).rotation.z = 0.22;
      cylinder(horn, red, 0.174, 0.212, 0.516, -0.39, 0.104, 0).rotation.z =
        Math.PI / 2;
      cylinder(
        horn,
        white,
        0.496,
        0.185,
        0.746,
        0.157,
        0.104,
        0,
        20,
      ).rotation.z = -Math.PI / 2;
      cylinder(horn, red, 0.529, 0.529, 0.089, 0.546, 0.104, 0, 20).rotation.z =
        Math.PI / 2;
      cylinder(
        horn,
        dark,
        0.434,
        0.434,
        0.017,
        0.597,
        0.104,
        0,
        20,
      ).rotation.z = Math.PI / 2;
      oval(horn, brass, 0.143, 0.148, 0.147, 0.597, 0.104, 0);
      return 0.415;
    }
    case "packPrincessCharm":
      crown(root);
      return 0.66;
    case "autoCharm":
      clock(root);
      return 0.746;
    case "blazeCharm":
      enamel(
        root,
        [
          [-0.155, -0.694],
          [-0.478, -0.46],
          [-0.539, -0.141],
          [-0.418, 0.215],
          [-0.285, -0.033],
          [-0.165, 0.274],
          [-0.229, 0.743],
          [0.123, 0.448],
          [0.313, 0.066],
          [0.492, 0.371],
          [0.57, -0.114],
          [0.453, -0.45],
          [0.196, -0.69],
        ],
        red,
      );
      relief(
        root,
        [
          [-0.209, -0.339],
          [0.081, 0.112],
          [0.237, -0.362],
          [0.075, -0.579],
          [-0.113, -0.532],
        ],
        honey,
        0.044,
        0.167,
      );
      return 0.608;
    case "redChippedCharm": {
      const chipped = [
        [0.471, 0.447],
        [0.229, 0.234],
        [0.367, 0.068],
        [0.144, -0.057],
        [0.59, -0.235],
      ];
      for (let i = 0; i <= 24; i++) {
        const angle = -0.42 - (i * 5.855) / 24;
        if (angle < -5.51) break;
        chipped.push([0.66 * Math.cos(angle), 0.66 * Math.sin(angle)]);
      }
      enamel(root, chipped, red);
      spoke(root, honey, -0.175, 0, 0.052, 0.709, 0.162);
      mesh(
        root,
        new T.TorusGeometry(0.19, 0.042, 7, 18, Math.PI * 1.55),
        honey,
        -0.164,
        0,
        0.178,
      ).rotation.z = 0.71;
      return 0.665;
    }
    case "masteryCharm":
      enamel(root, star(), honey);
      mpLetters(root);
      return 0.797;
    case "magnetCharm":
      horseshoe(root);
      return 0.785;
    case "blueprintCharm":
      box(root, "#175ba0", 1.155, 1.042, 0.097, 0, 0, 0);
      for (const side of [-1, 1]) {
        cylinder(root, "#2280ca", 0.112, 0.111, 1.107, side * 0.536, 0, 0);
        cylinder(root, silver, 0.119, 0.119, 0.041, side * 0.536, 0.534, 0);
      }
      for (let i = -1; i <= 1; i++) {
        spoke(root, "#448ac9", i * 0.238, 0, 0.017, 0.907, 0.021);
        spoke(root, "#448ac9", 0, i * 0.319, 0.762, 0.016, 0.022);
      }
      mesh(root, new T.TorusGeometry(0.281, 0.018, 6, 22), white, 0, 0, 0.066);
      for (const side of [-1, 1])
        spoke(
          root,
          white,
          0.124 * side,
          0.079,
          0.035,
          0.399,
          0.064,
          -side * 0.674,
        );
      spoke(root, white, 0, -0.209, 0.384, 0.041, 0.068);
      return 0.557;
    case "rubberStampCharm":
      stamp(root);
      return 0.577;
    case "panicButtonCharm":
      cylinder(root, dark, 0.645, 0.682, 0.21, 0, -0.201, 0, 16);
      cylinder(root, brass, 0.58, 0.605, 0.114, 0, -0.043, 0, 16);
      cylinder(root, "#9a1421", 0.492, 0.513, 0.187, 0, 0.09, 0, 24);
      oval(root, "#ef182f", 0.498, 0.137, 0.493, 0, 0.171, 0);
      box(root, honey, 0.086, 0.181, 0.035, 0, -0.142, 0.66);
      oval(root, honey, 0.044, 0.036, 0.021, 0, -0.261, 0.675);
      return 0.341;
    case "internCharm":
      cylinder(root, white, 0.481, 0.369, 1, 0, -0.021, 0, 24);
      cylinder(root, "#5e241b", 0.435, 0.43, 0.013, 0, 0.482, 0, 24);
      cylinder(root, teal, 0.481, 0.422, 0.486, 0, 0.018, 0, 24);
      mesh(root, new T.TorusGeometry(0.292, 0.078, 7, 18), white, 0.46, 0, 0);
      const pin = group(root, 0, 0, 0.448);
      pin.scale.setScalar(0.494);
      paw(pin, honey, 0.028);
      box(root, brass, 0.965, 0.043, 0.064, 0, 0.481, 0);
      return 0.514;
  }
}

const library = new Map();
export function charmModel(key) {
  if (!library.has(key)) {
    const charm = new T.Group();
    const art = group(charm);
    const top = model(art, key);
    if (top === undefined) throw new Error("Unknown charm " + key);
    const loop = mesh(
      art,
      new T.TorusGeometry(0.102, 0.032, 7, 18),
      brass,
      0,
      top + 0.076,
      0,
    );
    cylinder(art, brass, 0.065, 0.062, 0.092, 0, top - 0.023, 0);
    // Centre every pendant for free rotation while retaining its real
    // suspension point. The rack can then hang asymmetric shapes properly.
    const bounds = new T.Box3().setFromObject(art);
    art.position.copy(bounds.getCenter(new T.Vector3())).negate();
    const size = bounds.getSize(new T.Vector3());
    const k = 1.855 / Math.max(size.x, size.y);
    charm.scale.setScalar(k);
    charm.userData.hook = loop.position
      .clone()
      .add(art.position)
      .multiplyScalar(k)
      .toArray();
    library.set(key, charm);
  }
  return library.get(key).clone();
}
