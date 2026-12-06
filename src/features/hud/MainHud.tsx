import { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Flower2,
  Footprints,
  Heart,
  Home,
  Moon,
  Palette,
  Pause,
  Play,
  Ruler,
  Settings,
  ShoppingBag,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TimeOfDay } from '../../config/lightingPresets';
import { map3DStateToTour2DScene } from '../../config/sceneSync';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { getWaypointsForLayout } from '../../config/tourWaypoints';
import type { SpatialZone, ViewFloorFilter } from '../../data/types';
import { audioManager } from '../../services/audioManager';
import { useAudioStore } from '../../stores/useAudioStore';
import { useCartStore } from '../../stores/useCartStore';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { QUEST_STEPS, useQuestStore } from '../../stores/useQuestStore';
import { useSceneStore, type WeatherMode } from '../../stores/useSceneStore';

const ZONE_LABELS: Record<SpatialZone, string> = {
  street: 'Ngoài Phố',
  floor1: 'Tầng 1 · Hoa & Order',
  stairs: 'Cầu Thang Lên Lầu 2',
  floor2: 'Lầu 2 · Không Gian Cafe',
  balcony: 'Ban Công Ngắm Phố',
};

export function MainHud() {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const setTimeOfDay = useSceneStore((s) => s.setTimeOfDay);
  const weather = useSceneStore((s) => s.weather);
  const setWeather = useSceneStore((s) => s.setWeather);
  const viewFloor = useSceneStore((s) => s.viewFloor);
  const setViewFloor = useSceneStore((s) => s.setViewFloor);
  const showDimensions = useSceneStore((s) => s.showDimensions);
  const toggleDimensions = useSceneStore((s) => s.toggleDimensions);
  const setRenderMode = useSceneStore((s) => s.setRenderMode);
  const setActiveTour2DSceneId = useSceneStore((s) => s.setActiveTour2DSceneId);

  const navMode = useNavigationStore((s) => s.mode);
  const setNavMode = useNavigationStore((s) => s.setMode);
  const waypointIndex = useNavigationStore((s) => s.waypointIndex);
  const nextWaypoint = useNavigationStore((s) => s.nextWaypoint);
  const prevWaypoint = useNavigationStore((s) => s.prevWaypoint);
  const tourAutoPlay = useNavigationStore((s) => s.tourAutoPlay);
  const setTourAutoPlay = useNavigationStore((s) => s.setTourAutoPlay);
  const clearFocus = useNavigationStore((s) => s.clearFocus);
  const currentZone = useNavigationStore((s) => s.currentZone);
  const teleportToZone = useNavigationStore((s) => s.teleportToZone);
  const isPointerLocked = useNavigationStore((s) => s.isPointerLocked);

  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const activePanel = useInteractionStore((s) => s.activePanel);
  const openPanel = useInteractionStore((s) => s.openPanel);
  const showToast = useInteractionStore((s) => s.showToast);

  const audioEnabled = useAudioStore((s) => s.enabled);
  const masterVolume = useAudioStore((s) => s.masterVolume);
  const bgmVolume = useAudioStore((s) => s.bgmVolume);
  const ambientVolume = useAudioStore((s) => s.ambientVolume);
  const sfxVolume = useAudioStore((s) => s.sfxVolume);
  const uiVolume = useAudioStore((s) => s.uiVolume);
  const musicTrack = useAudioStore((s) => s.musicTrack);
  const setAudioEnabled = useAudioStore((s) => s.setEnabled);
  const setUserMuted = useAudioStore((s) => s.setUserMuted);

  const showPerfHud = useGameConfigStore((s) => s.showPerfHud);

  const questCompleted = useQuestStore((s) => s.completed);
  const completedCount = Object.values(questCompleted).filter(Boolean).length;
  const cartItemsCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const cartHasTable = useCartStore((s) => s.tableBooking !== null);
  const cartBadgeCount = cartItemsCount + (cartHasTable ? 1 : 0);

  const [questOpen, setQuestOpen] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [perfStats, setPerfStats] = useState(window.__BLOOM_STATS__ ?? null);

  useEffect(() => {
    if (!showPerfHud) return;
    const id = window.setInterval(() => {
      if (window.__BLOOM_STATS__) setPerfStats({ ...window.__BLOOM_STATS__ });
    }, 500);
    return () => window.clearInterval(id);
  }, [showPerfHud]);

  const waypoints = getWaypointsForLayout(activeLayout);
  const currentWaypoint = waypoints[waypointIndex] ?? waypoints[0];
  const dims = getEffectiveShopDimensions(activeLayout);
  const area = Math.round(dims.width * dims.length);

  const handleTimeChange = (t: TimeOfDay) => {
    setTimeOfDay(t);
    audioManager.setTimeOfDay(t);
    audioManager.playClickPop();
  };

  const handleCycleWeather = () => {
    const order: WeatherMode[] = ['clear', 'petals', 'rain'];
    const next = order[(order.indexOf(weather) + 1) % order.length];
    setWeather(next);
    audioManager.setWeather(next);
    audioManager.playClickPop();
    const label = next === 'clear' ? 'Nắng đẹp' : next === 'petals' ? 'Hoa rơi nhẹ' : 'Mưa nhẹ ngoài phố';
    showToast(`🌤️ Thời tiết: ${label}`);
  };

  const handleToggleAudio = () => {
    if (audioEnabled) {
      audioManager.stop();
      setAudioEnabled(false);
      setUserMuted(true);
    } else {
      audioManager.setAudioMode('3d');
      audioManager.start(bgmVolume, ambientVolume, masterVolume, sfxVolume, uiVolume);
      audioManager.setMusicTrack(musicTrack);
      setAudioEnabled(true);
      setUserMuted(false);
    }
  };

  const handleJump = (target: 'street' | 'floor1' | 'floor2' | 'balcony') => {
    const goingUp = target === 'floor2' || target === 'balcony';
    teleportToZone(target, activeLayout);
    useAudioStore.getState().setCurrentZone(target);
    audioManager.setZone(target);
    if (target === 'floor1') {
      audioManager.playDoorBell();
      useQuestStore.getState().completeStep('enter_shop');
    } else {
      audioManager.playFloorSwitch(goingUp);
    }
    if (goingUp && useQuestStore.getState().completeStep('visit_floor2')) {
      showToast('✨ Đã lên Lầu 2 ngắm không gian Cafe & Ban công!');
    }
  };

  if (photoMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-start justify-end p-3 sm:p-4">
        <button
          type="button"
          onClick={() => {
            audioManager.playClickPop();
            setPhotoMode(false);
          }}
          className="safe-top pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/60 bg-[#4A3228]/85 px-3.5 py-2 text-xs font-semibold text-[#FDF8F3] shadow-lg backdrop-blur-md transition hover:bg-[#3A251D]"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Hiện HUD
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Subtle Center Crosshair during Pointer Lock FPS mode */}
      {navMode === 'free' && isPointerLocked && activePanel === 'none' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="h-2 w-2 rounded-full border border-white/85 bg-white/40 shadow-[0_0_6px_rgba(0,0,0,0.45)]" />
        </div>
      )}
      {/* Top Bar */}
      <div className="safe-top flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
        {/* Top-Left: Brand + Zone + Quick Floor Jumps */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6D7C8]/80 bg-[#FDF8F3]/95 px-2.5 py-1.5 shadow-md backdrop-blur-md sm:justify-start sm:px-3 sm:py-2">
            <div className="flex items-center gap-2">
              <img
                src="/images/brand/logo-main.jpg"
                alt="Bloom & Brew Logo"
                className="h-7 w-7 rounded-xl border border-[#E6D7C8] bg-white object-cover shadow-sm sm:h-8 sm:w-8"
              />
              <div className="leading-tight">
                <div className="font-serif text-xs font-bold text-[#4A3228] sm:text-sm">
                  Bloom &amp; Brew
                </div>
                <div className="text-[10px] font-medium text-[#7C5F50]">
                  {ZONE_LABELS[currentZone]} · {area}m²×2
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerEnter={() => audioManager.playUiHover()}
                onClick={() => {
                  const targetScene = map3DStateToTour2DScene(currentZone, waypointIndex, navMode);
                  setActiveTour2DSceneId(targetScene);
                  audioManager.setAudioMode('2d');
                  audioManager.playClickPop();
                  setRenderMode('2d');
                }}
                title="Quay lại Trang chủ 2D"
                className="flex h-7 items-center gap-1 rounded-xl border border-[#DFD0C0] bg-white/90 px-2.5 text-[11px] font-semibold text-[#5C4033] transition hover:bg-[#F5EADF]"
              >
                <Home className="h-3 w-3" />
                <span>Trang chủ</span>
              </button>
              <button
                type="button"
                onPointerEnter={() => audioManager.playUiHover()}
                onClick={() => {
                  toggleDimensions();
                  audioManager.playClickPop();
                }}
                title="Bật/tắt thước đo theo mét"
                className={`flex h-7 items-center gap-1 rounded-xl border px-2 text-[11px] font-semibold transition sm:hidden ${
                  showDimensions
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-[#DFD0C0] bg-white/90 text-[#5C4033]'
                }`}
              >
                <Ruler className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Floor & Street Quick-Teleport Bar */}
          <div className="flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto whitespace-nowrap rounded-xl border border-[#E6D7C8]/80 bg-[#FDF8F3]/95 p-1 shadow-sm backdrop-blur-md">
            {(
              [
                { id: 'street', short: 'Phố', full: 'Phố' },
                { id: 'floor1', short: 'Tầng 1', full: 'Tầng 1 (Hoa)' },
                { id: 'floor2', short: 'Lầu 2', full: 'Lầu 2 (Cafe)' },
                { id: 'balcony', short: 'Ban Công', full: 'Ban Công' },
              ] as const
            ).map((btn) => {
              const active = navMode === 'free' && currentZone === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onPointerEnter={() => audioManager.playUiHover()}
                  onClick={() => handleJump(btn.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#C95F73] text-white shadow-sm'
                      : 'text-[#5A3F32] hover:bg-[#EFE4D8]'
                  }`}
                >
                  <span className="2xl:hidden">{btn.short}</span>
                  <span className="hidden 2xl:inline">{btn.full}</span>
                </button>
              );
            })}

            {navMode === 'overview' && (
              <>
                <span className="mx-0.5 h-3.5 w-px bg-[#DFD0C0]" />
                {(
                  [
                    { id: 'all', label: 'Nguyên mái' },
                    { id: 'floor2', label: 'Cắt mái (L2)' },
                    { id: 'floor1', label: 'Cắt tầng (T1)' },
                  ] as Array<{ id: ViewFloorFilter; label: string }>
                ).map((vf) => (
                  <button
                    key={vf.id}
                    type="button"
                    onClick={() => {
                      audioManager.playClickPop();
                      setViewFloor(vf.id);
                    }}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                      viewFloor === vf.id
                        ? 'bg-[#4A3228] text-white'
                        : 'text-[#5A3F32] hover:bg-[#EFE4D8]'
                    }`}
                  >
                    {vf.label}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Top-Right Controls: hidden cleanly when side drawer is open to prevent overlap */}
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-between gap-1 whitespace-nowrap sm:flex-nowrap sm:justify-end ${
            activePanel === 'style' || activePanel === 'inspector' || activePanel === 'cart' ? 'hidden' : ''
          }`}
        >
          {showPerfHud && perfStats && (
            <div className="hidden items-center gap-2 rounded-2xl border border-white/60 bg-[#2A1B14]/90 px-3 py-1.5 text-[11px] font-semibold tabular-nums text-[#FDF8F3] shadow-md backdrop-blur lg:flex">
              <span className="text-emerald-300">{perfStats.fps} FPS</span>
              <span>· {perfStats.drawCalls} calls</span>
              <span>· {Math.round(perfStats.triangles / 1000)}k tri</span>
            </div>
          )}

          {/* Quest Tracker Pill (responsive for both mobile & desktop) */}
          <div className="relative">
            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={() => {
                audioManager.playClickPop();
                setQuestOpen((o) => !o);
              }}
              aria-label="Hành trình hẹn hò"
              className="flex h-9 items-center gap-1.5 rounded-2xl border border-[#EDD0D6] bg-[#FDF8F3]/95 px-2.5 text-xs font-bold text-[#8E3A4D] shadow-md backdrop-blur-md transition hover:bg-white sm:px-3"
            >
              <Heart className="h-3.5 w-3.5 fill-[#C95F73] text-[#C95F73]" />
              <span className="hidden 2xl:inline">Hành Trình</span>
              <span className="rounded-full bg-[#FCE6EB] px-1.5 py-0.5 text-[11px] tabular-nums text-[#8E3A4D]">
                {completedCount}/{QUEST_STEPS.length}
              </span>
            </button>

            {questOpen && (
              <div className="fixed left-1/2 top-28 z-40 w-[min(19rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-[#E6D7C8] bg-[#FDF8F3]/95 p-3.5 shadow-xl backdrop-blur-md sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-72 sm:translate-x-0">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#4A3228]">
                  <span>5 Khoảnh Khắc Tại Bloom &amp; Brew</span>
                  <button
                    type="button"
                    onClick={() => setQuestOpen(false)}
                    className="rounded-lg px-1.5 py-0.5 text-[11px] text-[#7C5F50] hover:bg-[#EFE4D8]"
                  >
                    Đóng
                  </button>
                </div>
                <div className="space-y-2">
                  {QUEST_STEPS.map((st) => {
                    const done = questCompleted[st.id];
                    return (
                      <div key={st.id} className="flex items-start gap-2 text-xs">
                        {done ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3B5E40]" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#C8B29F]" />
                        )}
                        <div>
                          <div
                            className={`font-semibold ${
                              done ? 'text-[#3B5E40] line-through' : 'text-[#4A3228]'
                            }`}
                          >
                            {st.titleVi}
                          </div>
                          <div className="text-[10px] text-[#7C5F50]">{st.hintVi}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Time of Day */}
          <div className="flex h-9 items-center rounded-2xl border border-[#E6D7C8]/80 bg-[#FDF8F3]/95 p-1 shadow-md backdrop-blur-md">
            {(
              [
                { id: 'morning', label: 'Sáng', Icon: Sun },
                { id: 'afternoon', label: 'Chiều', Icon: Sunset },
                { id: 'evening', label: 'Tối', Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = timeOfDay === id;
              return (
                <button
                  key={id}
                  type="button"
                  onPointerEnter={() => audioManager.playUiHover()}
                  onClick={() => handleTimeChange(id)}
                  aria-label={label}
                  className={`flex h-7 items-center gap-1 rounded-xl px-2 text-xs font-semibold transition sm:px-2.5 ${
                    active
                      ? 'bg-[#4A3228] text-[#FDF8F3] shadow-sm'
                      : 'text-[#5A3F32] hover:bg-[#EFE4D8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={handleCycleWeather}
              title="Đổi thời tiết: Nắng đẹp / Hoa rơi / Mưa nhẹ"
              aria-label="Đổi thời tiết"
              className={`flex h-9 items-center gap-1 rounded-2xl border px-2 text-xs font-semibold shadow-md backdrop-blur-md transition ${
                weather === 'rain'
                  ? 'border-sky-300 bg-sky-700 text-white'
                  : 'border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] hover:bg-white'
              }`}
            >
              {weather === 'rain' ? (
                <CloudRain className="h-3.5 w-3.5" />
              ) : weather === 'petals' ? (
                <Flower2 className="h-3.5 w-3.5 text-[#C95F73]" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span className="hidden 2xl:inline">
                {weather === 'rain' ? 'Mưa' : weather === 'petals' ? 'Hoa' : 'Nắng'}
              </span>
            </button>

            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={() => {
                toggleDimensions();
                audioManager.playClickPop();
              }}
              title="Bật/tắt thước đo theo mét"
              className={`hidden h-9 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold shadow-md backdrop-blur-md transition sm:flex ${
                showDimensions
                  ? 'border-amber-600 bg-amber-600 text-white'
                  : 'border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] hover:bg-white'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Đo mét</span>
            </button>

            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={() => {
                audioManager.playClickPop();
                setPhotoMode(true);
              }}
              title="Ẩn giao diện để ngắm cảnh / chụp ảnh"
              aria-label="Chế độ ngắm cảnh"
              className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] shadow-md backdrop-blur-md transition hover:bg-white"
            >
              <Camera className="h-4 w-4" />
            </button>

            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={handleToggleAudio}
              title={audioEnabled ? 'Tắt âm thanh' : 'Bật nhạc nền & âm thanh không gian'}
              aria-label={audioEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className={`flex h-9 w-9 items-center justify-center rounded-2xl border shadow-md backdrop-blur-md transition ${
                audioEnabled
                  ? 'border-[#7A9E7E] bg-[#7A9E7E] text-white'
                  : 'border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] hover:bg-white'
              }`}
            >
              {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={() => {
                audioManager.playPanelToggle(activePanel !== 'cart');
                openPanel('cart');
              }}
              title="Giỏ đặt hoa, đồ uống & bàn"
              aria-label="Giỏ hàng"
              className={`relative flex h-9 items-center gap-1 rounded-2xl border px-2.5 text-xs font-semibold shadow-md backdrop-blur-md transition ${
                activePanel === 'cart'
                  ? 'border-[#B84E64] bg-[#B84E64] text-white'
                  : 'border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] hover:bg-white'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              {cartBadgeCount > 0 && (
                <span className="rounded-full bg-[#B84E64] px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-white">
                  {cartBadgeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onPointerEnter={() => audioManager.playUiHover()}
              onClick={() => {
                audioManager.playPanelToggle(activePanel !== 'settings');
                openPanel('settings');
              }}
              title="Cài đặt đồ họa, âm thanh & điều khiển"
              aria-label="Cài đặt"
              className={`flex h-9 items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold shadow-md backdrop-blur-md transition sm:px-3 ${
                activePanel === 'settings'
                  ? 'border-[#4A3228] bg-[#4A3228] text-white'
                  : 'border-[#E6D7C8]/80 bg-[#FDF8F3]/95 text-[#4A3228] hover:bg-white'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span className="hidden md:inline">Cài đặt</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Dock */}
      <div className="safe-bottom flex flex-col items-center gap-2">
        {navMode === 'tour' && activePanel === 'none' && (
          <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-[#E6D7C8]/80 bg-[#FDF8F3]/95 px-3 py-2 shadow-lg backdrop-blur-md sm:px-3.5 sm:py-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={prevWaypoint}
                aria-label="Điểm trước"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="rounded-full bg-[#F4D4D4] px-2 py-0.5 text-[10px] font-bold text-[#8E3A4D]">
                    {waypointIndex + 1}/{waypoints.length}
                  </span>
                  <h2 className="truncate text-xs font-bold text-[#4A3228] sm:text-sm">
                    {currentWaypoint.titleVi}
                  </h2>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#6D5245]">
                  {currentWaypoint.descriptionVi}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTourAutoPlay(!tourAutoPlay)}
                  title={tourAutoPlay ? 'Tạm dừng tự chạy' : 'Tự động dẫn tour'}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                    tourAutoPlay
                      ? 'bg-[#4A3228] text-[#FDF8F3]'
                      : 'bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]'
                  }`}
                >
                  {tourAutoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={nextWaypoint}
                  aria-label="Điểm tiếp theo"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {navMode === 'free' && activePanel === 'none' && (
          <div className="pointer-events-none hidden rounded-full bg-[#4A3228]/85 px-3.5 py-1 text-[11px] font-medium text-[#FDF8F3] backdrop-blur sm:block">
            {isPointerLocked ? (
              <>
                <strong>Di chuyển chuột</strong> xoay góc nhìn · <strong>W A S D</strong> đi bộ (<strong>Shift</strong> chạy) · <strong>Alt</strong> hiện chuột · <strong>Esc</strong> thoát 3D
              </>
            ) : (
              <>
                <strong>Nhấp vào màn hình 3D</strong> để xoay chuột tự do · <strong>W A S D</strong> đi bộ · <strong>Alt</strong> hiện chuột · <strong>Esc</strong> về Trang chủ 2D
              </>
            )}
          </div>
        )}

        {navMode === 'focus' && (
          <button
            type="button"
            onClick={clearFocus}
            className="pointer-events-auto rounded-full bg-[#4A3228] px-4 py-1.5 text-xs font-semibold text-[#FDF8F3] shadow-lg hover:bg-[#3A251D]"
          >
            ← Thoát góc chụp ảnh
          </button>
        )}

        {/* Primary Action Pill Bar */}
        <div className="pointer-events-auto flex max-w-full items-center justify-center gap-0.5 rounded-2xl border border-[#E6D7C8] bg-[#FDF8F3]/95 p-1 shadow-xl backdrop-blur-md sm:gap-1 sm:p-1.5">
          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playClickPop();
              setNavMode('tour');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              navMode === 'tour'
                ? 'bg-[#4A3228] text-[#FDF8F3]'
                : 'text-[#4A3228] hover:bg-[#EFE4D8]'
            }`}
          >
            <Compass className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">Tour</span>
            <span className="hidden sm:inline">Tour dẫn</span>
          </button>

          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playClickPop();
              setNavMode('free');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              navMode === 'free'
                ? 'bg-[#4A3228] text-[#FDF8F3]'
                : 'text-[#4A3228] hover:bg-[#EFE4D8]'
            }`}
          >
            <Footprints className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">Đi bộ</span>
            <span className="hidden sm:inline">Đi tự do</span>
          </button>

          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playClickPop();
              setViewFloor('all');
              setNavMode('overview');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              navMode === 'overview'
                ? 'bg-[#4A3228] text-[#FDF8F3]'
                : 'text-[#4A3228] hover:bg-[#EFE4D8]'
            }`}
          >
            <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">360°</span>
            <span className="hidden sm:inline">Tổng thể</span>
          </button>

          <div className="mx-0.5 h-4 w-px bg-[#DFD0C0] sm:h-5" />

          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playPanelToggle(activePanel !== 'style');
              openPanel('style');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              activePanel === 'style'
                ? 'bg-[#C87D55] text-white'
                : 'text-[#4A3228] hover:bg-[#EFE4D8]'
            }`}
          >
            <Palette className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">Layout</span>
            <span className="hidden sm:inline">Mặt bằng ({area}m²×2)</span>
          </button>

          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playPanelToggle(activePanel !== 'brand');
              openPanel('brand');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              activePanel === 'brand'
                ? 'bg-[#7A9E7E] text-white'
                : 'bg-[#EBF3EC] text-[#3B5E40] hover:bg-[#DCE9DE]'
            }`}
          >
            <Award className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Thương hiệu</span>
            <span className="sm:hidden">Brand</span>
          </button>

          <button
            type="button"
            onPointerEnter={() => audioManager.playUiHover()}
            onClick={() => {
              audioManager.playPanelToggle(activePanel !== 'bouquet');
              openPanel('bouquet');
            }}
            className={`flex shrink-0 items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] font-semibold transition sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs ${
              activePanel === 'bouquet'
                ? 'bg-[#C95F73] text-white'
                : 'bg-[#F6DADD] text-[#8E3A4D] hover:bg-[#F0C5CA]'
            }`}
          >
            <Flower2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">Cắm hoa</span>
            <span className="hidden sm:inline">Tự cắm hoa</span>
          </button>
        </div>
      </div>
    </div>
  );
}
