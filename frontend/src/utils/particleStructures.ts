import * as THREE from 'three';

export interface StructureSpec {
  id: string;
  label: string;
  texture: THREE.DataTexture;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Transforms world-space 3D structure points into particleGroup local space
 * and shuffles indices so sparkles & emergence staggers distribute uniformly.
 */
function finalizeStructureTexture(
  worldPts: Float32Array,
  count: number,
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  seed: number
): THREE.DataTexture {
  const rand = mulberry32(seed);
  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) indices[i] = i;
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }

  const data = new Float32Array(count * 4);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const src = indices[i] * 3;
    v.set(worldPts[src], worldPts[src + 1], worldPts[src + 2]).applyMatrix4(invGroupMatrix);
    const dst = i * 4;
    data[dst] = v.x;
    data[dst + 1] = v.y;
    data[dst + 2] = v.z;
    data[dst + 3] = 1.0;
  }

  const tex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function writePoint(pts: Float32Array, idx: number, v: THREE.Vector3) {
  const o = idx * 3;
  pts[o] = v.x;
  pts[o + 1] = v.y;
  pts[o + 2] = v.z;
}

function writeSegment(
  pts: Float32Array,
  idx: number,
  a: THREE.Vector3,
  b: THREE.Vector3,
  t: number,
  jitter: number,
  rand: () => number,
  out: THREE.Vector3
) {
  out.lerpVectors(a, b, t);
  out.x += (rand() - 0.5) * jitter;
  out.y += (rand() - 0.5) * jitter;
  out.z += (rand() - 0.5) * jitter;
  writePoint(pts, idx, out);
}

/**
 * Adds a full 3D extruded rounded prism (front face loop, back face loop, and connecting Z-pillars).
 */
function pushExtrudedRoundedBox(
  segments: [THREE.Vector3, THREE.Vector3][],
  cx: number,
  cy: number,
  zFront: number,
  zBack: number,
  w: number,
  h: number,
  r: number,
  stepsPerCorner = 4,
  pillarStride = 2
) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw, hh);
  const corners = [
    { x: cx + hw - cr, y: cy + hh - cr, a0: 0, a1: Math.PI * 0.5 },
    { x: cx - hw + cr, y: cy + hh - cr, a0: Math.PI * 0.5, a1: Math.PI },
    { x: cx - hw + cr, y: cy - hh + cr, a0: Math.PI, a1: Math.PI * 1.5 },
    { x: cx + hw - cr, y: cy - hh + cr, a0: Math.PI * 1.5, a1: Math.PI * 2 },
  ];
  const front: THREE.Vector3[] = [];
  const back: THREE.Vector3[] = [];
  for (const c of corners) {
    for (let s = 0; s <= stepsPerCorner; s++) {
      const a = c.a0 + ((c.a1 - c.a0) * s) / stepsPerCorner;
      const px = c.x + Math.cos(a) * cr;
      const py = c.y + Math.sin(a) * cr;
      front.push(new THREE.Vector3(px, py, zFront));
      back.push(new THREE.Vector3(px, py, zBack));
    }
  }
  for (let i = 0; i < front.length; i++) {
    const next = (i + 1) % front.length;
    segments.push([front[i], front[next]]);
    segments.push([back[i], back[next]]);
    if (i % pillarStride === 0) {
      segments.push([front[i], back[i]]);
    }
  }
}

/**
 * Adds a crisp 3D rectangular prism wireframe box.
 */
function pushBox3D(
  segments: [THREE.Vector3, THREE.Vector3][],
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number
) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const c = [
    new THREE.Vector3(cx - hw, cy - hh, cz - hd),
    new THREE.Vector3(cx + hw, cy - hh, cz - hd),
    new THREE.Vector3(cx + hw, cy + hh, cz - hd),
    new THREE.Vector3(cx - hw, cy + hh, cz - hd),
    new THREE.Vector3(cx - hw, cy - hh, cz + hd),
    new THREE.Vector3(cx + hw, cy - hh, cz + hd),
    new THREE.Vector3(cx + hw, cy + hh, cz + hd),
    new THREE.Vector3(cx - hw, cy + hh, cz + hd),
  ];
  const pairs: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  for (const [a, b] of pairs) segments.push([c[a], c[b]]);
}

