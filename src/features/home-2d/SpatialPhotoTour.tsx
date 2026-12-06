import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import {
  TOUR_2D_SCENES,
  getTimePhotoFilterStyle,
  getTour2DSceneById,
  type Tour2DHotspot,
  type Tour2DScene,
  type Tour2DSceneId,
} from '../../config/tour2dScenes';
import { audioManager } from '../../services/audioManager';
import { useAudioStore } from '../../stores/useAudioStore';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useQuestStore } from '../../stores/useQuestStore';
import { useSceneStore } from '../../stores/useSceneStore';

interface SpatialPhotoTourProps {
  activeSceneId: Tour2DSceneId;
  onNavigateScene: (sceneId: Tour2DSceneId) => void;
}

interface ZoomTransition {
  outgoing: Tour2DScene;
  originX: number;
  originY: number;
  active: boolean;
}

const PETALS = [
  { left: '12%', delay: '0s', duration: '11s', size: 10 },
  { left: '24%', delay: '2.4s', duration: '13s', size: 8 },
  { left: '38%', delay: '1.1s', duration: '10.5s', size: 9 },
  { left: '51%', delay: '4.2s', duration: '12s', size: 11 },
  { left: '63%', delay: '0.7s', duration: '14s', size: 8 },
  { left: '74%', delay: '3.1s', duration: '11.5s', size: 10 },
  { left: '84%', delay: '5.0s', duration: '12.5s', size: 9 },
  { left: '92%', delay: '1.8s', duration: '13.5s', size: 8 },
] as const;

