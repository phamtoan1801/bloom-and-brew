import type { ShopDimensions } from '../config/shopDimensions';
import type { ColliderBox, SpatialZone } from '../data/types';
import { isCircleCollidingBox, PLAYER_RADIUS_M, type Vec2 } from './collision';

export const FLOOR2_ELEVATION = 3.6;
export const BALCONY_DEPTH = 1.65;
export const DOORWAY_HALF_WIDTH = 0.96;

export interface StaircaseSpec {
  minX: number;
  maxX: number;
  startZ: number;
  endZ: number;
  height: number;
}

export interface SpatialPlayerState {
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
}

export interface MultiFloorMoveResult {
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
  zone: SpatialZone;
  surface: 'wood' | 'stair' | 'street';
  crossedDoorway: boolean;
}

export function getStaircaseSpec(dims: ShopDimensions): StaircaseSpec {
  return {
    minX: dims.width / 2 - 1.48,
    maxX: dims.width / 2 - 0.22,
    startZ: -0.5,
    endZ: -4.1,
    height: FLOOR2_ELEVATION,
  };
}

export function getStreetColliders(dims: ShopDimensions): ColliderBox[] {
  const L = dims.length;
  const W = dims.width;
  const halfW = W / 2;
  const halfL = L / 2;

  return [
    // Outdoor flower display cart left of entrance
    { id: 'ext_flower_cart', label: 'Xe hoa trước tiệm', x: -halfW + 1.05, z: halfL + 1.25, width: 1.35, depth: 0.78 },
    // Vintage bicycle & A-frame board right of entrance
    { id: 'ext_bike_board', label: 'Xe đạp hoa & Bảng menu', x: 1.65, z: halfL + 1.1, width: 1.15, depth: 0.75 },
    // Sidewalk patio parasol tables on wider sidewalk
    { id: 'ext_patio_left', label: 'Bàn vỉa hè trái', x: -halfW + 1.45, z: halfL + 2.7, width: 1.05, depth: 1.05 },
    { id: 'ext_patio_right', label: 'Bàn vỉa hè phải', x: halfW - 1.25, z: halfL + 2.7, width: 1.05, depth: 1.05 },
    // Neighboring shops left and right (keep player on sidewalk / boulevard corridor)
    { id: 'neighbor_left', label: 'Tiệm Sách Mùa Thu', x: -halfW - 4.8, z: 0, width: 8.8, depth: L + 3.2 },
    { id: 'neighbor_right', label: 'Boulangerie Pháp', x: halfW + 4.8, z: 0, width: 8.8, depth: L + 3.2 },
  ];
}

export function detectSpatialZone(pos: SpatialPlayerState, dims: ShopDimensions): SpatialZone {
  const halfL = dims.length / 2;
  const stairs = getStaircaseSpec(dims);

  if (pos.floor === 2 || pos.y >= FLOOR2_ELEVATION - 0.15) {
    if (pos.z > halfL + 0.05) return 'balcony';
    return 'floor2';
  }
  if (pos.z > halfL + 0.05) return 'street';
  if (
    pos.x >= stairs.minX - 0.15 &&
    pos.x <= stairs.maxX + 0.15 &&
    pos.z <= stairs.startZ + 0.1 &&
    pos.z >= stairs.endZ - 0.1 &&
    pos.y > 0.15
  ) {
    return 'stairs';
  }
  return 'floor1';
}

function getFloor1ArchitecturalColliders(dims: ShopDimensions): ColliderBox[] {
  const halfW = dims.width / 2;
  const halfL = dims.length / 2;
  const wallPanelW = Math.max(0.5, halfW - DOORWAY_HALF_WIDTH);
  const leftPanelX = -DOORWAY_HALF_WIDTH - wallPanelW / 2;
  const rightPanelX = DOORWAY_HALF_WIDTH + wallPanelW / 2;

  return [
    // Solid front storefront bays flanking the open glass doorway
    { id: 'f1_front_left', label: 'Mặt tiền trái', x: leftPanelX, z: halfL, width: wallPanelW, depth: 0.24 },
    { id: 'f1_front_right', label: 'Mặt tiền phải', x: rightPanelX, z: halfL, width: wallPanelW, depth: 0.24 },
    // Side walls (extend from -halfL to +halfL)
    { id: 'f1_wall_left', label: 'Tường trái', x: -halfW, z: 0, width: 0.22, depth: dims.length },
    { id: 'f1_wall_right', label: 'Tường phải', x: halfW, z: 0, width: 0.22, depth: dims.length },
    // Back wall
    { id: 'f1_wall_back', label: 'Tường sau', x: 0, z: -halfL, width: dims.width, depth: 0.22 },
  ];
}

