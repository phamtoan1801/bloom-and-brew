import * as THREE from 'three';

export interface WoodTextureSet {
  map: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
}

export interface FabricTextureSet {
  map: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
}

const woodCache = new Map<string, WoodTextureSet>();
const terrazzoCache = new Map<string, THREE.DataTexture>();
const fabricCache = new Map<string, FabricTextureSet>();
const awningCache = new Map<string, THREE.DataTexture>();
let sharedWoodRoughTex: THREE.DataTexture | null = null;
let sharedWoodBumpTex: THREE.DataTexture | null = null;
let sharedFabricBumpTex: THREE.DataTexture | null = null;
let plasterTex: THREE.DataTexture | null = null;
let petalTex: THREE.DataTexture | null = null;
let cobblestoneTex: THREE.DataTexture | null = null;
let shingleTex: THREE.DataTexture | null = null;
let softPuffTex: THREE.DataTexture | null = null;

export function clearProceduralTextureCache(): void {
  woodCache.forEach((set) => set.map.dispose());
  woodCache.clear();
  terrazzoCache.forEach((t) => t.dispose());
  terrazzoCache.clear();
  fabricCache.forEach((set) => set.map.dispose());
  fabricCache.clear();
  awningCache.forEach((t) => t.dispose());
  awningCache.clear();
  sharedWoodRoughTex?.dispose();
  sharedWoodRoughTex = null;
  sharedWoodBumpTex?.dispose();
  sharedWoodBumpTex = null;
  sharedFabricBumpTex?.dispose();
  sharedFabricBumpTex = null;
  plasterTex?.dispose();
  plasterTex = null;
  petalTex?.dispose();
  petalTex = null;
  cobblestoneTex?.dispose();
  cobblestoneTex = null;
  shingleTex?.dispose();
  shingleTex = null;
  softPuffTex?.dispose();
  softPuffTex = null;
}

function hash2d(ix: number, iy: number, seed: number): number {
  let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, periodX: number, periodY: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const ix1 = (ix0 + 1) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const iy1 = (iy0 + 1) % periodY;

  const a = hash2d(ix0, iy0, seed);
  const b = hash2d(ix1, iy0, seed);
  const c = hash2d(ix0, iy1, seed);
  const d = hash2d(ix1, iy1, seed);

  const ab = a + (b - a) * ux;
  const cd = c + (d - c) * ux;
  return ab + (cd - ab) * uy;
}

