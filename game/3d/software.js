// A depth-buffered renderer for devices with WebGL 2 disabled. It takes the
// same Three.js camera, geometry, instance transforms and textures as the GPU
// path. Keep the working resolution bounded on phones and slow desktops.
import { Frustum, Sphere, Matrix3, Matrix4, Vector3, DoubleSide } from "three";

const corner = new Vector3(),
  edge = new Vector3(),
  cross = new Vector3();
const meshes = new WeakMap(),
  paints = new WeakMap(),
  textures = new WeakMap();

function meshData(geometry) {
  if (meshes.has(geometry)) return meshes.get(geometry);
  const position = geometry.attributes.position;
  const index = geometry.index?.array;
  const size = index?.length ?? position.count;
  const uv = geometry.attributes.uv;
  const normals = new Float32Array(size);
  // Low-poly facets are intentionally flat. Cache one normal per triangle.
  for (let k = 0; k < size; k += 3) {
    corner.fromBufferAttribute(position, index ? index[k] : k);
    edge
      .fromBufferAttribute(position, index ? index[k + 1] : k + 1)
      .sub(corner);
    cross
      .fromBufferAttribute(position, index ? index[k + 2] : k + 2)
      .sub(corner);
    edge.cross(cross).normalize().toArray(normals, k);
  }
  const data = {
    vertices: position.array,
    index,
    size,
    uv: uv?.array,
    normals,
    projected: new Float32Array(position.count * 5),
  };
  meshes.set(geometry, data);
  return data;
}

// Cache successively smaller copies once per canvas. Sampling the original
// engraved face on a 20px coin makes its lettering sparkle as the hand moves.
function textureLevels(map) {
  if (!map) return null;
  if (textures.has(map)) return textures.get(map);
  const levels = [];
  let image = map;
  for (;;) {
    const { width, height } = image;
    levels.push(image.getContext("2d").getImageData(0, 0, width, height));
    if (Math.min(width, height) <= 8) break;
    const next = document.createElement("canvas");
    next.width = width >> 1;
    next.height = height >> 1;
    next.getContext("2d").drawImage(image, 0, 0, next.width, next.height);
    image = next;
  }
  textures.set(map, levels);
  return levels;
}

function paintData(material) {
  const previous = paints.get(material);
  if (
    previous &&
    previous.map === material.map &&
    previous.version === material.map?.version &&
    previous.tint.equals(material.color)
  )
    return previous;
  if (previous && material.map && previous.version !== material.map.version)
    textures.delete(material.map.image);
  const color = material.color.getHex();
  const map = material.map?.image;
  const paint = {
    map: material.map,
    version: material.map?.version,
    // The eyes, uniforms and pack wrappers change without swapping maps.
    tint: material.color.clone(),
    r: color >> 16,
    g: (color >> 8) & 255,
    b: color & 255,
    lit: !material.isMeshBasicMaterial,
    levels: textureLevels(map),
  };
  paints.set(material, paint);
  return paint;
}

