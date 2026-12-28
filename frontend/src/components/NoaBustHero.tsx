import { Silk } from './Silk'
import { useStudioMotion } from '../utils/motion'
import { animateWhileVisible } from '../utils/visibleAnimation';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

const BUST_GLB_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261115_071021_742152ba-5554-4270-9dc5-286bcff36a1a.glb';

const TOTAL_DOTS = 66000;

interface SampledBustData {
  positions: Float32Array;
  normals: Float32Array;
  parts: Float32Array;
  rands: Float32Array;
  shades: Float32Array;
  minGlintX: number;
  maxGlintX: number;
}

let cachedBustPromise: Promise<SampledBustData> | null = null;

function buildBustDots(geometry: THREE.BufferGeometry): SampledBustData {
  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }

  const tempMesh = new THREE.Mesh(geometry);
  const sampler = new MeshSurfaceSampler(tempMesh).build();

  const candidateCount = 5 * TOTAL_DOTS; // 330,000
  const candPos = new Float32Array(candidateCount * 3);
  const candNorm = new Float32Array(candidateCount * 3);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < candidateCount; i++) {
    sampler.sample(p, n);
    candPos[i * 3 + 0] = p.x;
    candPos[i * 3 + 1] = p.y;
    candPos[i * 3 + 2] = p.z;
    candNorm[i * 3 + 0] = n.x;
    candNorm[i * 3 + 1] = n.y;
    candNorm[i * 3 + 2] = n.z;
  }

  // Separate leaf candidates (part 2) & bust candidates (part 1), plus face height map
  const leafIndices: number[] = [];
  const bustIndices: number[] = [];

  // Face height map: x in [-0.32, 0.32], y in [0.2, 0.45], cell 0.01 x 0.01
  const hmCols = 64;
  const hmRows = 25;
  const heightMap = new Float32Array(hmCols * hmRows).fill(-99);

  for (let i = 0; i < candidateCount; i++) {
    const x = candPos[i * 3 + 0];
    const y = candPos[i * 3 + 1];
    const z = candPos[i * 3 + 2];
    const nz = candNorm[i * 3 + 2];

    if (nz >= 0.2 && x >= -0.32 && x <= 0.32 && y >= 0.2 && y <= 0.45) {
      const col = Math.min(hmCols - 1, Math.max(0, Math.floor((x + 0.32) / 0.01)));
      const row = Math.min(hmRows - 1, Math.max(0, Math.floor((y - 0.2) / 0.01)));
      const idx = row * hmCols + col;
      if (z > heightMap[idx]) heightMap[idx] = z;
    }

    const dx = x - 0.02;
    const dz = z + 0.06;
    if (x > 0.13 && y > 0.6 && dx * dx + dz * dz > 0.035) {
      leafIndices.push(i);
    } else {
      bustIndices.push(i);
    }
  }

  const getFaceHeight = (x: number, y: number): number => {
    const col = Math.min(hmCols - 1, Math.max(0, Math.floor((x + 0.32) / 0.01)));
    const row = Math.min(hmRows - 1, Math.max(0, Math.floor((y - 0.2) / 0.01)));
    let maxZ = -99;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = row + dr;
        const cc = col + dc;
        if (rr >= 0 && rr < hmRows && cc >= 0 && cc < hmCols) {
          const v = heightMap[rr * hmCols + cc];
          if (v > maxZ) maxZ = v;
        }
      }
    }
    return maxZ;
  };

  // Visor geometry (parts 3 & 4)
  const W = 0.215;
  const clearance = 0.028;
  const topEdge = (x: number) => 0.378 - 0.022 * Math.pow(x / W, 2);
  const lowerEdge = (x: number) =>
    0.282 + 0.032 * Math.exp(-Math.pow(x / 0.034, 2)) + 0.026 * Math.pow(x / W, 4);

  let front = -99;
  for (let x = -0.06; x <= 0.06; x += 0.01) {
    for (let y = 0.3; y <= 0.36; y += 0.01) {
      const fh = getFaceHeight(x, y);
      if (fh > front) front = fh;
    }
  }
  if (front < -10) front = 0.38;
  front += clearance;

  let wrap = Infinity;
  for (let x = -W; x <= W; x += 0.01) {
    if (Math.abs(x) < 0.05) continue;
    const lo = lowerEdge(x);
    const hi = topEdge(x);
    let need = -99;
    for (let y = lo; y <= hi; y += 0.008) {
      const fh = getFaceHeight(x, y);
      if (fh > need) need = fh;
    }
    if (need > -10) {
      const candidateWrap = (front - need - 0.7 * clearance) / (x * x);
      if (candidateWrap < wrap) wrap = candidateWrap;
    }
  }
  if (!Number.isFinite(wrap) || wrap <= 0) wrap = 2.4;

  const visorPos: number[] = [];
  const visorNorm: number[] = [];
  const visorPart: number[] = [];

  const pushVisorDot = (x: number, y: number, z: number, nx: number, ny: number, nz: number, part: number) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    visorPos.push(x, y, z);
    visorNorm.push(nx / len, ny / len, nz / len);
    visorPart.push(part);
  };

  // Top bar: 950 dots
  for (let i = 0; i < 950; i++) {
    const x = (Math.random() * 2 - 1) * W;
    const y = topEdge(x) - Math.pow(Math.random(), 2) * 0.016;
    const z = front - wrap * x * x + 0.004 + (Math.random() - 0.5) * 0.002;
    pushVisorDot(x + (Math.random() - 0.5) * 0.002, y, z, 2 * wrap * x, 0, 1, 3);
  }
  // Lower edge: 380 dots
  for (let i = 0; i < 380; i++) {
    const x = (Math.random() * 2 - 1) * W;
    const y = lowerEdge(x) + (Math.random() - 0.5) * 0.003;
    const z = front - wrap * x * x + 0.002 + (Math.random() - 0.5) * 0.002;
    pushVisorDot(x + (Math.random() - 0.5) * 0.002, y, z, 2 * wrap * x, 0, 1, 3);
  }
  // Ends: 70 each
  for (const side of [-1, 1]) {
    const x = side * W;
    const lo = lowerEdge(x);
    const hi = topEdge(x);
    for (let i = 0; i < 70; i++) {
      const y = lo + Math.random() * (hi - lo);
      const z = front - wrap * x * x + 0.002 + (Math.random() - 0.5) * 0.002;
      pushVisorDot(x + (Math.random() - 0.5) * 0.002, y, z, 2 * wrap * x, 0, 1, 3);
    }
  }
  // Lens dots (part 4): 1500
  for (let i = 0; i < 1500; i++) {
    const x = (Math.random() * 2 - 1) * W;
    const lo = lowerEdge(x);
    const hi = topEdge(x);
    const y = lo + Math.random() * (hi - lo);
    const z = front - wrap * x * x + (Math.random() - 0.5) * 0.002;
    pushVisorDot(x + (Math.random() - 0.5) * 0.002, y, z, 2 * wrap * x, 0, 1, 4);
  }
  // Arms: 70 per side
  for (const side of [-1, 1]) {
    const endX = side * W;
    const endY = topEdge(endX) - 0.008;
    const endZ = front - wrap * endX * endX;
    for (let i = 0; i < 70; i++) {
      const t = Math.random();
      const x = endX + side * 0.03 * t + (Math.random() - 0.5) * 0.002;
      const y = endY + (Math.random() - 0.5) * 0.003;
      const z = endZ - 0.15 * t + (Math.random() - 0.5) * 0.002;
      pushVisorDot(x, y, z, side, 0, 0.2, 3);
    }
  }

  const visorCount = visorPart.length;
  const keptLeafCount = Math.floor(leafIndices.length * 0.6);
  const bustNeeded = Math.max(0, TOTAL_DOTS - visorCount - keptLeafCount);

  // Voxel grid thinning for bust (cell = 0.022)
  const voxelSize = 0.022;
  const voxels = new Map<string, number[]>();
  for (let idx = 0; idx < bustIndices.length; idx++) {
    const ci = bustIndices[idx];
    const vx = Math.floor(candPos[ci * 3 + 0] / voxelSize);
    const vy = Math.floor(candPos[ci * 3 + 1] / voxelSize);
    const vz = Math.floor(candPos[ci * 3 + 2] / voxelSize);
    const key = `${vx},${vy},${vz}`;
    let arr = voxels.get(key);
    if (!arr) {
      arr = [];
      voxels.set(key, arr);
    }
    arr.push(ci);
  }

  const targetPoolSize = Math.floor(1.8 * bustNeeded);
  const voxelLists = Array.from(voxels.values());
  let cap = 1;
  while (cap < 200) {
    let sum = 0;
    for (let v = 0; v < voxelLists.length; v++) {
      sum += Math.min(voxelLists[v].length, cap);
    }
    if (sum >= targetPoolSize) break;
    cap++;
  }

  const bustPool: number[] = [];
  for (let v = 0; v < voxelLists.length; v++) {
    const list = voxelLists[v];
    const take = Math.min(list.length, cap);
    for (let j = 0; j < take; j++) {
      bustPool.push(list[j]);
    }
  }

  // Fisher-Yates shuffle bustPool
  for (let i = bustPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = bustPool[i];
    bustPool[i] = bustPool[j];
    bustPool[j] = tmp;
  }

  const finalBustCount = Math.min(bustNeeded, bustPool.length);

  // Assemble model-space arrays (up to TOTAL_DOTS)
  const totalActual = visorCount + keptLeafCount + finalBustCount;
  const modelPos = new Float32Array(TOTAL_DOTS * 3);
  const modelNorm = new Float32Array(TOTAL_DOTS * 3);
  const parts = new Float32Array(TOTAL_DOTS);
  const rands = new Float32Array(TOTAL_DOTS);

  let writeIdx = 0;
  for (let i = 0; i < visorCount && writeIdx < TOTAL_DOTS; i++) {
    modelPos[writeIdx * 3 + 0] = visorPos[i * 3 + 0];
    modelPos[writeIdx * 3 + 1] = visorPos[i * 3 + 1];
    modelPos[writeIdx * 3 + 2] = visorPos[i * 3 + 2];
    modelNorm[writeIdx * 3 + 0] = visorNorm[i * 3 + 0];
    modelNorm[writeIdx * 3 + 1] = visorNorm[i * 3 + 1];
    modelNorm[writeIdx * 3 + 2] = visorNorm[i * 3 + 2];
    parts[writeIdx] = visorPart[i];
    rands[writeIdx] = Math.random();
    writeIdx++;
  }

  for (let i = 0; i < keptLeafCount && writeIdx < TOTAL_DOTS; i++) {
    const ci = leafIndices[i];
    modelPos[writeIdx * 3 + 0] = candPos[ci * 3 + 0];
    modelPos[writeIdx * 3 + 1] = candPos[ci * 3 + 1];
    modelPos[writeIdx * 3 + 2] = candPos[ci * 3 + 2];
    modelNorm[writeIdx * 3 + 0] = candNorm[ci * 3 + 0];
    modelNorm[writeIdx * 3 + 1] = candNorm[ci * 3 + 1];
    modelNorm[writeIdx * 3 + 2] = candNorm[ci * 3 + 2];
    parts[writeIdx] = 2;
    rands[writeIdx] = Math.random();
    writeIdx++;
  }

  for (let i = 0; i < finalBustCount && writeIdx < TOTAL_DOTS; i++) {
    const ci = bustPool[i];
    modelPos[writeIdx * 3 + 0] = candPos[ci * 3 + 0];
    modelPos[writeIdx * 3 + 1] = candPos[ci * 3 + 1];
    modelPos[writeIdx * 3 + 2] = candPos[ci * 3 + 2];
    modelNorm[writeIdx * 3 + 0] = candNorm[ci * 3 + 0];
    modelNorm[writeIdx * 3 + 1] = candNorm[ci * 3 + 1];
    modelNorm[writeIdx * 3 + 2] = candNorm[ci * 3 + 2];
    parts[writeIdx] = 1;
    rands[writeIdx] = Math.random();
    writeIdx++;
  }

  // If bustPool was slightly short, fill remaining from bustPool wrap
  while (writeIdx < TOTAL_DOTS && bustPool.length > 0) {
    const ci = bustPool[writeIdx % bustPool.length];
    modelPos[writeIdx * 3 + 0] = candPos[ci * 3 + 0];
    modelPos[writeIdx * 3 + 1] = candPos[ci * 3 + 1];
    modelPos[writeIdx * 3 + 2] = candPos[ci * 3 + 2];
    modelNorm[writeIdx * 3 + 0] = candNorm[ci * 3 + 0];
    modelNorm[writeIdx * 3 + 1] = candNorm[ci * 3 + 1];
    modelNorm[writeIdx * 3 + 2] = candNorm[ci * 3 + 2];
    parts[writeIdx] = 1;
    rands[writeIdx] = Math.random();
    writeIdx++;
  }

  // Spatial hash grid on first half of candidates for depth/ridge & thinness (R = 0.03)
  const R = 0.03;
  const halfCand = Math.floor(candidateCount * 0.5);
  const hashGrid = new Map<string, number[]>();
  for (let i = 0; i < halfCand; i++) {
    const gx = Math.floor(candPos[i * 3 + 0] / R);
    const gy = Math.floor(candPos[i * 3 + 1] / R);
    const gz = Math.floor(candPos[i * 3 + 2] / R);
    const key = `${gx},${gy},${gz}`;
    let cell = hashGrid.get(key);
    if (!cell) {
      cell = [];
      hashGrid.set(key, cell);
    }
    cell.push(i);
  }

  const rawRidge = new Float32Array(TOTAL_DOTS);
  const nbCounts = new Float32Array(TOTAL_DOTS);
  const r2Max = R * R;

  for (let i = 0; i < totalActual; i++) {
    const px = modelPos[i * 3 + 0];
    const py = modelPos[i * 3 + 1];
    const pz = modelPos[i * 3 + 2];
    const nx = modelNorm[i * 3 + 0];
    const ny = modelNorm[i * 3 + 1];
    const nz = modelNorm[i * 3 + 2];

    const gx = Math.floor(px / R);
    const gy = Math.floor(py / R);
    const gz = Math.floor(pz / R);

    let sumOx = 0;
    let sumOy = 0;
    let sumOz = 0;
    let cnt = 0;

    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cell = hashGrid.get(`${gx + dx},${gy + dy},${gz + dz}`);
          if (!cell) continue;
          for (let k = 0; k < cell.length; k++) {
            const ci = cell[k];
            const ox = candPos[ci * 3 + 0] - px;
            const oy = candPos[ci * 3 + 1] - py;
            const oz = candPos[ci * 3 + 2] - pz;
            if (ox * ox + oy * oy + oz * oz <= r2Max) {
              sumOx += ox;
              sumOy += oy;
              sumOz += oz;
              cnt++;
            }
          }
        }
      }
    }

    nbCounts[i] = cnt;
    if (cnt > 0) {
      const avgDot = ((sumOx / cnt) * nx + (sumOy / cnt) * ny + (sumOz / cnt) * nz) / R;
      rawRidge[i] = -avgDot;
    }
  }

  // 90th percentile of |rawRidge| & median of nbCounts
  const absRidges = Float32Array.from(rawRidge, (v) => Math.abs(v)).sort();
  const p90 = absRidges[Math.floor(TOTAL_DOTS * 0.9)] || 1;
  const sortedCounts = Float32Array.from(nbCounts).sort();
  const medianCount = sortedCounts[Math.floor(TOTAL_DOTS * 0.5)] || 1;

  const shades = new Float32Array(TOTAL_DOTS * 2);
  const worldPos = new Float32Array(TOTAL_DOTS * 3);
  let minGlintX = Infinity;
  let maxGlintX = -Infinity;

  for (let i = 0; i < TOTAL_DOTS; i++) {
    const ridge = Math.max(-1, Math.min(1, rawRidge[i] / p90));
    const thin = Math.max(0, Math.min(1, 1 - nbCounts[i] / (0.55 * medianCount)));
    shades[i * 2 + 0] = ridge;
    shades[i * 2 + 1] = thin;

    const wx = modelPos[i * 3 + 0] * 2.8;
    const wy = modelPos[i * 3 + 1] * 2.8 - 0.68;
    const wz = modelPos[i * 3 + 2] * 2.8;
    worldPos[i * 3 + 0] = wx;
    worldPos[i * 3 + 1] = wy;
    worldPos[i * 3 + 2] = wz;

    if (parts[i] >= 2) {
      if (wx < minGlintX) minGlintX = wx;
      if (wx > maxGlintX) maxGlintX = wx;
    }
  }

  if (!Number.isFinite(minGlintX)) minGlintX = -0.8;
  if (!Number.isFinite(maxGlintX)) maxGlintX = 0.8;

  return {
    positions: worldPos,
    normals: modelNorm,
    parts,
    rands,
    shades,
    minGlintX,
    maxGlintX,
  };
}

