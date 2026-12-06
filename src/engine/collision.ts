import type { ShopDimensions } from '../config/shopDimensions';
import type { ColliderBox } from '../data/types';

export interface Vec2 {
  x: number;
  z: number;
}

export const MAX_MOVEMENT_DELTA_SEC = 0.05;
export const PLAYER_RADIUS_M = 0.28;

export function clampDelta(deltaSec: number): number {
  if (!Number.isFinite(deltaSec) || deltaSec < 0) return 0;
  return Math.min(deltaSec, MAX_MOVEMENT_DELTA_SEC);
}

export function isCircleCollidingBox(
  cx: number,
  cz: number,
  radius: number,
  box: ColliderBox,
): boolean {
  const halfW = box.width / 2;
  const halfD = box.depth / 2;
  const closestX = Math.max(box.x - halfW, Math.min(cx, box.x + halfW));
  const closestZ = Math.max(box.z - halfD, Math.min(cz, box.z + halfD));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

function clampToShopBounds(
  pos: Vec2,
  dims: ShopDimensions,
  radius = PLAYER_RADIUS_M,
): Vec2 {
  const halfW = dims.width / 2 - dims.walkableMargin - radius * 0.5;
  const halfL = dims.length / 2 - dims.walkableMargin - radius * 0.5;
  return {
    x: Math.max(-halfW, Math.min(halfW, pos.x)),
    z: Math.max(-halfL, Math.min(halfL, pos.z)),
  };
}

/**
 * Resolves 2D player movement against shop outer walls and furniture AABB colliders.
 * Uses axis-separated resolution (X then Z) so the player slides smoothly along walls and counters.
 */
export function resolveMovementCollision(
  current: Vec2,
  desired: Vec2,
  colliders: ColliderBox[],
  dims: ShopDimensions,
  radius = PLAYER_RADIUS_M,
): Vec2 {
  const bounded = clampToShopBounds(desired, dims, radius);

  // Try X axis movement first
  let resolvedX = bounded.x;
  for (const box of colliders) {
    if (isCircleCollidingBox(resolvedX, current.z, radius, box)) {
      resolvedX = current.x;
      break;
    }
  }

  // Then try Z axis movement using resolvedX
  let resolvedZ = bounded.z;
  for (const box of colliders) {
    if (isCircleCollidingBox(resolvedX, resolvedZ, radius, box)) {
      resolvedZ = current.z;
      break;
    }
  }

  // Final safety push-out if spawned/layout-switched inside an obstacle
  let finalPos: Vec2 = { x: resolvedX, z: resolvedZ };
  for (const box of colliders) {
    if (isCircleCollidingBox(finalPos.x, finalPos.z, radius, box)) {
      const dx = finalPos.x - box.x;
      const dz = finalPos.z - box.z;
      const overlapX = box.width / 2 + radius - Math.abs(dx);
      const overlapZ = box.depth / 2 + radius - Math.abs(dz);
      if (overlapX < overlapZ) {
        finalPos.x += dx >= 0 ? overlapX + 0.02 : -(overlapX + 0.02);
      } else {
        finalPos.z += dz >= 0 ? overlapZ + 0.02 : -(overlapZ + 0.02);
      }
      finalPos = clampToShopBounds(finalPos, dims, radius);
    }
  }

  return finalPos;
}
