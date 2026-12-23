import * as T from "three";
import { drawDie } from "./dies";

const plain = {
  id: "counter",
  year: "1982",
  mint: "D",
  grade: 1,
  marks: [],
  copper: true,
  red: false,
};

// Cache the radial lustre, planchet grain and mottling for each stamp size.
// Individual wear, dates and die flaws are added separately by drawDie.
const blanks = new Map();
function blank(size) {
  if (blanks.has(size)) return blanks.get(size);
  const material = new Float32Array(size * size * 2);
  let noise = 27;
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / size - 0.5;
    const y = (Math.floor(i / size) + 0.5) / size - 0.5;
    const radius = Math.hypot(x, y);
    const angle = Math.atan2(y, x);
    noise = (Math.imul(noise, 1664525) + 1013904223) | 0;
    const grain = noise / 2147483648;
    const rays =
      Math.sin(angle * 2 + radius * 1.4) +
      0.48 * Math.cos(angle * 4 + 1) +
      0.14 * Math.sin(angle * 183);
    // The narrow strip along the top wraps the edge. Keep its ends at the
    // same brightness so there's no visible seam when the penny flips.
    material[2 * i] =
      y < -0.482
        ? 152 + grain * 7
        : 162 + rays * Math.min(1, radius * 4) * 30 - 36 * (x + y) + grain * 11;
    material[2 * i + 1] =
      0.6 +
      0.21 * Math.sin(27 * x - 15 * y + Math.sin(31 * y)) +
      0.09 * Math.sin(47 * x + 36 * y + Math.sin(x * 16) * 3) +
      0.08 * Math.sin(121 * x - 197 * y) +
      0.24 * grain;
  }
  blanks.set(size, material);
  return material;
}

// Round the shoulders of lettering on the close-up die. A short, separable
// filter smooths the height only, preserving the grain and stains underneath.
function bevel(image) {
  const width = image.width;
  const data = image.data;
  const row = new Uint8ClampedArray(width * width);
  for (let i = 4; i < data.length - 4; i += 4)
    row[i / 4] = (data[i - 4] + 2 * data[i] + data[i + 4]) / 4;
  for (let i = width; i < row.length - width; i++)
    data[4 * i] = (row[i - width] + 2 * row[i] + row[i + width]) / 4;
}

// Bake a soft raking light and contact shadows into the copper. WebGL also
// uses the original height field to move the highlights as the coin turns.
// The baked part keeps those recesses legible in thumbnails and software 3D.
function finish(ctx, coin, size, x, y, relief) {
  const raw = ctx.getImageData(x, y, size, size);
  if (size >= 512) bevel(raw);
  if (relief) relief.putImageData(raw, x, y);
  const metal = blank(size);
  const pixels = raw.data;
  const out = ctx.createImageData(size, size);
  const rgb = out.data;
  const step = 4 * Math.max(1, Math.round(size / 250));
  const rise = step * size;
  const wear = coin.grade * 0.25;
  const last = pixels.length - 4;
  const steel = coin.variety === "Steel" && !coin.red;
  const plating = coin.copper ? 0 : 6;
  const redG = coin.red ? 0.35 : 1,
    redB = coin.red ? 0.62 : 1;
  for (let i = 0; i <= last; i += 4) {
    const level = pixels[i];
    const left = pixels[Math.max(0, i - step)];
    const right = pixels[Math.min(last, i + step)];
    const top = pixels[Math.max(0, i - rise)];
    const bottom = pixels[Math.min(last, i + rise)];
    const slope = (right - left) * 0.53 + (bottom - top) * 0.72;
    const occlusion = Math.max(0, (top + left + bottom + right) * 0.25 - level);
    const residue = pixels[i + 1] / 255;
    const tarnish = metal[(i >> 1) + 1] * wear;
    const ox = Math.min(
      1,
      pixels[i + 2] / 255 + tarnish * (0.26 + 0.29 * tarnish),
    );
    const copper = metal[i >> 1] + (level - 89) * 0.32 - occlusion * 0.77;
    const brightness = copper * (1 - ox * 0.71) + slope * (1.08 - wear * 0.18);
    const sheen = Math.max(0, brightness - 207);
    const r = steel ? brightness * 0.93 : brightness * 1.1 + 8;
    const g = steel
      ? brightness
      : brightness * 0.72 - 22 + sheen * 0.69 + plating;
    const b = steel
      ? brightness * 1.1 + 7
      : brightness * 0.44 - 28 + sheen * 1.07 + plating;
    rgb[i] = r * (1 - residue * 0.78) + residue * sheen * 0.93;
    rgb[i + 1] = g * redG + residue * 42;
    rgb[i + 2] = b * redB + residue * 36;
    rgb[i + 3] = 255;
  }
  ctx.putImageData(out, x, y);
  return { color: out, relief: raw };
}

function stamp(ctx, coin, size, back = false, x = 0, y = 0, relief = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.clip();
  drawDie(ctx, coin, size, back);
  ctx.restore();
  return finish(ctx, coin, size, x, y, relief);
}

export function pennyFace(coin, size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  stamp(canvas.getContext("2d", { willReadFrequently: true }), coin, size);
  return canvas;
}