function loadBustDots(): Promise<SampledBustData> {
  if (cachedBustPromise) return cachedBustPromise;

  cachedBustPromise = (async () => {
    const response = await fetch(BUST_GLB_URL);
    if (!response.ok) throw new Error(`Failed to fetch GLB: ${response.status}`);
    const buffer = await response.arrayBuffer();
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, '');

    let firstMesh: THREE.Mesh | null = null;
    gltf.scene.traverse((obj) => {
      if (!firstMesh && (obj as THREE.Mesh).isMesh) {
        firstMesh = obj as THREE.Mesh;
      }
    });

    if (!firstMesh) throw new Error('No mesh found in GLB');
    (firstMesh as THREE.Mesh).updateWorldMatrix(true, false);
    const geom = (firstMesh as THREE.Mesh).geometry.clone();
    geom.applyMatrix4((firstMesh as THREE.Mesh).matrixWorld);
    return buildBustDots(geom);
  })();

  return cachedBustPromise;
}

const BUST_VERT = /* glsl */ `
  attribute vec3 aNormal;
  attribute float aPart;
  attribute float aRand;
  attribute vec2 aShade;

  uniform float uTime;
  uniform float uAssemble;
  uniform float uSize;
  uniform float uGlint;
  uniform float uShine;
  uniform vec2 uHead;
  uniform vec3 uLight;
  uniform vec3 uRingCenter;
  uniform float uRingRadius;
  uniform vec3 uCursorWorld;
  uniform float uDistort;

  varying float vBright;
  varying float vPart;
  varying float vGlint;
  varying float vShine;
  varying float vAlpha;

  mat3 rotY(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
  }

  mat3 rotX(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
  }

  void main() {
    vec3 home = position;
    vec3 n = normalize(aNormal);

    // 1. Head turn
    float head = smoothstep(-1.3, -0.6, home.y);
    mat3 headRot = rotY(uHead.x * (0.25 + 0.75 * head)) * rotX(uHead.y * head);
    vec3 pivot = vec3(0.0, -1.0, 0.0);
    vec3 turnedHome = headRot * (home - pivot) + pivot;
    n = normalize(headRot * n);

    // 2. Breathing
    turnedHome += n * sin(uTime * 1.4 + aRand * 60.0) * 0.006;

    // 3. Entrance
    float r2 = fract(sin(aRand * 91.7) * 43758.5453);
    float t = clamp((uAssemble - aRand * 0.45) / 0.55, 0.0, 1.0);
    float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;

    float ang = aRand * 6.2831853;
    float rStart = uRingRadius * (1.0 + (r2 - 0.5) * 0.06);
    vec3 startPos = uRingCenter + vec3(cos(ang) * rStart, sin(ang) * rStart, 0.0);

    vec3 pos = mix(startPos, turnedHome, e);
    pos += vec3(sin(aRand * 40.0 + uTime * 0.3), cos(aRand * 31.0), 0.9 + r2 * 1.4) * sin(e * 3.1415926) * 0.45;

    // 3b. Cursor Hover Distortion (decays smoothly back to 0 within < 1s)
    vec3 toCursor = pos - uCursorWorld;
    float cDist = length(toCursor.xy);
    float field = exp(-cDist * cDist * 4.2) * uDistort * e;
    vec2 dir2 = cDist > 0.001 ? toCursor.xy / cDist : vec2(0.0, 1.0);
    vec2 swirl2 = vec2(-dir2.y, dir2.x);
    pos.xy += (dir2 * 0.3 + swirl2 * 0.22 * (r2 - 0.5) * 2.0) * field;
    pos.z += (0.18 + 0.14 * sin(aRand * 30.0 + uTime * 3.0)) * field;

    // 4. Light terms
    vec3 toLight = uLight - pos;
    float dist2 = dot(toLight, toLight);
    float lit = max(dot(n, normalize(toLight)), 0.0) / (1.0 + dist2 * 0.32);
    float key = max(dot(n, normalize(vec3(-0.5, 0.6, 0.7))), 0.0);
    vec3 viewN = normalize(normalMatrix * n);
    float facing = viewN.z;
    float rim = pow(1.0 - abs(facing), 3.0);

    // 5. Brightness
    float b = 0.3 + key * 0.22 + lit * 1.5 + rim * 0.14;
    b *= mix(0.55, 1.0, smoothstep(-0.3, 0.25, facing));

    // 6. Depth
    float ridge = aShade.x;
    float thin = aShade.y;
    b *= ridge > 0.0 ? (1.0 + ridge * 0.7) : (1.0 + ridge * 0.5);
    b += thin * (0.26 + key * 0.3);

    // 7. Parts
    if (aPart > 1.5 && aPart < 2.5) b *= 0.9;
    if (aPart > 2.5) b *= 0.78;
    if (aPart > 3.5) b *= 0.7;
    b *= 0.7 + r2 * 0.5;

    // 8. Glint (leaf & visor dots)
    float glint = 0.0;
    if (aPart >= 2.0) {
      glint = smoothstep(0.09, 0.0, abs(home.x - uGlint));
      b += glint * 1.2;
    }

    // 9. Shine
    float band = turnedHome.y - turnedHome.x * 0.5 - uShine;
    float shine = exp(-band * band * 4.0);
    b += shine * 1.3;

    // 10. Alpha & Size
    vAlpha = mix(0.75, 1.0, e);
    vBright = b;
    vPart = aPart;
    vGlint = glint;
    vShine = shine;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPos.z, 0.1);
    gl_PointSize = uSize * (0.45 + r2 * r2 * 1.3) * (1.0 + shine * 0.6) / depth;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BUST_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uInk;
  uniform vec3 uBlue;
  uniform vec3 uCream;

  varying float vBright;
  varying float vPart;
  varying float vGlint;
  varying float vShine;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float r2 = dot(centered, centered);
    if (r2 > 0.25) discard;

    float alpha = exp(-16.0 * r2) * vAlpha;
    vec3 ink = mix(uInk, uCream, clamp(vShine * 0.6, 0.0, 1.0));
    if (vPart > 3.5) {
      ink = mix(ink, uBlue, 0.6);
    }
    ink = mix(ink, uBlue, clamp(vGlint * 0.7, 0.0, 1.0));

    gl_FragColor = vec4(ink * vBright * alpha, 1.0);
  }
`;

