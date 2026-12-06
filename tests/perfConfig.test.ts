import { describe, expect, it } from 'vitest';
import { SHOP_CONTACT } from '../src/config/shopDimensions';
import { useGameConfigStore } from '../src/stores/useGameConfigStore';
import { getZoneForWaypointIndex } from '../src/stores/useNavigationStore';
import { useSceneStore } from '../src/stores/useSceneStore';

describe('Tour zone sync and graphics config presets', () => {
  it('maps all 8 tour waypoints to their accurate spatial zone', () => {
    expect(getZoneForWaypointIndex(0)).toBe('street');
    expect(getZoneForWaypointIndex(1)).toBe('floor1');
    expect(getZoneForWaypointIndex(2)).toBe('floor1');
    expect(getZoneForWaypointIndex(3)).toBe('floor1');
    expect(getZoneForWaypointIndex(4)).toBe('stairs');
    expect(getZoneForWaypointIndex(5)).toBe('floor2');
    expect(getZoneForWaypointIndex(6)).toBe('balcony');
    expect(getZoneForWaypointIndex(7)).toBe('street');
  });

  it('configures bloomEnabled and adaptiveDpr across presets and resets cleanly', () => {
    useGameConfigStore.getState().resetDefaults();
    expect(useGameConfigStore.getState().adaptiveDpr).toBe(true);
    expect(useGameConfigStore.getState().bloomEnabled).toBe(true);

    useGameConfigStore.getState().applyQualityPreset('low');
    expect(useGameConfigStore.getState().bloomEnabled).toBe(false);

    useGameConfigStore.getState().applyQualityPreset('mid');
    expect(useGameConfigStore.getState().bloomEnabled).toBe(false);

    useGameConfigStore.getState().applyQualityPreset('ultra');
    expect(useGameConfigStore.getState().bloomEnabled).toBe(true);

    useGameConfigStore.getState().setBloomEnabled(false);
    useGameConfigStore.getState().setAdaptiveDpr(false);
    expect(useGameConfigStore.getState().bloomEnabled).toBe(false);
    expect(useGameConfigStore.getState().adaptiveDpr).toBe(false);

    useGameConfigStore.getState().resetDefaults();
    expect(useGameConfigStore.getState().bloomEnabled).toBe(true);
    expect(useGameConfigStore.getState().adaptiveDpr).toBe(true);
  });

  it('stores personalized shop contact and cycles weather mode cleanly', () => {
    expect(SHOP_CONTACT.founderName).toBe('Đặng Việt Nhơn');
    expect(SHOP_CONTACT.giftFromName).toBe('Lưu Phạm Toàn');
    expect(SHOP_CONTACT.zaloPhone).toBe('0824596459');
    expect(SHOP_CONTACT.address).toContain('24 Trương Văn Thành');
    expect(SHOP_CONTACT.address).toContain('Phường Tăng Nhơn Phú');

    useSceneStore.getState().setWeather('rain');
    expect(useSceneStore.getState().weather).toBe('rain');
    useSceneStore.getState().setWeather('clear');
    expect(useSceneStore.getState().weather).toBe('clear');
    useSceneStore.getState().setWeather('petals');
    expect(useSceneStore.getState().weather).toBe('petals');
  });
});