// Turn a bevelled profile about the Y axis. Each end has its own planar UVs.
// The bottom UVs are mirrored so the reverse reads correctly after a flip.
function coinShape(segments, rings) {
  const face = Array.from({ length: rings + 1 }, (_, i) => (0.957 * i) / rings);
  const profile = [
    ...face.map((r) => [r, -0.48]),
    [0.957, -0.48],
    [1, -0.34],
    [1, 0.34],
    [0.957, 0.48],
    ...face.reverse().map((r) => [r, 0.48]),
  ];
  const edge = face.length;
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  );
  const { uv, position, normal } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const k = i % profile.length;
    const x = position.getX(i),
      z = position.getZ(i);
    const side = k < edge + 2 ? -1 : 1;
    if (k >= edge && k <= edge + 3) {
      uv.setXY(
        i,
        0.04 + (0.92 * Math.floor(i / profile.length)) / segments,
        0.992,
      );
      normal.setXYZ(i, x, k === edge ? -0.8 : k === edge + 3 ? 0.8 : 0, z);
    } else {
      uv.setXY(i, (side < 0 ? 1.5 : 0.5) + side * x * 0.5, 0.5 - z * 0.5);
      normal.setXYZ(i, 0, side, 0);
    }
  }
  // Coin sides share positions but need distinct UVs at the face seams.
  const indices = [];
  for (let i = 0; i < segments; i++) {
    for (let row = 0; row < profile.length - 1; row++) {
      if (row === edge - 1 || row === edge + 3) continue;
      const a = i * profile.length + row,
        b = a + profile.length;
      if (row !== 0) indices.push(a, b, a + 1);
      if (row !== profile.length - 2) indices.push(b, b + 1, a + 1);
    }
  }
  geo.setIndex(indices);
  return geo;
}

function atlas(width, height, columns, rows, albedo) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const surface = new T.CanvasTexture(canvas);
  if (albedo) surface.colorSpace = T.SRGBColorSpace;
  surface.repeat.set(1 / columns, 1 / rows);
  surface.anisotropy = 4;
  return surface;
}

// Allocate two neighbouring tiles per penny. The shader and the software
// renderer apply the same per-instance offset. Coins can change slots during
// the toss, so assign the original penny's tile when writing each matrix.
export function createMint(capacity, segments = 32, rings = 1) {
  const geometry = coinShape(segments, rings);
  const slots = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 2),
    2,
  );
  geometry.setAttribute("coinTile", slots);
  const material = new T.MeshPhongMaterial({
    shininess: 25,
    specular: 0x774c30,
    bumpScale: 1.15,
    displacementScale: 0.15,
    displacementBias: -0.15 * (89 / 255),
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 coinTile;\n" +
      shader.vertexShader
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
       #ifdef USE_MAP
         vMapUv = (mapTransform * vec3(uv + coinTile, 1.0)).xy;
       #endif
       #ifdef USE_BUMPMAP
         vBumpMapUv = (bumpMapTransform * vec3(uv + coinTile, 1.0)).xy;
       #endif
       #ifdef USE_DISPLACEMENTMAP
         vDisplacementMapUv = (displacementMapTransform * vec3(uv + coinTile, 1.0)).xy;
       #endif`,
        )
        // Lift the engraved relief on close-ups and taper it into the bevel.
        // Keep the wall and the face joined even for an off-center strike.
        .replace(
          "#include <displacementmap_vertex>",
          `
       #include <displacementmap_vertex>
       #ifdef USE_DISPLACEMENTMAP
         transformed.y = mix(transformed.y,position.y,smoothstep(0.91,0.957,length(position.xz)));
       #endif`,
        );
  };
  let columns, rows;
  function locate(slot, index) {
    slots.setXY(
      slot,
      (index % columns) * 2,
      rows - 1 - Math.floor(index / columns),
    );
  }
  function issue(coins = [plain], detail = 0) {
    const n = coins.length;
    if (!n) return;
    const size = detail || (n <= 6 ? 144 : n <= 20 ? 104 : n <= 60 ? 80 : 56);
    columns = Math.ceil(Math.sqrt(n / 2));
    rows = Math.ceil(n / columns);
    const width = columns * 2 * size,
      height = rows * size;
    const old = material.map?.image;
    if (old?.width !== width || old.height !== height) {
      material.map?.dispose();
      material.bumpMap?.dispose();
      material.map = atlas(width, height, columns * 2, rows, true);
      material.bumpMap = atlas(width, height, columns * 2, rows, false);
      if (rings > 1) material.displacementMap = material.bumpMap;
      if (!old) material.needsUpdate = true;
    }
    const ctx = material.map.image.getContext("2d", {
      willReadFrequently: true,
    });
    const relief = material.bumpMap.image.getContext("2d", {
      willReadFrequently: true,
    });
    const reverses = new Map();
    for (let i = 0; i < n; i++) {
      const x = (i % columns) * 2 * size,
        y = Math.floor(i / columns) * size;
      const coin = coins[i];
      stamp(ctx, coin, size, false, x, y, relief);
      // The dated side varies by id. Reverse dies are identical within a
      // grade and finish, except for a strike that missed part of the blank.
      const key = [
        coin.grade,
        coin.copper,
        coin.red,
        coin.variety,
        coin.marks.includes("Off-Center 25%"),
      ].join("-");
      const reverse = reverses.get(key);
      if (reverse) {
        ctx.putImageData(reverse.color, x + size, y);
        relief.putImageData(reverse.relief, x + size, y);
      } else {
        reverses.set(key, stamp(ctx, coin, size, true, x + size, y, relief));
      }
      locate(i, i);
    }
    slots.needsUpdate = true;
    material.map.needsUpdate = true;
    material.bumpMap.needsUpdate = true;
  }
  return { geometry, material, issue, locate };
}