function getFloor2Colliders(dims: ShopDimensions, furnitureF2: ColliderBox[]): ColliderBox[] {
  const halfW = dims.width / 2;
  const halfL = dims.length / 2;
  const stairs = getStaircaseSpec(dims);
  const wallPanelW = Math.max(0.5, halfW - DOORWAY_HALF_WIDTH);
  const leftPanelX = -DOORWAY_HALF_WIDTH - wallPanelW / 2;
  const rightPanelX = DOORWAY_HALF_WIDTH + wallPanelW / 2;

  return [
    ...furnitureF2,
    // Floor 2 front wall bays flanking French balcony doors
    { id: 'f2_front_left', label: 'Tường ban công trái', x: leftPanelX, z: halfL, width: wallPanelW, depth: 0.24 },
    { id: 'f2_front_right', label: 'Tường ban công phải', x: rightPanelX, z: halfL, width: wallPanelW, depth: 0.24 },
    // Stairwell glass safety rail along left side & front of stairwell opening (open at rear landing z < stairs.endZ + 0.15)
    {
      id: 'f2_stair_rail_side',
      label: 'Lan can kính cầu thang',
      x: stairs.minX - 0.04,
      z: (stairs.startZ + stairs.endZ + 0.35) / 2,
      width: 0.1,
      depth: Math.abs(stairs.startZ - (stairs.endZ + 0.35)),
    },
    {
      id: 'f2_stair_rail_front',
      label: 'Chắn đầu cầu thang',
      x: (stairs.minX + stairs.maxX) / 2,
      z: stairs.startZ + 0.04,
      width: stairs.maxX - stairs.minX,
      depth: 0.1,
    },
  ];
}

function clampPositionForFloor(
  pos: Vec2,
  floor: 1 | 2,
  dims: ShopDimensions,
  radius: number,
): Vec2 {
  const halfW = dims.width / 2;
  const halfL = dims.length / 2;

  if (floor === 1) {
    // Allow roaming inside shop OR out onto widened boutique boulevard
    const minX = pos.z > halfL ? -22.0 : -halfW + dims.walkableMargin + radius * 0.4;
    const maxX = pos.z > halfL ? 22.0 : halfW - dims.walkableMargin - radius * 0.4;
    const minZ = -halfL + dims.walkableMargin + radius * 0.4;
    const maxZ = halfL + 15.2;
    return {
      x: Math.max(minX, Math.min(maxX, pos.x)),
      z: Math.max(minZ, Math.min(maxZ, pos.z)),
    };
  }

  // Floor 2: inside shop OR out onto front balcony deck
  const onBalcony = pos.z > halfL;
  const margin = dims.walkableMargin + radius * 0.35;
  const minX = onBalcony ? -halfW + 0.55 : -halfW + margin;
  const maxX = onBalcony ? halfW - 0.55 : halfW - margin;
  const minZ = -halfL + margin;
  const maxZ = halfL + BALCONY_DEPTH - 0.35;
  return {
    x: Math.max(minX, Math.min(maxX, pos.x)),
    z: Math.max(minZ, Math.min(maxZ, pos.z)),
  };
}

function resolveAxisColliders(
  current: Vec2,
  desired: Vec2,
  colliders: ColliderBox[],
  floor: 1 | 2,
  dims: ShopDimensions,
  radius: number,
): Vec2 {
  const target = clampPositionForFloor(desired, floor, dims, radius);
  const totalDx = target.x - current.x;
  const totalDz = target.z - current.z;
  const dist = Math.hypot(totalDx, totalDz);
  const subSteps = Math.max(1, Math.ceil(dist / 0.14));
  const stepDx = totalDx / subSteps;
  const stepDz = totalDz / subSteps;

  let curX = current.x;
  let curZ = current.z;
  let blockedX = false;
  let blockedZ = false;

  for (let s = 1; s <= subSteps; s++) {
    if (!blockedX) {
      const nextCand = clampPositionForFloor({ x: curX + stepDx, z: curZ }, floor, dims, radius);
      let hitX = false;
      for (const box of colliders) {
        if (isCircleCollidingBox(nextCand.x, curZ, radius, box)) {
          hitX = true;
          break;
        }
      }
      if (hitX) {
        blockedX = true;
      } else {
        curX = nextCand.x;
      }
    }

    if (!blockedZ) {
      const nextCand = clampPositionForFloor({ x: curX, z: curZ + stepDz }, floor, dims, radius);
      let hitZ = false;
      for (const box of colliders) {
        if (isCircleCollidingBox(curX, nextCand.z, radius, box)) {
          hitZ = true;
          break;
        }
      }
      if (hitZ) {
        blockedZ = true;
      } else {
        curZ = nextCand.z;
      }
    }

    if (blockedX && blockedZ) break;
  }

  return clampPositionForFloor({ x: curX, z: curZ }, floor, dims, radius);
}

