import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createBouquetWrapGeometry,
  createCurvedStemGeometry,
  createLatheVaseGeometry,
  createLeafGeometry,
  createPetalGeometry,
} from '../src/engine/proceduralGeometry';
import {
  clearProceduralTextureCache,
  getFabricTextureSet,
  getPetalMicroTexture,
  getPlasterRoughnessTexture,
  getTerrazzoTexture,
  getWoodTextureSet,
} from '../src/engine/proceduralTextures';

describe('Procedural 3D botanical & interior geometry', () => {
  it('builds smooth curved petal geometry with valid positions, normals, and UVs', () => {
    const geom = createPetalGeometry({
      length: 0.065,
      width: 0.042,
      cup: 0.016,
      curl: -0.01,
      widthSegments: 6,
      lengthSegments: 8,
    });

    expect(geom).toBeInstanceOf(THREE.BufferGeometry);
    const pos = geom.getAttribute('position');
    const normal = geom.getAttribute('normal');
    const uv = geom.getAttribute('uv');

    expect(pos.count).toBe((6 + 1) * (8 + 1));
    expect(normal.count).toBe(pos.count);
    expect(uv.count).toBe(pos.count);

    geom.computeBoundingBox();
    expect(geom.boundingBox).not.toBeNull();
    const size = new THREE.Vector3();
    geom.boundingBox!.getSize(size);
    expect(size.y).toBeGreaterThan(0.04);
    expect(size.x).toBeGreaterThan(0.02);
  });

  it('builds organic leaf and curved stem geometries without NaN vertices', () => {
    const leaf = createLeafGeometry(0.075, 0.036);
    const stem = createCurvedStemGeometry(0.42, 0.018, 0.008);

    for (const g of [leaf, stem]) {
      const arr = g.getAttribute('position').array as Float32Array;
      expect(arr.length).toBeGreaterThan(30);
      for (let i = 0; i < arr.length; i++) {
        expect(Number.isNaN(arr[i])).toBe(false);
      }
    }
  });

  it('builds pleated Korean bouquet wrap and smooth lathe vase geometries', () => {
    const wrap = createBouquetWrapGeometry(0.36, 0.62, 10);
    const vase = createLatheVaseGeometry(0.085, 0.105, 0.22);

    expect(wrap.getAttribute('position').count).toBeGreaterThan(80);
    expect(vase.getAttribute('position').count).toBeGreaterThan(80);
  });
});

describe('Procedural PBR DataTexture generators', () => {
  it('generates and caches wood, terrazzo, fabric, plaster, and petal textures cleanly in Node/WebGL', () => {
    clearProceduralTextureCache();

    const woodA = getWoodTextureSet('#C6966C');
    const woodB = getWoodTextureSet('#C6966C');
    expect(woodA.map).toBe(woodB.map);
    expect(woodA.roughnessMap).toBe(woodB.roughnessMap);
    expect(woodA.bumpMap).toBe(woodB.bumpMap);
    expect(woodA.map).toBeInstanceOf(THREE.DataTexture);

    const terrazzo = getTerrazzoTexture('#F7EFE6');
    const fabric = getFabricTextureSet('#E8B4B8');
    const plaster = getPlasterRoughnessTexture();
    const petal = getPetalMicroTexture();

    for (const tex of [terrazzo, fabric.map, fabric.bumpMap, plaster, petal]) {
      expect(tex).toBeInstanceOf(THREE.DataTexture);
      expect(tex.image.width).toBeGreaterThanOrEqual(64);
      expect(tex.image.height).toBeGreaterThanOrEqual(64);
      expect(tex.image.data.length).toBe(tex.image.width * tex.image.height * 4);
    }
  });
});