const LIGHT_VERT = /* glsl */ `
  uniform float uSize;
  uniform float uOn;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float depth = max(-mvPos.z, 0.1);
    gl_PointSize = uSize * uOn / depth;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LIGHT_FRAG = /* glsl */ `
  precision highp float;
  uniform float uOn;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float core = smoothstep(0.14, 0.08, r);
    float glow = exp(-4.0 * r) * 0.45 + exp(-12.0 * r) * 0.7;
    vec3 col = vec3(core + glow) * uOn;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const DUST_VERT = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uSize;
  uniform float uOn;
  varying float vBright;
  varying float vRand;

  void main() {
    vec3 pos = position;
    // Gentle celestial drift
    float speed = 0.012 + aRand * 0.025;
    pos.y = mod(pos.y + 9.0 + uTime * speed, 18.0) - 9.0;
    pos.x += sin(uTime * 0.12 + aRand * 50.0) * 0.08;

    // Twinkling starlight curve
    float twinkle = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.0 + aRand * 3.2) + aRand * 80.0), 2.0);
    vBright = (0.18 + pow(aRand, 3.0) * 0.82) * twinkle * uOn;
    vRand = aRand;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(-mvPos.z, 0.1);
    gl_PointSize = uSize * (0.45 + pow(aRand, 2.0) * 1.45) / depth;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DUST_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying float vBright;
  varying float vRand;

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float r2 = dot(centered, centered);
    if (r2 > 0.25) discard;
    float alpha = exp(-20.0 * r2) + exp(-5.0 * r2) * 0.25;
    vec3 starCol = mix(vec3(0.95, 0.96, 1.0), uAccent, step(0.92, vRand) * 0.75);
    starCol = mix(starCol, uInk, 0.25);
    gl_FragColor = vec4(starCol * vBright * alpha, 1.0);
  }