function makeDataTexture(
  data: Uint8Array<ArrayBuffer>,
  width: number,
  height: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless natural wood grain albedo, roughness, and bump maps tinted around `baseHex`.
 */
export function getWoodTextureSet(baseHex: string): WoodTextureSet {
  const key = baseHex.toLowerCase();
  const cached = woodCache.get(key);
  if (cached) return cached;

  const size = 128;
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);

  const base = new THREE.Color(baseHex);
  const darkGrain = base.clone().multiplyScalar(0.74);
  const warmHighlight = base.clone().lerp(new THREE.Color('#FFF2DF'), 0.14);
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Anisotropic noise stretched along V to mimic real timber fibers & subtle cathedral rings
      const nLow = valueNoise(u * 6, v * 2, 6, 2, 11);
      const nMid = valueNoise(u * 24, v * 4, 24, 4, 29);
      const nFine = valueNoise(u * 64, v * 12, 64, 12, 53);

      const ringPhase = (u * 7.5 + nLow * 1.9 + Math.sin(v * Math.PI * 2) * 0.22) * Math.PI * 2;
      const ring = 0.5 + 0.5 * Math.sin(ringPhase);
      const grain = Math.pow(ring, 2.2) * 0.58 + nMid * 0.24 + nFine * 0.18;

      tmp.copy(warmHighlight).lerp(darkGrain, grain * 0.82);

      const idx = (y * size + x) * 4;
      colorData[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      colorData[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      colorData[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      colorData[idx + 3] = 255;

      // Darker wood pores are slightly rougher; smooth latewood is satin
      const rVal = Math.round(THREE.MathUtils.clamp((0.46 + grain * 0.36) * 255, 0, 255));
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;

      const bVal = Math.round(THREE.MathUtils.clamp((1 - grain * 0.65) * 255, 0, 255));
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const roughMap = sharedWoodRoughTex ?? (sharedWoodRoughTex = makeDataTexture(roughData, size, size, false, 2, 2));
  const bumpMap = sharedWoodBumpTex ?? (sharedWoodBumpTex = makeDataTexture(bumpData, size, size, false, 2, 2));

  const set: WoodTextureSet = {
    map: makeDataTexture(colorData, size, size, true, 2, 2),
    roughnessMap: roughMap,
    bumpMap,
  };
  woodCache.set(key, set);
  return set;
}

/**
 * Generates a warm café terrazzo / speckled quartz countertop texture.
 */
export function getTerrazzoTexture(baseHex: string): THREE.DataTexture {
  const key = baseHex.toLowerCase();
  const cached = terrazzoCache.get(key);
  if (cached) return cached;

  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const base = new THREE.Color(baseHex);
  const chips = [
    new THREE.Color('#D4A383'),
    new THREE.Color('#9CB09E'),
    new THREE.Color('#E3B7BA'),
    new THREE.Color('#B59E88'),
    new THREE.Color('#FFFDF9'),
  ];
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const cloud = valueNoise(u * 8, v * 8, 8, 8, 71);
      tmp.copy(base).multiplyScalar(0.96 + cloud * 0.08);

      // Cellular mineral flecks
      const cellX = Math.floor(u * 18);
      const cellY = Math.floor(v * 18);
      const fx = u * 18 - cellX;
      const fy = y / (size / 18) - cellY;
      const cx = 0.25 + hash2d(cellX, cellY, 101) * 0.5;
      const cy = 0.25 + hash2d(cellX, cellY, 131) * 0.5;
      const dist = Math.hypot(fx - cx, fy - cy);
      const chipSize = 0.14 + hash2d(cellX, cellY, 157) * 0.22;

      if (dist < chipSize && hash2d(cellX, cellY, 191) > 0.35) {
        const chipIndex = Math.floor(hash2d(cellX, cellY, 211) * chips.length) % chips.length;
        tmp.lerp(chips[chipIndex], 0.55);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      data[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      data[idx + 3] = 255;
    }
  }

  const tex = makeDataTexture(data, size, size, true, 3, 3);
  terrazzoCache.set(key, tex);
  return tex;
}

/**
 * Generates a cozy woven linen/bouclé fabric texture set for cushions, rugs, and lampshades.
 */
export function getFabricTextureSet(baseHex: string): FabricTextureSet {
  const key = baseHex.toLowerCase();
  const cached = fabricCache.get(key);
  if (cached) return cached;

  const size = 64;
  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const base = new THREE.Color(baseHex);
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 32) * 0.5 + 0.5;
      const weft = Math.sin((y / size) * Math.PI * 32) * 0.5 + 0.5;
      const checker = ((x >> 1) + (y >> 1)) % 2 === 0 ? warp : weft;
      const fuzz = valueNoise((x / size) * 16, (y / size) * 16, 16, 16, 307);
      const weave = checker * 0.65 + fuzz * 0.35;

      tmp.copy(base).multiplyScalar(0.88 + weave * 0.2);

      const idx = (y * size + x) * 4;
      colorData[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      colorData[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      colorData[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      colorData[idx + 3] = 255;

      const bVal = Math.round(THREE.MathUtils.clamp(weave * 255, 0, 255));
      bumpData[idx] = bVal;
      bumpData[idx + 1] = bVal;
      bumpData[idx + 2] = bVal;
      bumpData[idx + 3] = 255;
    }
  }

  const bumpMap = sharedFabricBumpTex ?? (sharedFabricBumpTex = makeDataTexture(bumpData, size, size, false, 4, 4));
  const set: FabricTextureSet = {
    map: makeDataTexture(colorData, size, size, true, 4, 4),
    bumpMap,
  };
  fabricCache.set(key, set);
  return set;
}

/**
 * Generates subtle architectural limewash/plaster roughness variation for walls & ceiling.
 */
export function getPlasterRoughnessTexture(): THREE.DataTexture {
  if (plasterTex) return plasterTex;

  const size = 128;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = valueNoise(u * 8, v * 8, 8, 8, 401);
      const n2 = valueNoise(u * 24, v * 24, 24, 24, 433);
      const val = Math.round(THREE.MathUtils.clamp((0.72 + (n1 * 0.6 + n2 * 0.4) * 0.24) * 255, 0, 255));

      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  plasterTex = makeDataTexture(data, size, size, false, 3, 2);
  return plasterTex;
}

/**
 * Generates delicate longitudinal botanical veins for velvety flower petals & leaves.
 */
export function getPetalMicroTexture(): THREE.DataTexture {
  if (petalTex) return petalTex;

  const size = 64;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const veins = 0.5 + 0.5 * Math.sin(u * Math.PI * 22 + Math.sin(v * Math.PI) * 1.4);
      const velvet = valueNoise(u * 20, v * 20, 20, 20, 509);
      const val = Math.round(THREE.MathUtils.clamp((0.35 + veins * 0.35 + velvet * 0.3) * 255, 0, 255));

      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  petalTex = makeDataTexture(data, size, size, false, 1, 1);
  return petalTex;
}

/**
 * Generates warm European cobblestone / flagstone sidewalk texture.
 */
export function getCobblestoneTexture(): THREE.DataTexture {
  if (cobblestoneTex) return cobblestoneTex;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const cols = 8;
  const rows = 8;
  const baseA = new THREE.Color('#E3D8CA');
  const baseB = new THREE.Color('#D5C7B6');
  const mortar = new THREE.Color('#B5A696');
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const row = Math.floor(v * rows);
      const uShifted = (u + (row % 2) * 0.5 / cols) % 1;
      const col = Math.floor(uShifted * cols);
      const fx = uShifted * cols - col;
      const fy = v * rows - row;

      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      const n = valueNoise(u * 16, v * 16, 16, 16, 613);
      const tone = hash2d(col, row, 641);
      tmp.copy(baseA).lerp(baseB, tone).multiplyScalar(0.92 + n * 0.14);
      if (edge < 0.08) {
        tmp.lerp(mortar, (0.08 - edge) / 0.08);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      data[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      data[idx + 3] = 255;
    }
  }

  cobblestoneTex = makeDataTexture(data, size, size, true, 10, 2);
  return cobblestoneTex;
}

/**
 * Generates crisp alternating fabric stripes for single-mesh storefront awnings.
 */
export function getAwningStripeTexture(colorA: string, colorB: string, stripes = 10): THREE.DataTexture {
  const key = `${colorA.toLowerCase()}|${colorB.toLowerCase()}|${stripes}`;
  const cached = awningCache.get(key);
  if (cached) return cached;

  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const stripeIdx = Math.floor(u * stripes);
      const weave = 0.94 + 0.1 * (Math.sin(u * Math.PI * 64) * Math.sin(v * Math.PI * 64) * 0.5 + 0.5);
      tmp.copy(stripeIdx % 2 === 0 ? cA : cB).multiplyScalar(weave);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      data[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      data[idx + 3] = 255;
    }
  }

  const tex = makeDataTexture(data, size, size, true, 1, 1);
  awningCache.set(key, tex);
  return tex;
}

/**
 * Generates terracotta roof shingle texture for pitched roofs.
 */
export function getRoofShingleTexture(): THREE.DataTexture {
  if (shingleTex) return shingleTex;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const base = new THREE.Color('#A45743');
  const dark = new THREE.Color('#783A2B');
  const warm = new THREE.Color('#BD6C54');
  const tmp = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const row = Math.floor(v * 10);
      const uOff = (u + (row % 2) * 0.08) % 1;
      const col = Math.floor(uOff * 8);
      const fy = v * 10 - row;
      const fx = uOff * 8 - col;
      const n = hash2d(col, row, 719);

      tmp.copy(base).lerp(warm, n * 0.6);
      if (fy < 0.12 || fx < 0.06) {
        tmp.lerp(dark, 0.72);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(THREE.MathUtils.clamp(tmp.r * 255, 0, 255));
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(tmp.g * 255, 0, 255));
      data[idx + 2] = Math.round(THREE.MathUtils.clamp(tmp.b * 255, 0, 255));
      data[idx + 3] = 255;
    }
  }

  shingleTex = makeDataTexture(data, size, size, true, 3, 2);
  return shingleTex;
}

/**
 * Soft radial Gaussian alpha texture for steam wisps and warm glow halos.
 */
export function getSoftPuffTexture(): THREE.DataTexture {
  if (softPuffTex) return softPuffTex;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size * 2 - 1;
      const dy = (y + 0.5) / size * 2 - 1;
      const r2 = dx * dx + dy * dy;
      const alpha = r2 >= 1 ? 0 : Math.exp(-r2 * 3.4) * (1 - r2);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(THREE.MathUtils.clamp(alpha * 255, 0, 255));
    }
  }
  softPuffTex = makeDataTexture(data, size, size, false, 1, 1);
  softPuffTex.wrapS = THREE.ClampToEdgeWrapping;
  softPuffTex.wrapT = THREE.ClampToEdgeWrapping;
  return softPuffTex;
}