export function createSoftwareRenderer(canvas) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;
  canvas.dataset.renderer = "software";
  let w = 0,
    h = 0,
    frame,
    color,
    depth,
    ratio = 1;
  const vp = new Matrix4(),
    model = new Matrix4(),
    mvp = new Matrix4();
  const normal = new Matrix3();
  const frustum = new Frustum(),
    bounds = new Sphere();
  const cachedCamera = new Matrix4();
  let scenery,
    cacheKey,
    valid = false,
    staticColor,
    staticDepth;
  const light = new Vector3();
  const flame = new Vector3(-1.78, 0.48, -0.35);
  let lampLight;
  const transparent = [],
    glow = [];
  const clipped = new Float32Array(20);
  let paint, red, green, blue, opacity, cull, writeDepth;

  function triangle(v, a, b, c) {
    const za = 1 / v[a + 2],
      zb = 1 / v[b + 2],
      zc = 1 / v[c + 2];
    const ax = v[a] * za + w / 2,
      ay = v[a + 1] * za + h / 2;
    const bx = v[b] * zb + w / 2,
      by = v[b + 1] * zb + h / 2;
    const cx = v[c] * zc + w / 2,
      cy = v[c + 1] * zc + h / 2;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area * cull > 0 || Math.abs(area) < 0.001) return;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
    const right = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
    const bottom = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    if (left > right || top > bottom) return;
    // Increment the barycentric weights across each scanline. Inverse depth
    // doubles as the perspective correction factor for the coin textures.
    const ux = (cy - ay) / area,
      uy = (ax - cx) / area;
    const vx = (ay - by) / area,
      vy = (bx - ax) / area;
    const ua = v[a + 3] * za,
      ub = v[b + 3] * zb - ua,
      uc = v[c + 3] * zc - ua;
    const va = v[a + 4] * za,
      vb = v[b + 4] * zb - va,
      vc = v[c + 4] * zc - va;
    let tex, tw, th;
    if (paint.levels) {
      const levels = paint.levels;
      let level = 0;
      if (levels.length > 1) {
        const uvArea =
          (v[b + 3] - v[a + 3]) * (v[c + 4] - v[a + 4]) -
          (v[c + 3] - v[a + 3]) * (v[b + 4] - v[a + 4]);
        const density =
          Math.abs(uvArea / area) * levels[0].width * levels[0].height;
        // Each step down the pyramid quarters the number of texels.
        if (density > 2)
          level = Math.min(
            levels.length - 1,
            Math.round(Math.log2(density) / 2),
          );
      }
      tex = levels[level].data;
      tw = levels[level].width;
      th = levels[level].height;
    }
    for (let y = top; y <= bottom; y++) {
      let u = (left + 0.5 - ax) * ux + (y + 0.5 - ay) * uy;
      let v = (left + 0.5 - ax) * vx + (y + 0.5 - ay) * vy;
      let offset = y * w + left;
      for (let x = left; x <= right; x++, offset++, u += ux, v += vx) {
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const z = za + (zb - za) * u + (zc - za) * v;
        if (z < depth[offset]) continue;
        const pos = offset * 4;
        let r = red,
          g = green,
          b = blue,
          alpha = opacity;
        if (tex) {
          const s = Math.max(
            0,
            Math.min(tw - 1, (((ua + ub * u + uc * v) * tw) / z) | 0),
          );
          const t = Math.max(
            0,
            Math.min(th - 1, (((va + vb * u + vc * v) * th) / z) | 0),
          );
          const k = (t * tw + s) * 4;
          r *= tex[k] / 255;
          g *= tex[k + 1] / 255;
          b *= tex[k + 2] / 255;
          alpha *= tex[k + 3] / 255;
        }
        if (alpha < 1) {
          r = r * alpha + color[pos] * (1 - alpha);
          g = g * alpha + color[pos + 1] * (1 - alpha);
          b = b * alpha + color[pos + 2] * (1 - alpha);
        }
        color[pos] = r;
        color[pos + 1] = g;
        color[pos + 2] = b;
        if (writeDepth) depth[offset] = z;
      }
    }
  }

  // Clip the tabletop and sky at the near plane while turning the camera.
  function nearTriangle(v, a, b, c) {
    const near = 0.035;
    let count = 0,
      prev = c;
    for (const next of [a, b, c]) {
      const inside = v[next + 2] >= near;
      if (inside !== v[prev + 2] >= near) {
        const t = (near - v[prev + 2]) / (v[next + 2] - v[prev + 2]);
        for (let i = 0; i < 5; i++)
          clipped[count++] = v[prev + i] + t * (v[next + i] - v[prev + i]);
      }
      if (inside) for (let i = 0; i < 5; i++) clipped[count++] = v[next + i];
      prev = next;
    }
    if (count >= 15) triangle(clipped, 0, 5, 10);
    if (count === 20) triangle(clipped, 0, 10, 15);
  }

  function draw(object) {
    const { material, matrixWorld } = object;
    if (!material || (!object.count && object.isInstancedMesh)) return;
    const geometry = object.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    paint = paintData(material);
    const {
      vertices,
      uv,
      projected: v,
      normals,
      index,
      size,
    } = meshData(object.geometry);
    opacity = material.opacity;
    writeDepth = material.depthWrite;
    cull =
      material.side === DoubleSide ? 0 : matrixWorld.determinant() < 0 ? -1 : 1;
    const tile = object.geometry.attributes.coinTile;
    const instances = object.isInstancedMesh ? object.count : 1;
    for (let instance = 0; instance < instances; instance++) {
      const u0 = tile?.getX(instance) || 0;
      const v0 = tile?.getY(instance) || 0;
      const sx = tile ? material.map.repeat.x : 1;
      const sy = tile ? material.map.repeat.y : 1;
      let world = matrixWorld;
      if (object.isInstancedMesh) {
        object.getMatrixAt(instance, model);
        world = model.premultiply(matrixWorld);
      }
      bounds.copy(geometry.boundingSphere).applyMatrix4(world);
      if (!frustum.intersectsSphere(bounds)) continue;
      const m = mvp.multiplyMatrices(vp, world).elements;
      // Reject objects entirely outside a single plane of the view frustum.
      let common = 31;
      for (
        let i = 0, j = 0, t = 0;
        i < vertices.length;
        i += 3, j += 5, t += 2
      ) {
        const x = vertices[i],
          y = vertices[i + 1],
          z = vertices[i + 2];
        const dx = m[0] * x + m[4] * y + m[8] * z + m[12];
        const dy = m[1] * x + m[5] * y + m[9] * z + m[13];
        const dz = m[3] * x + m[7] * y + m[11] * z + m[15];
        v[j] = (dx * w) / 2;
        v[j + 1] = (-dy * h) / 2;
        v[j + 2] = dz;
        if (uv && paint.levels) {
          v[j + 3] = (uv[t] + u0) * sx;
          v[j + 4] = 1 - (uv[t + 1] + v0) * sy;
        }
        common &=
          (dx < -dz ? 1 : 0) |
          (dx > dz ? 2 : 0) |
          (dy < -dz ? 4 : 0) |
          (dy > dz ? 8 : 0) |
          (dz < 0.035 ? 16 : 0);
      }
      if (common) continue;
      let r = paint.r,
        g = paint.g,
        b = paint.b;
      if (object.instanceColor) {
        const rgb = object.instanceColor.array;
        r *= Math.sqrt(rgb[instance * 3]);
        g *= Math.sqrt(rgb[instance * 3 + 1]);
        b *= Math.sqrt(rgb[instance * 3 + 2]);
      }
      const n = normal.getNormalMatrix(world).elements;
      const p = world.elements;
      const lamp =
        0.42 /
        (1 +
          (p[12] - flame.x) ** 2 +
          (p[13] - flame.y) ** 2 +
          (p[14] - flame.z) ** 2);
      for (let i = 0; i < size; i += 3) {
        const a = 5 * (index ? index[i] : i),
          bIdx = 5 * (index ? index[i + 1] : i + 1),
          c = 5 * (index ? index[i + 2] : i + 2);
        if (paint.lit) {
          const x = normals[i],
            y = normals[i + 1],
            z = normals[i + 2];
          const nx = n[0] * x + n[3] * y + n[6] * z;
          const ny = n[1] * x + n[4] * y + n[7] * z;
          const nz = n[2] * x + n[5] * y + n[8] * z;
          const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          const key = Math.max(
            0,
            (-0.44 * nx + 0.77 * ny + 0.44 * nz) / length,
          );
          const rim = Math.max(
            0,
            (-0.54 * nx + 0.36 * ny - 0.72 * nz) / length,
          );
          red = r * (0.73 + 0.53 * key + 0.67 * rim + lamp);
          green = g * (0.63 + 0.51 * key + 0.34 * rim + lamp * 0.54);
          blue = b * (0.64 + 0.32 * key + 0.19 * rim + lamp * 0.15);
        } else {
          red = r;
          green = g;
          blue = b;
        }
        if (v[a + 2] < 0.035 || v[bIdx + 2] < 0.035 || v[c + 2] < 0.035)
          nearTriangle(v, a, bIdx, c);
        else triangle(v, a, bIdx, c);
      }
    }
  }

  function addLight(sprite, camera) {
    light
      .setFromMatrixPosition(sprite.matrixWorld)
      .applyMatrix4(camera.matrixWorldInverse);
    if (light.z >= -0.035) return;
    const distance = -light.z;
    const radius =
      (h * camera.projectionMatrix.elements[5] * sprite.scale.x) /
      (4 * distance);
    light.applyMatrix4(camera.projectionMatrix);
    const x = ((1 + light.x) * w) / 2,
      y = ((1 - light.y) * h) / 2;
    if (
      x < 0 ||
      x >= w ||
      y < 0 ||
      y >= h ||
      depth[Math.floor(y) * w + Math.floor(x)] > 1.12 / distance
    )
      return;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "#" + sprite.material.color.getHexString());
    gradient.addColorStop(1, "#f4762100");
    context.fillStyle = gradient;
    context.globalAlpha = sprite.material.opacity * 0.7;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  return {
    // Keep the colour AND depth of the opaque scenery while the player
    // stands still. Workers, hands, coins, shadows and light stay live.
    cacheScenery(root, version) {
      if (scenery !== root || cacheKey !== version) valid = false;
      scenery = root;
      cacheKey = version;
    },
    setPixelRatio(value) {
      ratio = value;
    },
    setSize(width, height) {
      const scale = Math.min(
        ratio,
        Math.sqrt(430000 / (width * height)),
        990 / Math.max(width, height),
      );
      w = canvas.width = Math.max(1, Math.round(width * scale));
      h = canvas.height = Math.max(1, Math.round(height * scale));
      frame = context.createImageData(w, h);
      color = frame.data;
      depth = new Float32Array(w * h);
      valid = false;
      staticDepth = staticColor = null;
    },
    render(scene, camera) {
      scene.updateMatrixWorld();
      if (lampLight === undefined)
        lampLight = scene.getObjectByProperty("isPointLight", true) || null;
      if (lampLight) flame.setFromMatrixPosition(lampLight.matrixWorld);
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp);
      if (valid && cachedCamera.equals(vp)) {
        color.set(staticColor);
        depth.set(staticDepth);
      } else {
        depth.fill(0);
        const bg = scene.background.getHex();
        new Uint32Array(color.buffer).fill(
          0xff000000 | ((bg & 0xff) << 16) | (bg & 0xff00) | (bg >> 16),
        );
        if (scenery) {
          scenery.traverseVisible((object) => {
            if (object.isMesh && !object.material.transparent) {
              object.userData.scenery = true;
              draw(object);
            }
          });
          staticColor ??= new Uint8ClampedArray(color.length);
          staticDepth ??= new Float32Array(depth.length);
          staticColor.set(color);
          staticDepth.set(depth);
          cachedCamera.copy(vp);
          valid = true;
        }
      }
      transparent.length = glow.length = 0;
      scene.traverseVisible((object) => {
        if (object.isSprite) glow.push(object);
        else if (object.isMesh) {
          if (object.material.transparent) transparent.push(object);
          else if (!object.userData.scenery) draw(object);
        }
      });
      for (const o of transparent) draw(o);
      context.putImageData(frame, 0, 0);
      context.save();
      context.globalCompositeOperation = "lighter";
      for (const sprite of glow) addLight(sprite, camera);
      context.restore();
    },
  };
}
