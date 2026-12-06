import { describe, expect, it } from 'vitest';
import { evaluateDeviceCapability } from '../src/engine/deviceTier';

describe('Device capability & 2D fallback detector', () => {
  it('forces 2D fallback when WebGL is unavailable', () => {
    const profile = evaluateDeviceCapability({ hasWebGL: false });
    expect(profile.shouldFallback2d).toBe(true);
    expect(profile.tier).toBe('low');
    expect(profile.fallbackReason).toContain('WebGL');
  });

  it('classifies mid-range mobile devices with capped DPR and 512px shadows', () => {
    const profile = evaluateDeviceCapability({
      hasWebGL: true,
      hardwareConcurrency: 8,
      deviceMemoryGb: 4,
      maxTextureSize: 4096,
      userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A536E) Mobile Zalo',
      screenWidth: 390,
    });
    expect(profile.tier).toBe('mid');
    expect(profile.isMobile).toBe(true);
    expect(profile.isInAppWebView).toBe(true);
    expect(profile.recommendedDpr).toBeLessThanOrEqual(1.25);
    expect(profile.shouldFallback2d).toBe(false);
  });

  it('disables shadows on low-end GPUs with small max texture size', () => {
    const profile = evaluateDeviceCapability({
      hasWebGL: true,
      hardwareConcurrency: 2,
      deviceMemoryGb: 2,
      maxTextureSize: 1024,
      screenWidth: 360,
    });
    expect(profile.tier).toBe('low');
    expect(profile.enableShadows).toBe(false);
    expect(profile.recommendedDpr).toBe(1);
  });

  it('grants high tier on modern desktops', () => {
    const profile = evaluateDeviceCapability({
      hasWebGL: true,
      hardwareConcurrency: 12,
      deviceMemoryGb: 16,
      maxTextureSize: 8192,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0',
      screenWidth: 1920,
    });
    expect(profile.tier).toBe('high');
    expect(profile.enableShadows).toBe(true);
    expect(profile.recommendedDpr).toBe(1.5);
  });
});