/**
 * Resolves smooth 2-story interior + staircase + balcony + exterior street movement.
 */
export function resolveMultiFloorMovement(
  current: SpatialPlayerState,
  desired: Vec2,
  dims: ShopDimensions,
  floor1Colliders: ColliderBox[],
  floor2Colliders: ColliderBox[],
  streetColliders: ColliderBox[],
  radius = PLAYER_RADIUS_M,
): MultiFloorMoveResult {
  const stairs = getStaircaseSpec(dims);
  const halfL = dims.length / 2;

  const inStairCorridor = (x: number, z: number) =>
    x >= stairs.minX - 0.08 &&
    x <= stairs.maxX + 0.08 &&
    z <= stairs.startZ + 0.15 &&
    z >= stairs.endZ - 0.15;

  let nextFloor: 1 | 2 = current.floor;
  let nextY = current.y;
  let nextX = desired.x;
  let nextZ = desired.z;

  if (current.floor === 1) {
    // Check if climbing stairs or currently mid-stair
    const onStairsNow = current.y > 0.05 || (inStairCorridor(desired.x, desired.z) && desired.z <= stairs.startZ);
    if (onStairsNow && desired.x >= stairs.minX - 0.15 && desired.x <= stairs.maxX + 0.15) {
      // Constrain gently inside stair rails while climbing
      nextX = Math.max(stairs.minX + 0.12, Math.min(stairs.maxX - 0.12, desired.x));
      nextZ = Math.max(stairs.endZ - 0.35, Math.min(stairs.startZ + 0.25, desired.z));
      const t = Math.max(0, Math.min(1, (stairs.startZ - nextZ) / (stairs.startZ - stairs.endZ)));
      nextY = t * FLOOR2_ELEVATION;
      if (nextZ <= stairs.endZ + 0.08) {
        nextFloor = 2;
        nextY = FLOOR2_ELEVATION;
      } else if (nextZ >= stairs.startZ + 0.12) {
        nextFloor = 1;
        nextY = 0;
      }
    } else {
      const f1All = [
        ...floor1Colliders,
        ...getFloor1ArchitecturalColliders(dims),
        ...streetColliders,
      ];
      const resolved = resolveAxisColliders(
        { x: current.x, z: current.z },
        desired,
        f1All,
        1,
        dims,
        radius,
      );
      nextX = resolved.x;
      nextZ = resolved.z;
      nextY = 0;
    }
  } else {
    // Currently on Floor 2 or Balcony
    const enteringStairsFromTop =
      desired.x >= stairs.minX + 0.05 &&
      desired.x <= stairs.maxX - 0.05 &&
      current.z <= stairs.endZ + 0.35 &&
      desired.z > stairs.endZ;

    if (enteringStairsFromTop) {
      nextX = Math.max(stairs.minX + 0.12, Math.min(stairs.maxX - 0.12, desired.x));
      nextZ = desired.z;
      const t = Math.max(0, Math.min(1, (stairs.startZ - nextZ) / (stairs.startZ - stairs.endZ)));
      nextY = t * FLOOR2_ELEVATION;
      if (nextZ > stairs.endZ + 0.2) {
        nextFloor = 1;
      }
    } else {
      const f2All = getFloor2Colliders(dims, floor2Colliders);
      const resolved = resolveAxisColliders(
        { x: current.x, z: current.z },
        desired,
        f2All,
        2,
        dims,
        radius,
      );
      nextX = resolved.x;
      nextZ = resolved.z;
      nextY = FLOOR2_ELEVATION;
    }
  }

  const nextState: SpatialPlayerState = { x: nextX, y: nextY, z: nextZ, floor: nextFloor };
  const zone = detectSpatialZone(nextState, dims);
  const surface: 'wood' | 'stair' | 'street' =
    zone === 'street' ? 'street' : zone === 'stairs' ? 'stair' : 'wood';

  const crossedDoorway =
    current.floor === 1 &&
    nextFloor === 1 &&
    Math.abs(nextX) < DOORWAY_HALF_WIDTH + 0.25 &&
    ((current.z <= halfL && nextZ > halfL) || (current.z > halfL && nextZ <= halfL));

  return {
    ...nextState,
    zone,
    surface,
    crossedDoorway,
  };
}
