import { describe, expect, it } from 'vitest';
import {
  TOUR_2D_SCENES,
  getTimePhotoFilterStyle,
  getTour2DSceneById,
} from '../src/config/tour2dScenes';
import { localShopRepository } from '../src/data/repository';

const TOUR_ASSET_FILES = import.meta.glob('/public/images/tour2d/*.webp');

describe('2D Spatial Photo Tour Configuration & Assets', () => {
  it('defines 6 cohesive shop scenes with valid hotspots and image files on disk', () => {
    expect(TOUR_2D_SCENES).toHaveLength(6);

    const sceneIds = new Set(TOUR_2D_SCENES.map((s) => s.id));
    const flowerIds = new Set(localShopRepository.getFlowers().map((f) => f.id));

    for (const scene of TOUR_2D_SCENES) {
      expect(getTour2DSceneById(scene.id).id).toBe(scene.id);
      expect(scene.hotspots.length).toBeGreaterThanOrEqual(3);
      expect(scene.morningImg.startsWith('/images/tour2d/')).toBe(true);
      expect(scene.eveningImg.startsWith('/images/tour2d/')).toBe(true);

      const morningKey = `/public${scene.morningImg}`;
      const eveningKey = `/public${scene.eveningImg}`;
      expect(morningKey in TOUR_ASSET_FILES, `Missing asset: ${morningKey}`).toBe(true);
      expect(eveningKey in TOUR_ASSET_FILES, `Missing asset: ${eveningKey}`).toBe(true);

      for (const spot of scene.hotspots) {
        expect(spot.x).toBeGreaterThanOrEqual(0);
        expect(spot.x).toBeLessThanOrEqual(100);
        expect(spot.y).toBeGreaterThanOrEqual(0);
        expect(spot.y).toBeLessThanOrEqual(100);

        if (spot.kind === 'navigate') {
          expect(spot.targetScene).toBeDefined();
          expect(sceneIds.has(spot.targetScene!)).toBe(true);
        }
        if (spot.kind === 'flower') {
          expect(spot.flowerId).toBeDefined();
          expect(flowerIds.has(spot.flowerId!)).toBe(true);
        }
      }
    }
  });

  it('returns golden-hour grading style only for afternoon timeOfDay', () => {
    expect(getTimePhotoFilterStyle('morning')).toEqual({});
    expect(getTimePhotoFilterStyle('evening')).toEqual({});
    expect(getTimePhotoFilterStyle('afternoon').filter).toContain('sepia');
  });
});
