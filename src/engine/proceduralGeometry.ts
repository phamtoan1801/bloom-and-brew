import * as THREE from 'three';

export interface PetalGeometryOptions {
  length: number;
  width: number;
  cup?: number;
  curl?: number;
  edgeWave?: number;
  widthSegments?: number;
  lengthSegments?: number;
}

/**
 * Generates a smooth, organically cupped & recurved botanical petal mesh.
 * Base sits at (0, 0, 0) and grows upward along +Y to `length`.
 */
export function createPetalGeometry({
  length,
  width,
  cup = 0.012,
  curl = -0.008,
  edgeWave = 0.002,
  widthSegments = 6,
  lengthSegments = 8,
}: PetalGeometryOptions): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const cols = widthSegments + 1;
  const rows = lengthSegments + 1;

  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;

  for (let r = 0; r <= lengthSegments; r++) {
    const v = r / lengthSegments; // 0 = base, 1 = tip
    // Natural ovate petal profile: narrow base, full belly around v=0.58, soft rounded tip
    const silhouette =
      0.14 * (1 - v) + Math.pow(Math.sin(v * Math.PI * 0.92), 0.68) * (1 - 0.08 * v * v);
    const halfW = width * 0.5 * silhouette;

    for (let c = 0; c <= widthSegments; c++) {
      const uNorm = c / widthSegments; // 0..1
      const u = uNorm * 2 - 1; // -1..+1

      const x = u * halfW;
      // Slight gentle forward lean + tip curl
      const y = v * length - Math.abs(curl) * 0.22 * Math.pow(v, 2.6);
      const cupZ = cup * (1 - u * u) * Math.sin(v * Math.PI);
      const curlZ = curl * Math.pow(v, 2.15);
      const ruffleZ =
        edgeWave * Math.pow(v, 1.8) * Math.sin(u * Math.PI * 2.5) * Math.abs(u);
      const z = cupZ + curlZ + ruffleZ;

      positions[pIdx++] = x;
      positions[pIdx++] = y;
      positions[pIdx++] = z;

      uvs[uvIdx++] = uNorm;
      uvs[uvIdx++] = v;
    }
  }

  for (let r = 0; r < lengthSegments; r++) {
    for (let c = 0; c < widthSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an organic pointed botanical leaf with a central midrib fold and natural arch.
 */
export function createLeafGeometry(
  length = 0.075,
  width = 0.036,
  widthSegments = 6,
  lengthSegments = 8,
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const cols = widthSegments + 1;
  const rows = lengthSegments + 1;

  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;

  for (let r = 0; r <= lengthSegments; r++) {
    const v = r / lengthSegments;
    // Pointed lanceolate/ovate leaf contour
    const profile = Math.sin(v * Math.PI) * Math.pow(1 - v * 0.32, 0.75);
    const halfW = width * 0.5 * Math.max(0.04 * (1 - v), profile);

    for (let c = 0; c <= widthSegments; c++) {
      const uNorm = c / widthSegments;
      const u = uNorm * 2 - 1;

      const x = u * halfW;
      const y = v * length * 0.96;
      // Midrib V-fold + graceful downward droop towards tip
      const midrib = Math.abs(u) * width * 0.11 * Math.sin(v * Math.PI);
      const arch = Math.sin(v * Math.PI * 0.75) * length * 0.14 - Math.pow(v, 2.2) * length * 0.22;
      const z = arch + midrib;

      positions[pIdx++] = x;
      positions[pIdx++] = y;
      positions[pIdx++] = z;

      uvs[uvIdx++] = uNorm;
      uvs[uvIdx++] = v;
    }
  }

  for (let r = 0; r < lengthSegments; r++) {
    for (let c = 0; c < widthSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a gently curved organic stem instead of a rigid straight cylinder.
 */
export function createCurvedStemGeometry(
  height = 0.42,
  bendOffset = 0.014,
  radius = 0.0075,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bendOffset * 0.55, height * 0.35, bendOffset * 0.25),
    new THREE.Vector3(-bendOffset * 0.35, height * 0.72, -bendOffset * 0.2),
    new THREE.Vector3(0, height, 0),
  ]);
  return new THREE.TubeGeometry(curve, 12, radius, 7, false);
}

/**
 * Builds a Korean-style pleated floral wrapping collar + lower flared skirt.
 * Gathered waist sits around y = height * 0.24, high backing behind (-Z) and lower front (+Z).
 */
export function createBouquetWrapGeometry(
  topRadius = 0.36,
  height = 0.62,
  folds = 10,
  radialSegments = 48,
  heightSegments = 14,
  includeSkirt = true,
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const cols = radialSegments + 1;
  const rows = heightSegments + 1;

  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;

  const waistV = includeSkirt ? 0.24 : 0.0;
  const waistRadius = topRadius * (includeSkirt ? 0.28 : 0.24);

  for (let r = 0; r <= heightSegments; r++) {
    const vRaw = r / heightSegments;
    const v = includeSkirt ? vRaw : 0.24 + vRaw * 0.76;

    for (let c = 0; c <= radialSegments; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;

      const waistDist = Math.abs(v - 0.24);
      const pleatAmp = 0.068 * Math.min(1, waistDist * 1.9);
      const pleat = 1 + pleatAmp * Math.sin(theta * folds + v * 1.6);

      let baseR: number;
      if (v >= 0.24) {
        const t = (v - 0.24) / 0.76;
        baseR = waistRadius + (topRadius - waistRadius) * Math.pow(t, 0.86);
      } else {
        const t = (0.24 - v) / 0.24;
        baseR = waistRadius + topRadius * 0.22 * Math.pow(t, 1.1);
      }

      const radius = baseR * pleat;
      const collarProgress = Math.max(0, (v - 0.24) / 0.76);
      const backLift = Math.max(0, -Math.cos(theta)) * 0.07 * collarProgress;
      const frontDip = Math.max(0, Math.cos(theta)) * 0.05 * collarProgress;
      const y = v * height + backLift - frontDip;

      const x = Math.sin(theta) * radius;
      const z = Math.cos(theta) * radius;

      positions[pIdx++] = x;
      positions[pIdx++] = y;
      positions[pIdx++] = z;

      uvs[uvIdx++] = u;
      uvs[uvIdx++] = waistV === 0 ? vRaw : v;
    }
  }

  for (let r = 0; r < heightSegments; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a smooth curved glass/ceramic vase via LatheGeometry.
 */
export function createLatheVaseGeometry(
  neckRadius = 0.082,
  bellyRadius = 0.108,
  height = 0.22,
  segments = 24,
): THREE.BufferGeometry {
  const baseRadius = bellyRadius * 0.72;
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(baseRadius, 0),
    new THREE.Vector2(baseRadius * 1.04, height * 0.08),
    new THREE.Vector2(bellyRadius, height * 0.36),
    new THREE.Vector2(bellyRadius * 0.96, height * 0.58),
    new THREE.Vector2(neckRadius * 0.92, height * 0.82),
    new THREE.Vector2(neckRadius * 1.06, height * 0.98),
    new THREE.Vector2(neckRadius * 1.0, height),
  ];
  const geom = new THREE.LatheGeometry(points, segments);
  geom.computeVertexNormals();
  return geom;
}