`;

const GRAIN_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.7 0 0 0 -0.6'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`;

export const NoaBustHero: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [failed, setFailed] = React.useState(false);
  const prefersReduced = useStudioMotion();
  useEffect(() => {
    const container = containerRef.current;
    if (!container || failed) return;

    let disposed = false;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x050507, 1);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const target = new THREE.Vector3(0, -0.15, 0);
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);

    const ringCenter = new THREE.Vector3(0, -0.15, 0);
    let ringRadius = 0.5;

    const updateCamera = (w: number, h: number) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.1);
      const tan15 = Math.tan(THREE.MathUtils.degToRad(15));
      const dist = Math.max(2.35 / tan15, 1.7 / (tan15 * aspect));
      // Offset camera left on desktop/tablet so the bust sits to the right of the Hero heading
      const offsetX = w >= 1024 ? -1.15 : w >= 768 ? -0.75 : 0;
      target.set(offsetX, -0.15, 0);
      camera.aspect = aspect;
      camera.position.set(offsetX, -0.15, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      const pxToWorld = (2 * dist * tan15) / Math.max(h, 1);
      ringRadius = 92 * pxToWorld;
    };
    updateCamera(width, height);

    // Dark theme palette: warm alabaster bust + Crimson Ruby visor & glints + pure white shine
    const inkColor = new THREE.Color('#EBE7DF');
    const blueColor = new THREE.Color('#D92638');
    const creamColor = new THREE.Color('#FFFFFF');

    // Twinkling Deep Starfield (1,800 stars)
    const dustCount = 1800;
    const dustPos = new Float32Array(dustCount * 3);
    const dustRand = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3 + 0] = Math.random() * 28 - 14;
      dustPos[i * 3 + 1] = Math.random() * 18 - 9;
      dustPos[i * 3 + 2] = Math.random() * 13 - 14;
      dustRand[i] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aRand', new THREE.BufferAttribute(dustRand, 1));
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 34 * dpr },
        uOn: { value: 0 },
        uInk: { value: inkColor },
        uAccent: { value: blueColor },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    scene.add(dustPoints);

    // Cursor light sprite
    const lightPos = new THREE.Vector3(-1.4, 1.2, 1.6);
    const lightGeo = new THREE.BufferGeometry();
    lightGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const lightMat = new THREE.ShaderMaterial({
      vertexShader: LIGHT_VERT,
      fragmentShader: LIGHT_FRAG,
      uniforms: {
        uSize: { value: 240 * dpr },
        uOn: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lightPoint = new THREE.Points(lightGeo, lightMat);
    lightPoint.position.copy(lightPos);
    lightPoint.frustumCulled = false;
    scene.add(lightPoint);

    // Bust placeholder until GLB finishes
    let bustMat: THREE.ShaderMaterial | null = null;
    let bustGeo: THREE.BufferGeometry | null = null;
    let minGlintX = -0.8;
    let maxGlintX = 0.8;
    let startTime: number | null = null;

    loadBustDots()
      .then((data) => {
        if (disposed) return;
        minGlintX = data.minGlintX;
        maxGlintX = data.maxGlintX;

        bustGeo = new THREE.BufferGeometry();
        bustGeo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        bustGeo.setAttribute('aNormal', new THREE.BufferAttribute(data.normals, 3));
        bustGeo.setAttribute('aPart', new THREE.BufferAttribute(data.parts, 1));
        bustGeo.setAttribute('aRand', new THREE.BufferAttribute(data.rands, 1));
        bustGeo.setAttribute('aShade', new THREE.BufferAttribute(data.shades, 2));

        bustMat = new THREE.ShaderMaterial({
          vertexShader: BUST_VERT,
          fragmentShader: BUST_FRAG,
          uniforms: {
            uTime: { value: 0 },
            uAssemble: { value: 0 },
            uSize: { value: 26 * dpr },
            uGlint: { value: -9 },
            uShine: { value: 99 },
            uHead: { value: new THREE.Vector2(0, 0) },
            uLight: { value: lightPos.clone() },
            uRingCenter: { value: ringCenter.clone() },
            uRingRadius: { value: ringRadius },
            uCursorWorld: { value: new THREE.Vector3(0, 0, 0.25) },
            uDistort: { value: 0 },
            uInk: { value: inkColor },
            uBlue: { value: blueColor },
            uCream: { value: creamColor },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });

        const bustPoints = new THREE.Points(bustGeo, bustMat);
        bustPoints.frustumCulled = false;
        scene.add(bustPoints);
        startTime = performance.now();
        if (prefersReduced) animate();
      })
      .catch(() => {
        cachedBustPromise = null;
        if (!disposed) setFailed(true);
      });

    // Pointer tracking
    const raycaster = new THREE.Raycaster();
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
    const bustPlaneZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.25);
    const pointerNDC = new THREE.Vector2(0, 0);
    const prevPointerNDC = new THREE.Vector2(0, 0);
    const rayHit = new THREE.Vector3();
    const cursorWorldHit = new THREE.Vector3(0, 0, 0.25);
    const cursorWorldSmooth = new THREE.Vector3(0, 0, 0.25);
    const headState = new THREE.Vector2(0, 0);
    let hasPointer = false;
    let lastTouchTime = 0;
    let distortEnergy = 0;

    const handlePointer = (clientX: number, clientY: number, isTouch = false) => {
      if (window.scrollY > window.innerHeight * 1.15) return;
      const rect = container.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
      const moveDist = Math.hypot(nx - prevPointerNDC.x, ny - prevPointerNDC.y);
      prevPointerNDC.set(nx, ny);
      pointerNDC.set(nx, ny);
      if (hasPointer) {
        distortEnergy = Math.min(1.4, distortEnergy + moveDist * 6.5);
      }
      hasPointer = true;
      if (isTouch) lastTouchTime = performance.now();
    };

    const onMouseMove = (e: MouseEvent) => handlePointer(e.clientX, e.clientY, false);
    const onPointerDown = (e: PointerEvent) =>
      handlePointer(e.clientX, e.clientY, e.pointerType === 'touch');
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY, true);
    };
    const onMouseLeave = () => {
      hasPointer = false;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      updateCamera(w, h);
      if (prefersReduced) animate();
      if (bustMat) {
        bustMat.uniforms.uRingRadius.value = ringRadius;
      }
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let lastTime = performance.now();


    const animate = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (startTime !== null) {
        const t = prefersReduced ? 0 : (now - startTime) / 1000;
        const uAssemble = prefersReduced ? 1 : Math.min(1, t / 2.6);

        // Pointer / idle orbit
        const touchExpired = lastTouchTime > 0 && now - lastTouchTime > 1500;
        const pointerActive = hasPointer && !touchExpired;

        if (pointerActive) {
          raycaster.setFromCamera(pointerNDC, camera);
          if (raycaster.ray.intersectPlane(planeZ, rayHit)) {
            const easeL = prefersReduced ? 1 : 1 - Math.exp(-dt * 5);
            lightPos.lerp(rayHit, easeL);
          }
          if (raycaster.ray.intersectPlane(bustPlaneZ, cursorWorldHit)) {
            const easeC = prefersReduced ? 1 : 1 - Math.exp(-dt * 12);
            cursorWorldSmooth.lerp(cursorWorldHit, easeC);
          }
          // Turn head directly toward cursor position in world space relative to her face (0, 0.15)
          const easeH = prefersReduced ? 1 : 1 - Math.exp(-dt * 5.5);
          const targetHeadX = Math.max(-0.68, Math.min(0.68, cursorWorldSmooth.x * 0.28));
          const targetHeadY = Math.max(-0.32, Math.min(0.32, (cursorWorldSmooth.y - 0.15) * 0.18));
          headState.x += (targetHeadX - headState.x) * easeH;
          headState.y += (targetHeadY - headState.y) * easeH;
        } else {
          const orbitTarget = new THREE.Vector3(
            1.9 * Math.sin(0.45 * t),
            0.5 + 0.8 * Math.cos(0.33 * t),
            2.6
          );
          const easeL = prefersReduced ? 1 : 1 - Math.exp(-dt * 1.5);
          lightPos.lerp(orbitTarget, easeL);
          const headTx = 0.35 * Math.sin(0.45 * t);
          const headTy = 0.12 * Math.cos(0.33 * t);
          headState.x += (headTx - headState.x) * easeL;
          headState.y += (headTy - headState.y) * easeL;
        }

        lightPoint.position.copy(lightPos);

        // Light & Dust fade in
        const targetLightOn = prefersReduced ? 1 : Math.min(1, 1.6 * uAssemble);
        lightMat.uniforms.uOn.value +=
          (targetLightOn - lightMat.uniforms.uOn.value) * (1 - Math.exp(-dt * 4));
        dustMat.uniforms.uOn.value +=
          (1 - dustMat.uniforms.uOn.value) * (1 - Math.exp(-dt * 0.8));
        dustMat.uniforms.uTime.value = t;

        // Decay hover distortion smoothly back to 0 within < 1 second
        distortEnergy *= Math.exp(-dt * 4.8);
        if (distortEnergy < 0.001) distortEnergy = 0;

        if (bustMat) {
          bustMat.uniforms.uTime.value = t;
          bustMat.uniforms.uAssemble.value = uAssemble;
          bustMat.uniforms.uLight.value.copy(lightPos);
          bustMat.uniforms.uCursorWorld.value.copy(cursorWorldSmooth);
          bustMat.uniforms.uDistort.value = prefersReduced ? 0 : distortEnergy;
          bustMat.uniforms.uHead.value.set(
            prefersReduced ? 0 : headState.x,
            prefersReduced ? 0 : -headState.y
          );

          // Shine band (t = 2.34s -> 4.54s)
          if (!prefersReduced && t >= 2.34 && t <= 4.54) {
            const s = (t - 2.34) / 2.2;
            bustMat.uniforms.uShine.value = 2.8 - (1 - Math.pow(1 - s, 2)) * 7.4;
          } else {
            bustMat.uniforms.uShine.value = 99;
          }

          // Glint (t = 4.6s, then every 4.2s over 0.9s)
          if (!prefersReduced && t >= 4.6) {
            const cycle = (t - 4.6) % 4.2;
            if (cycle <= 0.9) {
              const gFrac = cycle / 0.9;
              bustMat.uniforms.uGlint.value =
                minGlintX - 0.15 + gFrac * (maxGlintX - minGlintX + 0.3);
            } else {
              bustMat.uniforms.uGlint.value = -9;
            }
          } else {
            bustMat.uniforms.uGlint.value = -9;
          }
        }
      }

      renderer.render(scene, camera);
    };

    const stop = prefersReduced ? undefined : animateWhileVisible(container, animate);

    return () => {
      disposed = true;
      stop?.();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('resize', onResize);

      dustGeo.dispose();
      dustMat.dispose();
      lightGeo.dispose();
      lightMat.dispose();
      if (bustGeo) bustGeo.dispose();
      if (bustMat) bustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [prefersReduced, failed]);

  return (
    <div className="absolute inset-0 w-full h-full bg-[#050507] pointer-events-none overflow-hidden">
      <div ref={containerRef} aria-hidden="true" className="absolute inset-0 w-full h-full" />
      {failed && <div className="portrait-fallback"><Silk /></div>}
      {/* Subtle Film Grain Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-[0.05]"
        style={{
          backgroundImage: GRAIN_SVG,
          filter: 'invert(1)',
        }}
      />
    </div>
  );
};
