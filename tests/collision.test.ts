import { describe, expect, it } from 'vitest';
import { SHOP_DIMENSIONS } from '../src/config/shopDimensions';
import type { ColliderBox } from '../src/data/types';
import {
  clampDelta,
  MAX_MOVEMENT_DELTA_SEC,
  resolveMovementCollision,
} from '../src/engine/collision';

const sampleColliders: ColliderBox[] = [
  { id: 'bar', label: 'Quầy bar', x: 2.0, z: 1.5, width: 1.2, depth: 3.0 },
];

describe('2D movement collision engine', () => {
  it('clamps large frame-spike delta times to prevent wall tunneling', () => {
    expect(clampDelta(0.5)).toBe(MAX_MOVEMENT_DELTA_SEC);
    expect(clampDelta(-1)).toBe(0);
    expect(clampDelta(0.016)).toBeCloseTo(0.016);
  });

  it('keeps the player inside the shop perimeter walls', () => {
    const next = resolveMovementCollision(
      { x: 0, z: 4.0 },
      { x: 10, z: 10 },
      [],
      SHOP_DIMENSIONS,
    );
    expect(next.x).toBeLessThan(SHOP_DIMENSIONS.width / 2);
    expect(next.z).toBeLessThan(SHOP_DIMENSIONS.length / 2);
  });

  it('blocks walking directly into a counter collider', () => {
    const start = { x: 1.0, z: 1.5 };
    const desired = { x: 1.8, z: 1.5 };
    const next = resolveMovementCollision(start, desired, sampleColliders, SHOP_DIMENSIONS);
    expect(next.x).toBe(start.x);
  });

  it('slides smoothly along the Z axis when moving diagonally into a counter', () => {
    const start = { x: 1.0, z: 1.0 };
    const desired = { x: 1.7, z: 1.8 };
    const next = resolveMovementCollision(start, desired, sampleColliders, SHOP_DIMENSIONS);
    // Blocked on X, allowed to slide along Z
    expect(next.x).toBe(start.x);
    expect(next.z).toBeCloseTo(1.8);
  });
});
