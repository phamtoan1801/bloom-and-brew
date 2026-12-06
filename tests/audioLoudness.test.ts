import { describe, expect, it } from 'vitest';
import { AUDIO_BUS_GAINS, computeBusGain } from '../src/services/audioManager';
import { shouldAutoStart3DAudio } from '../src/stores/useAudioStore';

describe('3D audio loudness boost, headroom limiter, and auto-start', () => {
  it('boosts 3D mode bus gains noticeably above 2D mode while keeping zero-mute and finite headroom', () => {
    expect(computeBusGain('bgm', 0.78, '3d')).toBeGreaterThan(
      computeBusGain('bgm', 0.78, '2d'),
    );
    expect(computeBusGain('bgm', 0.78, '3d')).toBeGreaterThanOrEqual(0.65);
    expect(computeBusGain('sfx', 0.88, '3d')).toBeGreaterThanOrEqual(0.85);

    const buses = Object.keys(AUDIO_BUS_GAINS) as Array<keyof typeof AUDIO_BUS_GAINS>;
    for (const bus of buses) {
      expect(computeBusGain(bus, 0, '3d')).toBe(0);
      expect(computeBusGain(bus, 0, '2d')).toBe(0);
      const maxGain = computeBusGain(bus, 1, '3d');
      expect(Number.isFinite(maxGain)).toBe(true);
      expect(maxGain).toBeLessThanOrEqual(1.45);
    }
  });

  it('auto-starts audio on entering 3D only when not already enabled and not explicitly muted by user', () => {
    expect(shouldAutoStart3DAudio({ enabled: false, userMuted: false })).toBe(true);
    expect(shouldAutoStart3DAudio({ enabled: false, userMuted: true })).toBe(false);
    expect(shouldAutoStart3DAudio({ enabled: true, userMuted: false })).toBe(false);
    expect(shouldAutoStart3DAudio({ enabled: true, userMuted: true })).toBe(false);
  });
});