/**
 * Structure 1 / 3 / 5: Deep 3D Extruded "The Fabri" Sculptural Logo (from FabriLogo.tsx)
 * Borderless pure 3D monogram: full Z-extrusion side walls, front/back sculpted faces,
 * and 3D octahedral artisan spark crystal.
 */
function buildFabriLogoTexture(
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  isMobile: boolean
): THREE.DataTexture {
  const count = texSize * texSize;
  const pts = new Float32Array(count * 3);
  const rand = mulberry32(777);

  const canvasSize = 512;
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(canvasSize, canvasSize) : document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext('2d')!;

  const scale = canvasSize / 32;
  ctx.clearRect(0, 0, canvasSize, canvasSize);
  ctx.save();
  ctx.scale(scale, scale);

  // Primary "F" + interlocking craft crossbar (paths 1 & 2 from FabriLogo.tsx)
  const fPaths = [
    new Path2D(
      'M7 6.5C7 5.67157 7.67157 5 8.5 5H24.5C25.3284 5 26 5.67157 26 6.5C26 8.433 24.433 10 22.5 10H12V25.5C12 26.8807 10.8807 28 9.5 28C8.11929 28 7 26.8807 7 25.5V6.5Z'
    ),
    new Path2D(
      'M14 14.5H21.5C22.8807 14.5 24 15.6193 24 17C24 18.3807 22.8807 19.5 21.5 19.5H14V14.5Z'
    ),
  ];
  // 4-point artisan spark (path 3)
  const sparkPath = new Path2D(
    'M22.5 20.5C22.5 23.2614 20.2614 25.5 17.5 25.5C20.2614 25.5 22.5 27.7386 22.5 30.5C22.5 27.7386 24.7386 25.5 27.5 25.5C24.7386 25.5 22.5 23.2614 22.5 20.5Z'
  );

  ctx.fillStyle = '#ffffff';
  for (const p of fPaths) ctx.fill(p);
  ctx.fill(sparkPath);
  ctx.restore();

  const img = ctx.getImageData(0, 0, canvasSize, canvasSize).data;
  const fillPts: [number, number][] = [];
  const edgePts: [number, number][] = [];

  for (let y = 1; y < canvasSize - 1; y += 2) {
    for (let x = 1; x < canvasSize - 1; x += 2) {
      const a = img[(y * canvasSize + x) * 4 + 3];
      if (a > 120) {
        const nx = x / canvasSize - 0.5;
        const ny = 0.5 - y / canvasSize;
        const nL = img[(y * canvasSize + (x - 2)) * 4 + 3];
        const nR = img[(y * canvasSize + (x + 2)) * 4 + 3];
        const nU = img[((y - 2) * canvasSize + x) * 4 + 3];
        const nD = img[((y + 2) * canvasSize + x) * 4 + 3];
        if (nL < 100 || nR < 100 || nU < 100 || nD < 100) {
          edgePts.push([nx, ny]);
        } else {
          fillPts.push([nx, ny]);
        }
      }
    }
  }
  if (edgePts.length === 0) edgePts.push([0, 0]);
  if (fillPts.length === 0) fillPts.push([0, 0]);

  const s = isMobile ? 0.80 : 1.24;
  const logoScale = 2.02 * s;
  const halfDepth = 0.36 * s;

  // 3D Octahedral star crystal anchored at the artisan spark position ((22.5/32 - 0.5), (0.5 - 25.5/32))
  const sparkSegs: [THREE.Vector3, THREE.Vector3][] = [];
  const sx = (22.5 / 32 - 0.5) * logoScale;
  const sy = (0.5 - 25.5 / 32) * logoScale;
  const sr = 0.30 * s;
  const sparkVerts = [
    new THREE.Vector3(sx, sy + sr, 0),
    new THREE.Vector3(sx, sy - sr, 0),
    new THREE.Vector3(sx + sr, sy, 0),
    new THREE.Vector3(sx - sr, sy, 0),
    new THREE.Vector3(sx, sy, halfDepth * 1.25),
    new THREE.Vector3(sx, sy, -halfDepth * 1.25),
  ];
  const sparkEdges: [number, number][] = [
    [0, 2], [2, 1], [1, 3], [3, 0],
    [4, 0], [4, 1], [4, 2], [4, 3],
    [5, 0], [5, 1], [5, 2], [5, 3],
  ];
  for (const [a, b] of sparkEdges) sparkSegs.push([sparkVerts[a], sparkVerts[b]]);

  const center = isMobile ? new THREE.Vector3(0.15, 0.1, -1.0) : new THREE.Vector3(0.66, 0.04, -1.0);
  // 3/4 sculptural rotation so the full Z-extrusion walls & depth are unmistakably visible
  const orient = new THREE.Euler(0.28, -0.52, 0.06);
  const v = new THREE.Vector3();

  // Pure borderless 3D logo: 52% extruded side walls, 36% front/back sculpted faces, 12% 3D spark crystal
  const wallEnd = Math.floor(count * 0.52);
  const faceEnd = Math.floor(count * 0.88);

  for (let i = 0; i < count; i++) {
    if (i < wallEnd) {
      // Continuous Z-extrusion side walls of the "F" monogram
      const [nx, ny] = edgePts[(i * 7919) % edgePts.length];
      const z = (rand() * 2 - 1) * halfDepth;
      v.set(nx * logoScale, ny * logoScale, z).applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else if (i < faceEnd) {
      // Front (+halfDepth) and back (-halfDepth) solid sculpted caps
      const [nx, ny] = fillPts[(i * 6133) % fillPts.length];
      const zSign = i % 2 === 0 ? 1 : -1;
      v.set(nx * logoScale, ny * logoScale, zSign * halfDepth + (rand() - 0.5) * 0.025 * s)
        .applyEuler(orient)
        .add(center);
      writePoint(pts, i, v);
    } else {
      const [a, b] = sparkSegs[i % sparkSegs.length];
      writeSegment(pts, i, a, b, rand(), 0.016 * s, rand, v);
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    }
  }

  return finalizeStructureTexture(pts, count, texSize, invGroupMatrix, 7007);
}

/**
 * Website Content 1: 3D Volumetric Websites, Web Apps & UI/UX Architecture
 * Full 3D extruded glass device chassis, protruding 3D Bento prisms, spherical wireframe globe,
 * and arched 3D Bezier data-flow splines jumping across Z-layers.
 */
function buildWebPlatformTexture(
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  isMobile: boolean
): THREE.DataTexture {
  const count = texSize * texSize;
  const pts = new Float32Array(count * 3);
  const rand = mulberry32(1101);

  const s = isMobile ? 0.78 : 1.18;
  const segs: [THREE.Vector3, THREE.Vector3][] = [];

  // Deep 3D extruded outer browser/device chassis
  pushExtrudedRoundedBox(segs, 0, 0, -0.04 * s, -0.34 * s, 2.48 * s, 1.66 * s, 0.14 * s, 4, 3);
  // Top window divider bar front & back
  segs.push(
    [new THREE.Vector3(-1.22 * s, 0.58 * s, -0.04 * s), new THREE.Vector3(1.22 * s, 0.58 * s, -0.04 * s)],
    [new THREE.Vector3(-1.22 * s, 0.58 * s, -0.34 * s), new THREE.Vector3(1.22 * s, 0.58 * s, -0.34 * s)]
  );

  // True 3D extruded Bento UI Prism blocks popping forward in +Z space
  pushBox3D(segs, -0.56 * s, 0.14 * s, 0.16 * s, 1.08 * s, 0.68 * s, 0.22 * s);
  pushBox3D(segs, 0.60 * s, 0.22 * s, 0.28 * s, 0.92 * s, 0.50 * s, 0.26 * s);
  pushBox3D(segs, 0.60 * s, -0.38 * s, 0.18 * s, 0.92 * s, 0.48 * s, 0.20 * s);
  pushBox3D(segs, -0.56 * s, -0.44 * s, 0.34 * s, 1.08 * s, 0.34 * s, 0.22 * s);

  // Floating 3D interactive cursor pyramid / node hovering above the right card
  const curTip = new THREE.Vector3(0.42 * s, 0.30 * s, 0.62 * s);
  const curBase = [
    new THREE.Vector3(0.56 * s, 0.18 * s, 0.46 * s),
    new THREE.Vector3(0.46 * s, 0.10 * s, 0.46 * s),
    new THREE.Vector3(0.60 * s, 0.26 * s, 0.44 * s),
  ];
  for (const b of curBase) segs.push([curTip, b]);
  segs.push([curBase[0], curBase[1]], [curBase[1], curBase[2]], [curBase[2], curBase[0]]);

  // Wireframe skeleton bars inside front UI card
  for (let l = 0; l < 3; l++) {
    const yy = (-0.36 - l * 0.09) * s;
    segs.push([
      new THREE.Vector3(-0.98 * s, yy, 0.45 * s),
      new THREE.Vector3((-0.18 - l * 0.15) * s, yy, 0.45 * s),
    ]);
  }

  const globeCenter = new THREE.Vector3(-0.56 * s, 0.14 * s, 0.44 * s);
  const globeR = 0.27 * s;

  const center = isMobile ? new THREE.Vector3(0.15, 0.1, -1.0) : new THREE.Vector3(0.66, 0.04, -1.0);
  const orient = new THREE.Euler(0.28, -0.50, -0.06);
  const v = new THREE.Vector3();

  const segEnd = Math.floor(count * 0.68);
  const globeEnd = Math.floor(count * 0.88);

  for (let i = 0; i < count; i++) {
    if (i < segEnd) {
      const [a, b] = segs[i % segs.length];
      writeSegment(pts, i, a, b, rand(), 0.016 * s, rand, v);
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else if (i < globeEnd) {
      // Volumetric 3D sphere globe (meridians + latitudes) floating forward of the hero card
      const ring = i % 9;
      const ang = rand() * Math.PI * 2;
      if (ring < 5) {
        const tiltY = (ring / 5) * Math.PI;
        v.set(
          Math.cos(ang) * Math.cos(tiltY) * globeR,
          Math.sin(ang) * globeR,
          Math.cos(ang) * Math.sin(tiltY) * globeR
        );
      } else {
        const lat = ((ring - 5) / 3 - 0.5) * 1.15;
        const rLat = Math.cos(lat) * globeR;
        v.set(Math.cos(ang) * rLat, Math.sin(lat) * globeR, Math.sin(ang) * rLat);
      }
      v.add(globeCenter).applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else {
      // 3D parabolic data-flow spline arcs connecting cards across Z-depth
      const arcIdx = i % 3;
      const t = rand();
      const x0 = arcIdx === 0 ? -0.56 * s : arcIdx === 1 ? 0.60 * s : -0.56 * s;
      const y0 = arcIdx === 0 ? 0.14 * s : arcIdx === 1 ? 0.22 * s : -0.44 * s;
      const z0 = arcIdx === 0 ? 0.44 * s : arcIdx === 1 ? 0.41 * s : 0.45 * s;
      const x1 = arcIdx === 0 ? 0.60 * s : arcIdx === 1 ? 0.60 * s : 0.60 * s;
      const y1 = arcIdx === 0 ? 0.22 * s : arcIdx === 1 ? -0.38 * s : -0.38 * s;
      const z1 = arcIdx === 0 ? 0.41 * s : arcIdx === 1 ? 0.28 * s : 0.28 * s;
      const lift = Math.sin(t * Math.PI) * 0.28 * s;
      v.set(
        x0 + (x1 - x0) * t + (rand() - 0.5) * 0.014 * s,
        y0 + (y1 - y0) * t + lift * 0.35 + (rand() - 0.5) * 0.014 * s,
        z0 + (z1 - z0) * t + lift
      );
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    }
  }

  return finalizeStructureTexture(pts, count, texSize, invGroupMatrix, 11001);
}

/**
 * Website Content 2: 3D Cinema Camera Rig, Volumetric Twin Reels, Matte Box & Helical Film Ribbon
 */
function buildBrandFilmTexture(
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  isMobile: boolean
): THREE.DataTexture {
  const count = texSize * texSize;
  const pts = new Float32Array(count * 3);
  const rand = mulberry32(2202);

  const s = isMobile ? 0.78 : 1.18;
  const segs: [THREE.Vector3, THREE.Vector3][] = [];

  // 3D Cinema Camera Body + Handle + Flared 3D Matte Box Hood
  pushBox3D(segs, -0.32 * s, 0.0, 0.0, 1.02 * s, 0.68 * s, 0.56 * s);
  // Top cinema handle
  pushBox3D(segs, -0.32 * s, 0.42 * s, 0.0, 0.56 * s, 0.14 * s, 0.18 * s);
  // Flared matte-box sunshade at the front of the lens (x = +0.86*s -> +1.08*s)
  const mb0 = 0.84 * s;
  const mb1 = 1.06 * s;
  const h0 = 0.38 * s;
  const h1 = 0.50 * s;
  const mbPts = [
    new THREE.Vector3(mb0, -h0, -h0), new THREE.Vector3(mb0, h0, -h0),
    new THREE.Vector3(mb0, h0, h0), new THREE.Vector3(mb0, -h0, h0),
    new THREE.Vector3(mb1, -h1, -h1), new THREE.Vector3(mb1, h1, -h1),
    new THREE.Vector3(mb1, h1, h1), new THREE.Vector3(mb1, -h1, h1),
  ];
  for (let k = 0; k < 4; k++) {
    segs.push([mbPts[k], mbPts[(k + 1) % 4]]);
    segs.push([mbPts[4 + k], mbPts[4 + ((k + 1) % 4)]]);
    segs.push([mbPts[k], mbPts[4 + k]]);
  }

  const center = isMobile ? new THREE.Vector3(0.15, 0.1, -1.0) : new THREE.Vector3(0.66, 0.04, -1.0);
  const orient = new THREE.Euler(0.24, -0.46, 0.06);
  const v = new THREE.Vector3();

  const bodyEnd = Math.floor(count * 0.24);
  const reelsEnd = Math.floor(count * 0.48);
  const lensEnd = Math.floor(count * 0.74);

  const reelCenters = [
    new THREE.Vector3(-0.62 * s, 0.70 * s, 0),
    new THREE.Vector3(0.02 * s, 0.70 * s, 0),
  ];
  const reelR = 0.31 * s;
  const reelHalfW = 0.13 * s;

  for (let i = 0; i < count; i++) {
    if (i < bodyEnd) {
      const [a, b] = segs[i % segs.length];
      writeSegment(pts, i, a, b, rand(), 0.018 * s, rand, v);
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else if (i < reelsEnd) {
      // Full 3D cylindrical twin film reels (front/back rims + axial rim bars + 6 radial spokes)
      const rc = reelCenters[i % 2];
      const part = i % 6;
      if (part < 3) {
        const zSide = part === 0 ? -reelHalfW : part === 1 ? reelHalfW : (rand() * 2 - 1) * reelHalfW;
        const r = part === 2 ? reelR * 0.32 : reelR + (rand() - 0.5) * 0.02 * s;
        const ang = rand() * Math.PI * 2;
        v.set(rc.x + Math.cos(ang) * r, rc.y + Math.sin(ang) * r, rc.z + zSide);
      } else if (part === 3) {
        // Axial connectors between front & back reel plates
        const ang = ((i % 12) / 12) * Math.PI * 2;
        v.set(rc.x + Math.cos(ang) * reelR, rc.y + Math.sin(ang) * reelR, rc.z + (rand() * 2 - 1) * reelHalfW);
      } else {
        const spoke = (i % 6) * (Math.PI / 3);
        const zSide = i % 2 === 0 ? -reelHalfW : reelHalfW;
        const r = rand() * reelR;
        v.set(rc.x + Math.cos(spoke) * r, rc.y + Math.sin(spoke) * r, rc.z + zSide);
      }
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else if (i < lensEnd) {
      // 3D multi-ring optical lens cylinder + 10 aperture iris blades
      const sub = i % 10;
      if (sub < 5) {
        const t = rand();
        const x = (0.20 + t * 0.66) * s;
        const r = (0.31 + t * 0.11) * s + (rand() - 0.5) * 0.018 * s;
        const ang = rand() * Math.PI * 2;
        v.set(x, Math.cos(ang) * r, Math.sin(ang) * r);
      } else {
        const blade = i % 10;
        const t = rand();
        const ang = (blade / 10) * Math.PI * 2 + t * 0.72;
        const r = (0.12 + t * 0.29) * s;
        v.set(0.84 * s + (rand() - 0.5) * 0.02 * s, Math.cos(ang) * r, Math.sin(ang) * r);
      }
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else {
      // Dramatic 3D helical cinema film ribbon sweeping across X, Y, and Z
      const t = rand();
      const ang = t * Math.PI * 2.1;
      const x = (-1.15 + t * 2.35) * s;
      const y = (-0.64 + Math.sin(ang) * 0.22) * s;
      const zCenter = Math.cos(ang) * 0.44 * s;
      const across = rand() - 0.5;
      const isEdge = Math.abs(across) > 0.36;
      const ribbonW = 0.26 * s;
      v.set(x, y + (isEdge ? 0.015 * s : 0), zCenter + across * ribbonW);
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    }
  }

  return finalizeStructureTexture(pts, count, texSize, invGroupMatrix, 22002);
}

/**
 * Website Content 3: 3D Architectural Pavilion & Volumetric Sonic Sculpture
 * 3D Courtyard Grid + 4 Volumetric Columns + 5 Deep Vaulted Arches + 3D Spherical Sound Shell.
 */
function buildBrandIdentityTexture(
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  isMobile: boolean
): THREE.DataTexture {
  const count = texSize * texSize;
  const pts = new Float32Array(count * 3);
  const rand = mulberry32(3303);

  const s = isMobile ? 0.78 : 1.18;
  const segs: [THREE.Vector3, THREE.Vector3][] = [];

  // 3D Architectural Courtyard Base Slab + Perspective Grid
  pushBox3D(segs, 0, -0.66 * s, 0, 2.28 * s, 0.12 * s, 1.48 * s);
  for (let gx = -4; gx <= 4; gx++) {
    segs.push([
      new THREE.Vector3(gx * 0.26 * s, -0.60 * s, -0.70 * s),
      new THREE.Vector3(gx * 0.26 * s, -0.60 * s, 0.70 * s),
    ]);
  }
  for (let gz = -2; gz <= 2; gz++) {
    segs.push([
      new THREE.Vector3(-1.10 * s, -0.60 * s, gz * 0.32 * s),
      new THREE.Vector3(1.10 * s, -0.60 * s, gz * 0.32 * s),
    ]);
  }

  // 4 Volumetric 3D Corner Pillars + Upper Cantilever Canopy Frame
  const pillarOffsets: [number, number][] = [
    [-0.78 * s, -0.44 * s],
    [0.78 * s, -0.44 * s],
    [-0.78 * s, 0.44 * s],
    [0.78 * s, 0.44 * s],
  ];
  for (const [px, pz] of pillarOffsets) {
    pushBox3D(segs, px, -0.06 * s, pz, 0.14 * s, 1.08 * s, 0.14 * s);
  }
  pushBox3D(segs, 0, 0.52 * s, 0, 2.12 * s, 0.10 * s, 1.18 * s);

  const center = isMobile ? new THREE.Vector3(0.15, 0.1, -1.0) : new THREE.Vector3(0.66, 0.04, -1.0);
  const orient = new THREE.Euler(0.24, -0.46, 0.0);
  const v = new THREE.Vector3();

  const archEnd = Math.floor(count * 0.56);
  const sphereWaveEnd = Math.floor(count * 0.84);

  for (let i = 0; i < count; i++) {
    if (i < archEnd) {
      if (i % 3 === 0) {
        // 5 Deep Vaulted 3D Roof Arches spanning z = -0.52*s to +0.52*s
        const zLayer = ((i % 5) / 4 - 0.5) * 1.04 * s;
        const ang = rand() * Math.PI;
        const r = 0.68 * s + (rand() - 0.5) * 0.02 * s;
        v.set(Math.cos(ang) * r, -0.10 * s + Math.sin(ang) * r * 1.12, zLayer);
      } else {
        const [a, b] = segs[i % segs.length];
        writeSegment(pts, i, a, b, rand(), 0.015 * s, rand, v);
      }
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else if (i < sphereWaveEnd) {
      // True 3D Spherical Sound-Wave Shells & Tilted Harmonic Gyro Rings inside the pavilion
      const shell = i % 3;
      const ringR = (0.20 + shell * 0.14) * s;
      const phi = rand() * Math.PI * 2;
      const theta = rand() * Math.PI;
      if (i % 2 === 0) {
        // Orthogonal tilted 3D harmonic rings
        const tilt = shell * 0.65;
        v.set(
          Math.cos(phi) * ringR,
          Math.sin(phi) * Math.cos(tilt) * ringR,
          Math.sin(phi) * Math.sin(tilt) * ringR
        );
      } else {
        // Volumetric Fibonacci-like acoustic wave sphere
        v.set(
          Math.sin(theta) * Math.cos(phi) * ringR,
          Math.cos(theta) * ringR,
          Math.sin(theta) * Math.sin(phi) * ringR
        );
      }
      v.y -= 0.04 * s;
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    } else {
      // 3D Cylindrical Equalizer Pillar Ring inside the courtyard center
      const colIdx = i % 16;
      const ang = (colIdx / 16) * Math.PI * 2;
      const ringR = 0.34 * s;
      const colH = (0.14 + 0.18 * (0.5 + 0.5 * Math.sin(ang * 3.0))) * s;
      v.set(
        Math.cos(ang) * ringR + (rand() - 0.5) * 0.02 * s,
        -0.58 * s + rand() * colH * 2.0,
        Math.sin(ang) * ringR + (rand() - 0.5) * 0.02 * s
      );
      v.applyEuler(orient).add(center);
      writePoint(pts, i, v);
    }
  }

  return finalizeStructureTexture(pts, count, texSize, invGroupMatrix, 33003);
}

/**
 * Generates alternating deep-3D Website-Content structures with the 3D Fabri Logo in between:
 * Web & UI Platform -> The Fabri 3D Logo -> AI Videos & Cinema -> The Fabri 3D Logo -> Architecture & Brand Identity -> The Fabri 3D Logo
 */
export function createMorphStructureTextures(
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  isMobile: boolean
): StructureSpec[] {
  const webTex = buildWebPlatformTexture(texSize, invGroupMatrix, isMobile);
  const logoTex = buildFabriLogoTexture(texSize, invGroupMatrix, isMobile);
  const filmTex = buildBrandFilmTexture(texSize, invGroupMatrix, isMobile);
  const brandTex = buildBrandIdentityTexture(texSize, invGroupMatrix, isMobile);

  return [
    { id: 'web-platform', label: 'Websites & UI Architecture', texture: webTex },
    { id: 'fabri-logo-1', label: 'The Fabri 3D Emblem', texture: logoTex },
    { id: 'brand-film', label: 'AI Videos & 3D Motion', texture: filmTex },
    { id: 'fabri-logo-2', label: 'The Fabri 3D Emblem', texture: logoTex },
    { id: 'brand-identity', label: 'Brand Identity & Architecture', texture: brandTex },
    { id: 'fabri-logo-3', label: 'The Fabri 3D Emblem', texture: logoTex },
  ];
}
