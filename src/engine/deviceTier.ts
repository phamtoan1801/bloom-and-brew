export type DeviceTier = 'low' | 'mid' | 'high';

export interface CapabilityInput {
  hasWebGL: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  maxTextureSize?: number;
  userAgent?: string;
  screenWidth?: number;
}

export interface CapabilityProfile {
  tier: DeviceTier;
  shouldFallback2d: boolean;
  fallbackReason: string | null;
  recommendedDpr: number;
  enableShadows: boolean;
  shadowMapSize: number;
  isMobile: boolean;
  isInAppWebView: boolean;
}

export function evaluateDeviceCapability(input: CapabilityInput): CapabilityProfile {
  const ua = (input.userAgent ?? '').toLowerCase();
  const isMobile =
    /android|iphone|ipad|ipod|mobile/i.test(ua) || (input.screenWidth ?? 1280) < 768;
  const isInAppWebView = /zalo|fban|fbav|instagram|tiktok|line\//i.test(ua);

  if (!input.hasWebGL) {
    return {
      tier: 'low',
      shouldFallback2d: true,
      fallbackReason: 'Trình duyệt hiện tại không hỗ trợ WebGL 3D. Đã tự động chuyển sang bản 2D nhẹ.',
      recommendedDpr: 1,
      enableShadows: false,
      shadowMapSize: 512,
      isMobile,
      isInAppWebView,
    };
  }

  const cores = input.hardwareConcurrency ?? 4;
  const mem = input.deviceMemoryGb ?? 4;
  const maxTex = input.maxTextureSize ?? 4096;

  if (maxTex < 2048 || mem <= 2 || cores <= 2) {
    return {
      tier: 'low',
      shouldFallback2d: false,
      fallbackReason: null,
      recommendedDpr: 1,
      enableShadows: false,
      shadowMapSize: 512,
      isMobile,
      isInAppWebView,
    };
  }

  if (isMobile || mem <= 4 || cores <= 4) {
    return {
      tier: 'mid',
      shouldFallback2d: false,
      fallbackReason: null,
      recommendedDpr: 1.25,
      enableShadows: true,
      shadowMapSize: 512,
      isMobile,
      isInAppWebView,
    };
  }

  return {
    tier: 'high',
    shouldFallback2d: false,
    fallbackReason: null,
    recommendedDpr: 1.5,
    enableShadows: true,
    shadowMapSize: 1024,
    isMobile,
    isInAppWebView,
  };
}

export function detectBrowserCapability(): CapabilityProfile {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return evaluateDeviceCapability({ hasWebGL: true });
  }

  let hasWebGL = false;
  let maxTextureSize = 2048;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (gl) {
      hasWebGL = true;
      maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    }
  } catch {
    hasWebGL = false;
  }

  const nav = navigator as Navigator & { deviceMemory?: number };

  return evaluateDeviceCapability({
    hasWebGL,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemoryGb: nav.deviceMemory,
    maxTextureSize,
    userAgent: nav.userAgent,
    screenWidth: window.innerWidth,
  });
}
