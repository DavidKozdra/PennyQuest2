// Reusable low-poly shapes, procedural materials and canvas texture helpers.
import * as T from "three";

export const tau = Math.PI * 2;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (a, b, t) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export function texture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Three's raycaster includes children of hidden groups. A stored prize or
// a discarded wrapper should never intercept a tap on a live object.
export function visibleSurface({ object }) {
  if (object.isSprite || object.material.transparent) return false;
  for (let node = object; node; node = node.parent)
    if (!node.visible) return false;
  return true;
}

const colors = new Map();
export function paint(color) {
  if (!colors.has(color))
    colors.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
  return colors.get(color);
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(
    geometry,
    typeof material === "string" ? paint(material) : material,
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

const cube = new T.BoxGeometry();
const sphere = new T.DodecahedronGeometry(1, 1);
export function box(parent, material, w, h, d, x, y, z) {
  const m = mesh(parent, cube, material, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function oval(parent, material, w, h, d, x, y, z) {
  const m = mesh(parent, sphere, material, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const cylinders = new Map();
export function cylinder(parent, material, top, bottom, h, x, y, z, n = 12) {
  // Use a unit cylinder for each taper so pins, barrel hoops and fittings
  // can share vertex buffers and be instanced with different dimensions.
  const ratio = top / bottom;
  const key = n + "/" + ratio;
  if (!cylinders.has(key))
    cylinders.set(key, new T.CylinderGeometry(ratio, 1, 1, n));
  const piece = mesh(parent, cylinders.get(key), material, x, y, z);
  piece.scale.set(bottom, h, bottom);
  return piece;
}

let shadeMap;
export function shade(parent, x, y, z, w, d, opacity = 0.62) {
  shadeMap ??= texture(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    gradient.addColorStop(0, "#210812");
    gradient.addColorStop(0.5, "#1b0b13c0");
    gradient.addColorStop(1, "#17071200");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
  });
  const m = mesh(
    parent,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: shadeMap,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
    x,
    y,
    z,
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

export function glow(parent, x, y, z, radius, color) {
  const map = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.35, "#ffffff66");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(radius);
  parent.add(sprite);
  return sprite;
}

// Fixed woodwork, fittings and ornaments can share one call per primitive.
// Keep groups with moving joints separate from the fixed pieces.
export function batchSolids(parent) {
  const groups = new Map();
  parent.updateWorldMatrix(true, true);
  const inverse = parent.matrixWorld.clone().invert();
  parent.traverse((object) => {
    if (
      !object.isMesh ||
      object.isInstancedMesh ||
      object.material.map ||
      !object.material.isMeshLambertMaterial ||
      object.material.transparent
    )
      return;
    const key = object.geometry;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(object);
  });
  for (const [geometry, parts] of groups) {
    if (parts.length < 2) continue;
    const combined = new T.InstancedMesh(
      geometry,
      paint("#ffffff"),
      parts.length,
    );
    const local = new T.Matrix4();
    for (const [i, part] of parts.entries()) {
      combined.setMatrixAt(
        i,
        local.multiplyMatrices(inverse, part.matrixWorld),
      );
      combined.setColorAt(i, part.material.color);
      part.removeFromParent();
    }
    parent.add(combined);
  }
}

// Stretch a unit oval between two moving joints in the same local space.
const up = new T.Vector3(0, 1, 0);
const axis = new T.Vector3();
export function link(part, a, b, overlap = 0) {
  axis.subVectors(b, a);
  part.position.lerpVectors(a, b, 0.5);
  part.scale.y = axis.length() / 2 + overlap;
  part.quaternion.setFromUnitVectors(up, axis.normalize());
}