export function SpatialPhotoTour({
  activeSceneId,
  onNavigateScene,
}: SpatialPhotoTourProps) {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const storeReducedMotion = useGameConfigStore((s) => s.reducedMotion);
  const selectHotspot = useInteractionStore((s) => s.selectHotspot);
  const openPanel = useInteractionStore((s) => s.openPanel);
  const showToast = useInteractionStore((s) => s.showToast);

  const containerRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });
  const [transition, setTransition] = useState<ZoomTransition | null>(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);

  const isReducedMotion = storeReducedMotion || systemReducedMotion;
  const activeScene = getTour2DSceneById(activeSceneId);
  const activeIndex = TOUR_2D_SCENES.findIndex((s) => s.id === activeSceneId);

  // Track OS prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Measure hero viewport so 16:9 stage + percentage hotspots stay pixel-locked
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const stageW = Math.max(rect.width, rect.height * (16 / 9));
      const stageH = Math.max(rect.height, rect.width * (9 / 16));
      setStageSize({ w: stageW, h: stageH });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Preload all 6 scene images for the current time mode so hotspot zoom feels instant
  useEffect(() => {
    for (const scene of TOUR_2D_SCENES) {
      const img = new Image();
      img.src = timeOfDay === 'evening' ? scene.eveningImg : scene.morningImg;
    }
  }, [timeOfDay]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerZoneAudioAndQuests = useCallback(
    (fromScene: Tour2DScene, toScene: Tour2DScene) => {
      useAudioStore.getState().setCurrentZone(toScene.zone);
      audioManager.setZone(toScene.zone);

      const wasStreet = fromScene.zone === 'street';
      const nowIndoor = toScene.zone !== 'street';
      const wentUpstairs =
        (fromScene.zone === 'street' || fromScene.zone === 'floor1' || fromScene.zone === 'stairs') &&
        (toScene.zone === 'floor2' || toScene.zone === 'balcony');
      const wentDownstairs =
        (fromScene.zone === 'floor2' || fromScene.zone === 'balcony') &&
        (toScene.zone === 'floor1' || toScene.zone === 'stairs' || toScene.zone === 'street');

      if ((wasStreet && nowIndoor) || (!wasStreet && toScene.zone === 'street')) {
        audioManager.playDoorBell();
        if (nowIndoor) {
          useQuestStore.getState().completeStep('enter_shop');
        }
      } else if (wentUpstairs || wentDownstairs) {
        audioManager.playFloorSwitch(wentUpstairs);
        if (wentUpstairs && useQuestStore.getState().completeStep('visit_floor2')) {
          showToast('Đã lên không gian Lầu 2 & Ban Công!');
        }
      } else {
        audioManager.playClickPop();
      }
    },
    [showToast],
  );

  const navigateWithZoom = useCallback(
    (targetId: Tour2DSceneId, originX = 50, originY = 50) => {
      if (targetId === activeSceneId) return;
      const fromScene = getTour2DSceneById(activeSceneId);
      const toScene = getTour2DSceneById(targetId);

      triggerZoneAudioAndQuests(fromScene, toScene);

      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

      if (isReducedMotion) {
        setTransition(null);
        onNavigateScene(targetId);
        return;
      }

      setTransition({ outgoing: fromScene, originX, originY, active: false });
      onNavigateScene(targetId);

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setTransition((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      transitionTimerRef.current = window.setTimeout(() => {
        setTransition(null);
      }, 480);
    },
    [activeSceneId, isReducedMotion, onNavigateScene, triggerZoneAudioAndQuests],
  );

  const handleHotspotActivate = (spot: Tour2DHotspot) => {
    if (spot.kind === 'navigate' && spot.targetScene) {
      navigateWithZoom(spot.targetScene, spot.x, spot.y);
      return;
    }

    audioManager.playClickPop();
    if (spot.kind === 'flower' && spot.flowerId) {
      useQuestStore.getState().completeStep('inspect_flower');
      selectHotspot({ kind: 'flower', flowerId: spot.flowerId, titleVi: spot.labelVi });
    } else if (spot.kind === 'bar') {
      useQuestStore.getState().completeStep('order_drink');
      selectHotspot({ kind: 'bar', titleVi: spot.labelVi });
    } else if (spot.kind === 'bouquet') {
      openPanel('bouquet');
    } else if (spot.kind === 'table') {
      selectHotspot({
        kind: 'table',
        instanceId: spot.id,
        titleVi: spot.tableLabel ?? spot.labelVi,
        seats: spot.seats ?? 2,
      });
    }
  };

  // Subtle GPU-accelerated desktop pointer parallax (zero React state churn)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isReducedMotion || e.pointerType !== 'mouse' || !parallaxRef.current || !containerRef.current) {
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    parallaxRef.current.style.transform = `translate3d(${(-nx * 1.1).toFixed(2)}%, ${(-ny * 1.1).toFixed(2)}%, 0) scale(1.03)`;
  };

  const handlePointerLeave = () => {
    if (!parallaxRef.current || isReducedMotion) return;
    parallaxRef.current.style.transform = 'translate3d(0%, 0%, 0) scale(1.03)';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TOUR_2D_SCENES[(activeIndex + 1) % TOUR_2D_SCENES.length];
      navigateWithZoom(next.id, 50, 50);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        TOUR_2D_SCENES[(activeIndex - 1 + TOUR_2D_SCENES.length) % TOUR_2D_SCENES.length];
      navigateWithZoom(prev.id, 50, 50);
    }
  };

  const filterStyle = getTimePhotoFilterStyle(timeOfDay);
  const prevScene =
    TOUR_2D_SCENES[(activeIndex - 1 + TOUR_2D_SCENES.length) % TOUR_2D_SCENES.length];
  const nextScene = TOUR_2D_SCENES[(activeIndex + 1) % TOUR_2D_SCENES.length];

  return (
    <section
      id="tour"
      aria-label="Tham quan không gian Bloom & Brew"
      onKeyDown={handleKeyDown}
      className="relative w-full overflow-hidden bg-[#1F1510]"
    >
      {/* Interactive Full-Bleed Viewport */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex h-[540px] w-full items-center justify-center overflow-hidden sm:h-[660px] lg:h-[min(86dvh,840px)]"
      >
        {/* Parallax wrapper anchored cleanly inside overflow-hidden stage */}
        <div
          ref={parallaxRef}
          style={{
            width: stageSize.w,
            height: stageSize.h,
            transform: isReducedMotion ? 'none' : 'translate3d(0%, 0%, 0) scale(1.03)',
            transition: 'transform 220ms ease-out',
          }}
          className="relative shrink-0 will-change-transform"
        >
          {/* Active Scene Layer (Morning base + smooth Evening lamp-lit crossfade) */}
          <div
            style={filterStyle}
            className={`absolute inset-0 transition-transform duration-500 ease-out ${
              transition && !transition.active ? 'scale-95' : 'scale-100'
            }`}
          >
            <img
              src={activeScene.morningImg}
              alt={activeScene.titleVi}
              className="h-full w-full select-none object-cover"
              draggable={false}
            />
            {activeScene.ambientVideoUrl &&
              !isReducedMotion &&
              timeOfDay !== 'evening' &&
              !transition && (
                <video
                  src={activeScene.ambientVideoUrl}
                  poster={activeScene.morningImg}
                  autoPlay
                  muted
                  loop
                  playsInline
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}
            <img
              src={activeScene.eveningImg}
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${
                timeOfDay === 'evening' ? 'opacity-100' : 'opacity-0'
              }`}
              draggable={false}
            />
          </div>

          {/* Outgoing Scene Layer zooming straight into clicked hotspot origin */}
          {transition && (
            <div
              aria-hidden="true"
              style={{
                ...filterStyle,
                transformOrigin: `${transition.originX}% ${transition.originY}%`,
                transform: transition.active ? 'scale(1.82)' : 'scale(1)',
                opacity: transition.active ? 0 : 1,
                filter: transition.active
                  ? `${filterStyle.filter ?? ''} blur(3px)`.trim()
                  : filterStyle.filter,
                transition:
                  'transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out, filter 420ms ease-out',
              }}
              className="pointer-events-none absolute inset-0 z-10 will-change-transform"
            >
              <img
                src={
                  timeOfDay === 'evening'
                    ? transition.outgoing.eveningImg
                    : transition.outgoing.morningImg
                }
                alt=""
                className="h-full w-full select-none object-cover"
                draggable={false}
              />
            </div>
          )}

          {/* Golden-hour Afternoon Directional Sunbeam & Evening Atmospheric Rim */}
          {timeOfDay === 'afternoon' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 mix-blend-soft-light"
              style={{
                background:
                  'linear-gradient(122deg, rgba(255,196,120,0.42) 0%, rgba(242,158,86,0.22) 48%, rgba(56,30,18,0.24) 100%)',
              }}
            />
          )}
          {timeOfDay === 'evening' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, transparent 52%, rgba(16, 14, 24, 0.34) 100%)',
              }}
            />
          )}

          {/* Interactive White Circular Hotspot Dots (anchored to exact 16:9 image % coordinates) */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {activeScene.hotspots.map((spot) => {
              const showLabelBelow = spot.y < 24;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handleHotspotActivate(spot)}
                  onPointerEnter={() => audioManager.playUiHover()}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-label={`${spot.labelVi}${spot.sublabelVi ? ` — ${spot.sublabelVi}` : ''}`}
                  className="group pointer-events-auto absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B1B14]"
                >
                  {/* Soft pulsing outer halo */}
                  <span className="hotspot-ripple pointer-events-none absolute h-8 w-8 rounded-full border border-white/80" />
                  {/* Crisp translucent outer ring matching Reference 1 */}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-white/25 shadow-[0_2px_14px_rgba(0,0,0,0.45)] backdrop-blur-[2px] transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                    <span className="h-3 w-3 rounded-full bg-white shadow-sm" />
                  </span>

                  {/* Discreet dark frosted tooltip: always softly visible on mobile touch, hover/focus on desktop */}
                  <span
                    className={`pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#2B1B14]/[0.92] px-2.5 py-1 text-left opacity-90 shadow-xl backdrop-blur-md transition-all duration-200 sm:px-3 sm:py-1.5 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 ${
                      showLabelBelow
                        ? 'top-full mt-1.5 sm:translate-y-1 sm:group-hover:translate-y-0'
                        : 'bottom-full mb-1.5 sm:-translate-y-1 sm:group-hover:translate-y-0'
                    }`}
                  >
                    <span className="block text-[11px] font-semibold text-[#FDF8F3] sm:text-xs">
                      {spot.labelVi}
                    </span>
                    {spot.sublabelVi && (
                      <span className="hidden text-[10px] font-medium text-[#EBD7C5] sm:block">
                        {spot.sublabelVi}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gentle ambient falling petals over viewport (paused cleanly under reduced-motion) */}
        {!isReducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {PETALS.map((petal, idx) => (
              <span
                key={idx}
                className="petal-drift absolute -top-6 rounded-full bg-gradient-to-br from-[#F9D6DC] to-[#E69AA8]"
                style={{
                  left: petal.left,
                  width: `${petal.size}px`,
                  height: `${Math.round(petal.size * 0.68)}px`,
                  opacity: timeOfDay === 'evening' ? 0.35 : 0.62,
                  animationDelay: petal.delay,
                  animationDuration: petal.duration,
                }}
              />
            ))}
          </div>
        )}

        {/* Discreet Top-Left Room Breadcrumb & Quick Return to Facade */}
        <div className="pointer-events-none absolute inset-x-4 top-4 z-30 flex items-start justify-between gap-3 sm:inset-x-6 sm:top-5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {activeSceneId !== 'facade' && (
              <button
                type="button"
                onClick={() => navigateWithZoom('facade', 50, 50)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-[#2B1B14]/80 px-4 py-2 text-xs font-semibold text-[#FDF8F3] shadow-lg backdrop-blur-md transition hover:bg-[#2B1B14]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Quay lại Mặt Tiền
              </button>
            )}
            <div className="rounded-full border border-white/25 bg-[#2B1B14]/75 px-3.5 py-2 text-xs text-[#FDF8F3] shadow-md backdrop-blur-md">
              <span className="font-semibold text-[#F6CBD4]">{activeScene.floorLabelVi}</span>
              <span className="mx-1.5 text-white/40">·</span>
              <span className="font-medium">{activeScene.titleVi}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openPanel('bouquet')}
            className="pointer-events-auto hidden min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-[#B84E64]/90 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-[#9E3E52] sm:flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tự cắm bó hoa
          </button>
        </div>

        {/* Quiet Prev / Next Scene Chevrons on Desktop */}
        <button
          type="button"
          onClick={() => navigateWithZoom(prevScene.id, 25, 50)}
          aria-label={`Góc trước: ${prevScene.titleVi}`}
          className="absolute left-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#2B1B14]/65 text-white shadow-md backdrop-blur-md transition hover:bg-[#2B1B14]/90 md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => navigateWithZoom(nextScene.id, 75, 50)}
          aria-label={`Góc tiếp: ${nextScene.titleVi}`}
          className="absolute right-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#2B1B14]/65 text-white shadow-md backdrop-blur-md transition hover:bg-[#2B1B14]/90 md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom 6-Thumbnail Filmstrip & Pagination Dots (Faithful to Reference 1) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3.5 z-30 flex flex-col items-center gap-2 sm:bottom-5">
          <nav
            aria-label="Chọn nhanh góc tham quan"
            className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/35 bg-[#FDF8F3]/80 p-1.5 shadow-xl backdrop-blur-md sm:gap-2 sm:p-2"
          >
            {TOUR_2D_SCENES.map((scene) => {
              const active = scene.id === activeSceneId;
              const thumbSrc = timeOfDay === 'evening' ? scene.eveningImg : scene.morningImg;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => navigateWithZoom(scene.id, 50, 50)}
                  onPointerEnter={() => audioManager.playUiHover()}
                  aria-current={active ? 'true' : undefined}
                  aria-label={scene.titleVi}
                  className={`group relative min-h-[44px] shrink-0 overflow-hidden rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A3228] ${
                    active
                      ? 'ring-2 ring-white shadow-md'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={thumbSrc}
                    alt=""
                    className="h-11 w-16 object-cover sm:h-12 sm:w-20"
                    draggable={false}
                  />
                  <span
                    className={`absolute inset-x-0 bottom-0 px-1 py-0.5 text-center text-[10px] font-semibold tracking-tight transition-colors ${
                      active
                        ? 'bg-[#2B1B14]/80 text-[#FDF8F3]'
                        : 'bg-[#2B1B14]/55 text-white/95'
                    }`}
                  >
                    {scene.shortLabelVi}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Minimal Pagination Dots directly beneath filmstrip */}
          <div className="pointer-events-auto flex items-center gap-1.5" role="tablist" aria-label="Vị trí góc tham quan">
            {TOUR_2D_SCENES.map((scene) => {
              const active = scene.id === activeSceneId;
              return (
                <button
                  key={`dot-${scene.id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={scene.titleVi}
                  onClick={() => navigateWithZoom(scene.id, 50, 50)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center"
                >
                  <span
                    className={`block h-2 rounded-full transition-all duration-200 ${
                      active ? 'w-5 bg-white shadow-sm' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
