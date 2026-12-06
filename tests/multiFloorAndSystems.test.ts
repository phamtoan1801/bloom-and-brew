import { describe, expect, it } from 'vitest';
import { getEffectiveShopDimensions } from '../src/config/shopDimensions';
import { localShopRepository } from '../src/data/repository';
import {
  FLOOR2_ELEVATION,
  getStaircaseSpec,
  getStreetColliders,
  resolveMultiFloorMovement,
} from '../src/engine/spatialNavigation';
import { useGameConfigStore } from '../src/stores/useGameConfigStore';
import { useQuestStore } from '../src/stores/useQuestStore';

describe('Multi-floor spatial navigation engine', () => {
  const layoutA = localShopRepository.getLayoutById('layout_a');
  const dims = getEffectiveShopDimensions(layoutA);
  const f1Colliders = localShopRepository.computeLayoutColliders('layout_a', 1);
  const f2Colliders = localShopRepository.computeLayoutColliders('layout_a', 2);
  const streetColliders = getStreetColliders(dims);
  const stairs = getStaircaseSpec(dims);

  it('allows walking out the front doorway from Floor 1 onto the street and detects doorway crossing', () => {
    const start = { x: 0, y: 0, z: dims.length / 2 - 0.25, floor: 1 as const };
    const desired = { x: 0, z: dims.length / 2 + 0.45 };

    const res = resolveMultiFloorMovement(start, desired, dims, f1Colliders, f2Colliders, streetColliders);
    expect(res.z).toBeGreaterThan(dims.length / 2);
    expect(res.zone).toBe('street');
    expect(res.surface).toBe('street');
    expect(res.crossedDoorway).toBe(true);
  });

  it('blocks walking through solid storefront walls beside the doorway', () => {
    const start = { x: -2.2, y: 0, z: dims.length / 2 - 0.4, floor: 1 as const };
    const desired = { x: -2.2, z: dims.length / 2 + 0.5 };

    const res = resolveMultiFloorMovement(start, desired, dims, f1Colliders, f2Colliders, streetColliders);
    expect(res.z).toBeLessThan(dims.length / 2);
    expect(res.crossedDoorway).toBe(false);
  });

  it('elevates smoothly from y=0 to FLOOR2_ELEVATION along the staircase and transitions to floor 2', () => {
    const midZ = (stairs.startZ + stairs.endZ) / 2;
    const stairX = (stairs.minX + stairs.maxX) / 2;

    const midStep = resolveMultiFloorMovement(
      { x: stairX, y: 0, z: stairs.startZ + 0.2, floor: 1 },
      { x: stairX, z: midZ },
      dims,
      f1Colliders,
      f2Colliders,
      streetColliders,
    );
    expect(midStep.y).toBeGreaterThan(1.0);
    expect(midStep.y).toBeLessThan(FLOOR2_ELEVATION);
    expect(midStep.zone).toBe('stairs');
    expect(midStep.surface).toBe('stair');

    const topStep = resolveMultiFloorMovement(
      { x: stairX, y: midStep.y, z: midZ, floor: 1 },
      { x: stairX, z: stairs.endZ - 0.3 },
      dims,
      f1Colliders,
      f2Colliders,
      streetColliders,
    );
    expect(topStep.y).toBeCloseTo(FLOOR2_ELEVATION, 2);
    expect(topStep.floor).toBe(2);
    expect(topStep.zone).toBe('floor2');
  });

  it('allows walking onto the 2nd-floor front balcony and prevents falling into the stairwell', () => {
    const balconyStep = resolveMultiFloorMovement(
      { x: 0, y: FLOOR2_ELEVATION, z: dims.length / 2 - 0.3, floor: 2 },
      { x: 0, z: dims.length / 2 + 0.9 },
      dims,
      f1Colliders,
      f2Colliders,
      streetColliders,
    );
    expect(balconyStep.z).toBeGreaterThan(dims.length / 2);
    expect(balconyStep.y).toBeCloseTo(FLOOR2_ELEVATION, 2);
    expect(balconyStep.zone).toBe('balcony');

    // Trying to step sideways across the stairwell guardrail from Floor 2 is blocked
    const guardStart = { x: stairs.minX - 0.45, y: FLOOR2_ELEVATION, z: (stairs.startZ + stairs.endZ) / 2, floor: 2 as const };
    const guardAttempt = resolveMultiFloorMovement(
      guardStart,
      { x: stairs.minX + 0.3, z: guardStart.z },
      dims,
      f1Colliders,
      f2Colliders,
      streetColliders,
    );
    expect(guardAttempt.x).toBeLessThan(stairs.minX);

    // Verify widened exterior boulevard allows roaming past z = halfL + 13
    const streetRoam = resolveMultiFloorMovement(
      { x: 0, y: 0, z: dims.length / 2 + 6.0, floor: 1 },
      { x: 18, z: dims.length / 2 + 14.0 },
      dims,
      f1Colliders,
      f2Colliders,
      streetColliders,
    );
    expect(streetRoam.x).toBeGreaterThan(16);
    expect(streetRoam.z).toBeGreaterThan(dims.length / 2 + 12);
  });
});

describe('2-story layouts, game config presets, and cozy quest store', () => {
  it('assigns both Floor 1 (flower & order bar) and Floor 2 (cafe lounge) items in every layout', () => {
    const layouts = localShopRepository.getLayouts();
    expect(layouts.length).toBe(4);

    for (const layout of layouts) {
      const allColliders = localShopRepository.computeLayoutColliders(layout.id);
      const f1 = localShopRepository.computeLayoutColliders(layout.id, 1);
      const f2 = localShopRepository.computeLayoutColliders(layout.id, 2);

      expect(allColliders.length).toBe(layout.items.length);
      expect(f1.length).toBeGreaterThanOrEqual(4);
      expect(f2.length).toBeGreaterThanOrEqual(4);
      expect(f1.length + f2.length).toBe(layout.items.length);
    }
  });

  it('applies graphics quality presets cleanly and tracks 5-step quest milestones', () => {
    useGameConfigStore.getState().applyQualityPreset('ultra');
    expect(useGameConfigStore.getState().qualityPreset).toBe('ultra');
    expect(useGameConfigStore.getState().dprCap).toBeGreaterThanOrEqual(1.75);
    expect(useGameConfigStore.getState().vfxEnabled).toBe(true);

    useGameConfigStore.getState().applyQualityPreset('low');
    expect(useGameConfigStore.getState().shadowsEnabled).toBe(false);

    // Reset and verify capability-based auto-tier initializes mid for mobile and low for weak devices
    useGameConfigStore.getState().resetDefaults();
    useGameConfigStore.getState().initFromCapability('high', true);
    expect(useGameConfigStore.getState().qualityPreset).toBe('mid');
    expect(useGameConfigStore.getState().dprCap).toBe(1.25);

    useGameConfigStore.getState().resetDefaults();
    useGameConfigStore.getState().initFromCapability('low', true);
    expect(useGameConfigStore.getState().qualityPreset).toBe('low');
    expect(useGameConfigStore.getState().shadowsEnabled).toBe(false);

    useQuestStore.getState().resetQuest();
    expect(useQuestStore.getState().completedCount()).toBe(0);
    useQuestStore.getState().completeStep('enter_shop');
    useQuestStore.getState().completeStep('inspect_flower');
    useQuestStore.getState().completeStep('order_drink');
    useQuestStore.getState().completeStep('visit_floor2');
    useQuestStore.getState().completeStep('craft_bouquet');
    expect(useQuestStore.getState().completedCount()).toBe(5);
    expect(useQuestStore.getState().isAllCompleted()).toBe(true);
  });
});
