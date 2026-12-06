import { useState } from 'react';
import {
  ArrowUpRight,
  Box,
  Clock,
  Coffee,
  Flower2,
  Map,
  MapPin,
  Moon,
  Palette,
  Phone,
  Plus,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { TimeOfDay } from '../../config/lightingPresets';
import { mapTour2DTo3DWaypoint } from '../../config/sceneSync';
import { SHOP_CONTACT } from '../../config/shopDimensions';
import { getTimePhotoFilterStyle, type Tour2DSceneId } from '../../config/tour2dScenes';
import { formatVnd, localShopRepository } from '../../data/repository';
import type { MenuCategory } from '../../data/types';
import { audioManager } from '../../services/audioManager';
import { shouldAutoStart3DAudio, useAudioStore } from '../../stores/useAudioStore';
import { useCartStore } from '../../stores/useCartStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useQuestStore } from '../../stores/useQuestStore';
import { useSceneStore } from '../../stores/useSceneStore';
import { FloorplanModal } from './FloorplanModal';
import { SpatialPhotoTour } from './SpatialPhotoTour';

type MenuFilter = 'all' | MenuCategory;
type FlowerFilter = 'all' | 'under350' | 'mid350to500' | 'romance' | 'opening';

const TIME_OPTIONS: Array<{
  id: TimeOfDay;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'morning', label: 'Sáng', Icon: Sun },
  { id: 'afternoon', label: 'Chiều', Icon: Sunset },
  { id: 'evening', label: 'Tối', Icon: Moon },
];

const MENU_FILTERS: Array<{ id: MenuFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'coffee', label: 'Cà phê' },
  { id: 'tea', label: 'Trà hoa' },
  { id: 'pastry', label: 'Bánh ngọt' },
];

const FLOWER_FILTERS: Array<{ id: FlowerFilter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'under350', label: 'Dưới 350k' },
  { id: 'mid350to500', label: '350k – 500k' },
  { id: 'romance', label: 'Hẹn hò · Sinh nhật' },
  { id: 'opening', label: 'Khai trương · Chúc mừng' },
];

export function Home2DView() {
  const timeOfDay = useSceneStore((s) => s.timeOfDay);
  const setTimeOfDay = useSceneStore((s) => s.setTimeOfDay);
  const fallbackReason = useSceneStore((s) => s.fallbackReason);
  const setRenderMode = useSceneStore((s) => s.setRenderMode);
  const activeSceneId = useSceneStore((s) => s.activeTour2DSceneId);
  const setActiveSceneId = useSceneStore((s) => s.setActiveTour2DSceneId);

  const audioEnabled = useAudioStore((s) => s.enabled);
  const masterVolume = useAudioStore((s) => s.masterVolume);
  const bgmVolume = useAudioStore((s) => s.bgmVolume);
  const ambientVolume = useAudioStore((s) => s.ambientVolume);
  const sfxVolume = useAudioStore((s) => s.sfxVolume);
  const uiVolume = useAudioStore((s) => s.uiVolume);
  const musicTrack = useAudioStore((s) => s.musicTrack);
  const setAudioEnabled = useAudioStore((s) => s.setEnabled);
  const setUserMuted = useAudioStore((s) => s.setUserMuted);

  const selectHotspot = useInteractionStore((s) => s.selectHotspot);
  const openPanel = useInteractionStore((s) => s.openPanel);
  const showToast = useInteractionStore((s) => s.showToast);
  const addCartItem = useCartStore((s) => s.addItem);
  const cartItemsCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const cartHasTable = useCartStore((s) => s.tableBooking !== null);
  const cartBadgeCount = cartItemsCount + (cartHasTable ? 1 : 0);

  const [menuFilter, setMenuFilter] = useState<MenuFilter>('all');
  const [flowerFilter, setFlowerFilter] = useState<FlowerFilter>('all');
  const [floorplanOpen, setFloorplanOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const enter3DMode = () => {
    const mapped = mapTour2DTo3DWaypoint(activeSceneId);
    const nav = useNavigationStore.getState();
    nav.setWaypointIndex(mapped.waypointIndex);
    nav.setCurrentZone(mapped.zone);

    const audioState = useAudioStore.getState();
    audioState.setCurrentZone(mapped.zone);
    audioManager.setAudioMode('3d');
    audioManager.setZone(mapped.zone);
    if (shouldAutoStart3DAudio(audioState)) {
      audioManager.start(
        audioState.bgmVolume,
        audioState.ambientVolume,
        audioState.masterVolume,
        audioState.sfxVolume,
        audioState.uiVolume,
      );
      audioManager.setMusicTrack(audioState.musicTrack);
      audioManager.setTimeOfDay(timeOfDay);
      audioState.setEnabled(true);
    }
    audioManager.playClickPop();
    setRenderMode('3d');
  };

  const flowers = localShopRepository.getFlowers().filter((f) => {
    if (flowerFilter === 'under350') return f.bouquetPriceVnd < 350000;
    if (flowerFilter === 'mid350to500') {
      return f.bouquetPriceVnd >= 350000 && f.bouquetPriceVnd <= 500000;
    }
    if (flowerFilter === 'romance') {
      return ['rose', 'tulip', 'lavender', 'hydrangea'].includes(f.species);
    }
    if (flowerFilter === 'opening') {
      return ['sunflower', 'daisy', 'rose'].includes(f.species);
    }
    return true;
  });
  const menuItems = localShopRepository
    .getMenu()
    .filter((item) => menuFilter === 'all' || item.category === menuFilter);

  const timeFilterStyle = getTimePhotoFilterStyle(timeOfDay);

  const handleTimeChange = (nextTime: TimeOfDay) => {
    setTimeOfDay(nextTime);
    audioManager.setTimeOfDay(nextTime);
    audioManager.playClickPop();
  };

  const handleToggleAudio = () => {
    if (audioEnabled) {
      audioManager.stop();
      setAudioEnabled(false);
      setUserMuted(true);
    } else {
      audioManager.setAudioMode('2d');
      audioManager.start(bgmVolume, ambientVolume, masterVolume, sfxVolume, uiVolume);
      audioManager.setMusicTrack(musicTrack);
      audioManager.setTimeOfDay(timeOfDay);
      setAudioEnabled(true);
      setUserMuted(false);
    }
  };

  const jumpToTourScene = (sceneId: Tour2DSceneId) => {
    setActiveSceneId(sceneId);
    audioManager.playClickPop();
    const el = document.getElementById('tour');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FDF8F3] font-sans text-[#3D281F]">
      {/* Sticky Minimal Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E6D7C8]/90 bg-[#FDF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:gap-3 sm:px-8 lg:px-12">
          <a
            href="#tour"
            className="flex shrink-0 items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84E64] sm:gap-2.5"
          >
            <img
              src="/images/brand/logo-main.jpg"
              alt="Bloom & Brew"
              className="h-7 w-7 shrink-0 rounded-xl border border-[#E6D7C8] bg-white object-cover shadow-sm sm:h-9 sm:w-9"
            />
            <div className="leading-tight">
              <span className="block whitespace-nowrap font-serif text-[13.5px] font-bold tracking-tight text-[#3D281F] sm:text-lg">
                Bloom &amp; Brew
              </span>
              <span className="hidden text-[11px] font-medium text-[#6F5345] sm:block">
                Tiệm Hoa Tươi &amp; Cafe Hai Tầng
              </span>
            </div>
          </a>

          <nav
            aria-label="Điều hướng trang chủ"
            className="hidden items-center gap-6 text-sm font-medium text-[#5A3F32] lg:flex"
          >
            <a href="#tour" className="transition hover:text-[#B84E64]">
              Không gian
            </a>
            <a href="#story" className="transition hover:text-[#B84E64]">
              Câu chuyện
            </a>
            <a href="#flowers" className="transition hover:text-[#B84E64]">
              Quầy hoa
            </a>
            <a href="#menu" className="transition hover:text-[#B84E64]">
              Cafe &amp; Bánh
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Time-of-Day Switcher synced 100% with 3D lighting state */}
            <div
              role="group"
              aria-label="Chọn thời điểm trong ngày"
              className="flex items-center rounded-full border border-[#E2D4C6] bg-white p-0.5 shadow-sm"
            >
              {TIME_OPTIONS.map(({ id, label, Icon }) => {
                const active = timeOfDay === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleTimeChange(id)}
                    aria-pressed={active}
                    aria-label={label}
                    className={`flex min-h-[34px] items-center gap-1 rounded-full px-1.5 text-xs font-semibold transition sm:min-h-[40px] sm:px-3 ${
                      active
                        ? 'bg-[#3D281F] text-[#FDF8F3] shadow-sm'
                        : 'text-[#6F5345] hover:text-[#3D281F]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={audioEnabled ? 'Tắt âm thanh không gian' : 'Bật âm thanh không gian'}
              title={audioEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2D4C6] bg-white text-[#3D281F] transition hover:bg-[#FAF1E6] sm:h-11 sm:w-11"
            >
              {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-[#8C6D5D]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.playClickPop();
                openPanel('cart');
              }}
              aria-label="Mở giỏ đặt hoa và bàn"
              title="Giỏ đặt hoa & bàn"
              className="relative flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#E2D4C6] bg-white px-2 text-xs font-semibold text-[#3D281F] transition hover:bg-[#FAF1E6] sm:h-11 sm:px-3"
            >
              <ShoppingBag className="h-4 w-4 text-[#B84E64]" />
              <span className="hidden md:inline">Giỏ</span>
              {cartBadgeCount > 0 && (
                <span className="rounded-full bg-[#B84E64] px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-white">
                  {cartBadgeCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={enter3DMode}
              aria-label="Khám phá không gian 3D"
              className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#3D281F] px-2.5 text-xs font-semibold text-[#FDF8F3] shadow-sm transition hover:bg-[#2B1B14] sm:min-h-[44px] sm:px-4"
            >
              <Box className="h-3.5 w-3.5" />
              <span className="sm:hidden">3D</span>
              <span className="hidden sm:inline">Khám phá 3D</span>
            </button>
          </div>
        </div>
      </header>

      {/* Optional discreet WebGL fallback banner */}
      {fallbackReason && !noticeDismissed && (
        <div className="border-b border-[#E8CFA6] bg-[#FFF8EB] px-4 py-2 text-xs text-[#6F4E22]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:px-4 lg:px-8">
            <span>{fallbackReason}</span>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="Đóng thông báo"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[#F3E2C0]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Section 1: Interactive 2D Spatial Photo Tour Hero */}
      <SpatialPhotoTour activeSceneId={activeSceneId} onNavigateScene={setActiveSceneId} />

      {/* Quick Store Info Strip (Hours, Address, Maps & Direct Call/Zalo) */}
      <div className="border-b border-[#E8DDD1] bg-[#FAF3EB]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 text-xs text-[#4A3228] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-3.5 w-3.5 text-[#B84E64]" />
              {SHOP_CONTACT.openHours}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#6F5345]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4D6E52]" />
              {SHOP_CONTACT.address}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={SHOP_CONTACT.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFCFC0] bg-white px-3 py-1.5 font-semibold text-[#3D281F] transition hover:border-[#3D281F] hover:bg-[#FDF8F3]"
            >
              <Map className="h-3.5 w-3.5 text-[#4D6E52]" />
              Chỉ đường Maps
            </a>
            <a
              href={`tel:${SHOP_CONTACT.zaloPhone}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFCFC0] bg-white px-3 py-1.5 font-semibold text-[#3D281F] transition hover:border-[#B84E64]"
            >
              <Phone className="h-3.5 w-3.5 text-[#B84E64]" />
              {SHOP_CONTACT.zaloPhone}
            </a>
            <a
              href={SHOP_CONTACT.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#3D281F] px-3.5 py-1.5 font-semibold text-[#FDF8F3] transition hover:bg-[#2B1B14]"
            >
              Nhắn Zalo
            </a>
          </div>
        </div>
      </div>

      {/* Section 2: Brand Narrative & 2-Story Rhythm */}
      <section id="story" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-6 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B84E64]">
              Phố Hoa &amp; Cà Phê Hai Tầng
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#3D281F] sm:text-4xl">
              Dưới hiên bạt kẻ là cả một khu vườn hoa sớm và hương espresso rang mới.
            </h1>
            <p className="text-base leading-relaxed text-[#6F5345]">
              Tầng một mở thẳng ra phố đi bộ với kệ hoa Đà Lạt xếp tầng dày đặc cùng quầy pha chế
              gỗ sồi ấm áp. Bước theo cầu thang cuối lối đi lên lầu hai là phòng thưởng trà áp mái
              và ban công ngập cây dương xỉ nhìn xuống phố hoa.
            </p>

            <dl className="divide-y divide-[#E8DDD1] border-y border-[#E8DDD1] text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="flex items-center gap-2 font-medium text-[#6F5345]">
                  <Clock className="h-4 w-4 text-[#B84E64]" />
                  Giờ mở cửa
                </dt>
                <dd className="font-semibold text-[#3D281F]">{SHOP_CONTACT.openHours}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="flex items-center gap-2 font-medium text-[#6F5345]">
                  <MapPin className="h-4 w-4 text-[#B84E64]" />
                  Cấu trúc quán
                </dt>
                <dd className="font-semibold text-[#3D281F]">Tầng 1 Hoa &amp; Order · Lầu 2 Cafe</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="flex items-center gap-2 font-medium text-[#6F5345]">
                  <Phone className="h-4 w-4 text-[#B84E64]" />
                  Đặt hoa &amp; bàn
                </dt>
                <dd className="font-semibold text-[#3D281F]">Chốt đơn &amp; giữ chỗ qua Zalo</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  audioManager.playClickPop();
                  setFloorplanOpen(true);
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-full border border-[#D9C7B6] bg-white px-5 text-sm font-semibold text-[#3D281F] transition hover:border-[#3D281F] hover:bg-[#FAF1E6]"
              >
                <Map className="h-4 w-4 text-[#B84E64]" />
                Sơ đồ mặt bằng &amp; 4 Layout
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playClickPop();
                  openPanel('brand');
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-full border border-[#D9C7B6] bg-white px-5 text-sm font-semibold text-[#3D281F] transition hover:border-[#3D281F] hover:bg-[#FAF1E6]"
              >
                <Palette className="h-4 w-4 text-[#4D6E52]" />
                Bộ nhận diện thương hiệu
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-[#E6D7C8] bg-[#2B1B14] shadow-lg">
              <img
                src="/images/tour2d/lounge-floor2-morning.webp"
                alt="Không gian lầu 2 và ban công cây xanh tại Bloom & Brew"
                style={timeFilterStyle}
                className="h-full w-full object-cover"
              />
              <img
                src="/images/tour2d/lounge-floor2-evening.webp"
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                  timeOfDay === 'evening' ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Ultra-Dense Flower Stand & Seasonal Catalog */}
      <section id="flowers" className="border-y border-[#E8DDD1] bg-[#F6EEE5]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
          <div className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#B84E64]">
                <Flower2 className="h-3.5 w-3.5" />
                Quầy Hoa Tươi Tầng 1
              </p>
              <h2 className="font-serif text-3xl font-bold text-[#3D281F] sm:text-4xl">
                Kệ hoa nhiều tầng đầy ắp cành tươi và bó gói sẵn
              </h2>
              <p className="text-sm leading-relaxed text-[#6F5345] sm:text-base">
                Từ hoa ly, hướng dương, hồng kem dâu đến tulip nhập mới mỗi sớm. Chọn từng loài hoa
                để xem ý nghĩa hoặc phối nhanh bó hoa mang dấu ấn riêng.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                audioManager.playClickPop();
                openPanel('bouquet');
              }}
              className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#B84E64] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9E3E52] sm:self-auto"
            >
              <Sparkles className="h-4 w-4" />
              Tự cắm bó hoa
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Lọc hoa theo dịp và ngân sách"
            className="mb-8 inline-flex max-w-full flex-wrap gap-1.5 rounded-2xl border border-[#E6D7C8] bg-white p-1.5 sm:rounded-full"
          >
            {FLOWER_FILTERS.map(({ id, label }) => {
              const active = flowerFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    audioManager.playClickPop();
                    setFlowerFilter(id);
                  }}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#B84E64] text-white shadow-sm'
                      : 'text-[#6F5345] hover:text-[#3D281F]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Editorial photo of the harmonized ultra-dense flower stand (uncaptioned, zooms to flower-stand tour) */}
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() => jumpToTourScene('flower-stand')}
                className="group relative block aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#DFCFC0] bg-[#2B1B14] text-left shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84E64] lg:aspect-[5/6]"
                aria-label="Phóng to góc quầy hoa trong Tour 2D"
              >
                <img
                  src="/images/tour2d/flower-stand-morning.webp"
                  alt="Quầy hoa nhiều tầng tràn ngập hoa ly, hướng dương, hồng và tulip tại tầng 1"
                  style={timeFilterStyle}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <img
                  src="/images/tour2d/flower-stand-evening.webp"
                  alt=""
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${
                    timeOfDay === 'evening' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#2B1B14]/80 px-3.5 py-2 text-xs font-semibold text-[#FDF8F3] opacity-95 shadow backdrop-blur-md transition group-hover:bg-[#B84E64]">
                  Vào gần quầy hoa
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            {/* 6 Seasonal Flowers Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {flowers.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    audioManager.playClickPop();
                    useQuestStore.getState().completeStep('inspect_flower');
                    selectHotspot({ kind: 'flower', flowerId: f.id, titleVi: f.nameVi });
                  }}
                  className="group flex items-center gap-4 rounded-2xl border border-[#E6D7C8] bg-white p-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#B84E64] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B84E64]"
                >
                  <img
                    src={f.imageUrl}
                    alt={f.nameVi}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="truncate font-serif text-base font-bold text-[#3D281F] transition-colors group-hover:text-[#B84E64]">
                      {f.nameVi}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#6F5345]">
                      {f.meaningVi}
                    </p>
                    <div className="flex items-baseline gap-2 pt-0.5">
                      <span className="text-sm font-bold text-[#B84E64]">
                        {formatVnd(f.bouquetPriceVnd)}
                      </span>
                      <span className="text-[11px] font-medium text-[#7A5E4E]">
                        / bó · {formatVnd(f.pricePerStemVnd)} cành
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Espresso & Pastry Menu */}
      <section id="menu" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-xl space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C6644]">
              <Coffee className="h-3.5 w-3.5" />
              Thực Đơn Order Tầng 1
            </p>
            <h2 className="font-serif text-3xl font-bold text-[#3D281F] sm:text-4xl">
              Cà phê đặc sản, trà hoa &amp; bánh nướng trong ngày
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Lọc thực đơn theo nhóm"
            className="flex flex-wrap gap-1.5 rounded-full border border-[#E6D7C8] bg-white p-1"
          >
            {MENU_FILTERS.map(({ id, label }) => {
              const active = menuFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    audioManager.playClickPop();
                    setMenuFilter(id);
                  }}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#3D281F] text-[#FDF8F3] shadow-sm'
                      : 'text-[#6F5345] hover:text-[#3D281F]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {menuItems.map((m) => (
            <div
              key={m.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6D7C8] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#9C6644] hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => {
                  audioManager.playClickPop();
                  useQuestStore.getState().completeStep('order_drink');
                  selectHotspot({ kind: 'bar', titleVi: 'Quầy Gọi Cafe & Bánh (Order Tầng 1)' });
                }}
                className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE4D8] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9C6644]"
              >
                <img
                  src={m.imageUrl}
                  alt={m.nameVi}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-base font-bold text-[#3D281F]">{m.nameVi}</h3>
                    <span className="shrink-0 text-sm font-bold text-[#9C6644]">
                      {formatVnd(m.priceVnd)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6F5345]">
                    {m.descriptionVi}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F3E9DD] pt-2.5 text-[11px] font-semibold">
                  <span className="text-[#8E3A4D]">
                    {m.category === 'pastry'
                      ? 'Bánh nướng mới mỗi sáng'
                      : m.isSignature
                        ? 'Món đặc trưng tại quán'
                        : 'Phục vụ nóng & đá'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioManager.playClickPop();
                      useQuestStore.getState().completeStep('order_drink');
                      addCartItem({
                        id: `menu:${m.id}`,
                        kind: 'menu',
                        titleVi: m.nameVi,
                        unitPriceVnd: m.priceVnd,
                        imageUrl: m.imageUrl,
                      });
                      showToast(`Đã thêm ${m.nameVi} vào giỏ!`);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#3D281F] px-3 py-1.5 text-[11px] font-semibold text-[#FDF8F3] transition hover:bg-[#B84E64]"
                  >
                    <Plus className="h-3 w-3" />
                    Thêm vào giỏ
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Flagship Dark Espresso Spread inviting into 3D Experience */}
      <section className="bg-[#2B1B14] text-[#FDF8F3]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-12 lg:gap-14 lg:px-12">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F2B5C1]">
              Trải Nghiệm Đa Chiều
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
              Muốn tự do dạo bước lên cầu thang và ngắm từng góc phố trong 3D?
            </h2>
            <p className="text-base leading-relaxed text-[#E4D3C3]">
              Chuyển sang không gian 3D thời gian thực để tự do đi bộ từ ngoài phố qua cửa tiệm,
              chọn ánh sáng Sáng — Chiều — Tối và xem trước 4 phương án bố trí nội thất theo mét
              vuông.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={enter3DMode}
                className="flex min-h-[44px] items-center gap-2 rounded-full bg-[#FDF8F3] px-6 text-sm font-bold text-[#2B1B14] shadow transition hover:bg-[#F3E2D2]"
              >
                <Box className="h-4 w-4" />
                Bước vào không gian 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playClickPop();
                  openPanel('bouquet');
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 px-6 text-sm font-semibold text-[#FDF8F3] transition hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4" />
                Tự cắm hoa
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-3xl border border-white/15 bg-[#1C110C] shadow-2xl">
              <img
                src="/images/tour2d/cafe-bar-evening.webp"
                alt="Quầy cafe ấm ánh đèn vàng buổi tối tại Bloom & Brew"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Grounded Footer */}
      <footer className="border-t border-white/10 bg-[#22150F] pb-20 text-[#D7C4B4] sm:pb-0">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-12">
          <div className="space-y-3 sm:col-span-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/brand/logo-main.jpg"
                alt="Bloom & Brew"
                className="h-9 w-9 rounded-xl object-cover"
              />
              <span className="font-serif text-lg font-bold text-[#FDF8F3]">Bloom &amp; Brew</span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#C7B3A2]">
              Tiệm hoa tươi Đà Lạt kết hợp quán cà phê đặc sản hai tầng của Founder{' '}
              <strong className="text-[#FDF8F3]">{SHOP_CONTACT.founderName}</strong>. Mở cửa{' '}
              {SHOP_CONTACT.openHours} tại {SHOP_CONTACT.address}.
            </p>
            <p className="max-w-md text-[11px] italic text-[#E7B6C0]">
              {SHOP_CONTACT.giftNote}
            </p>
            <div className="flex flex-wrap gap-3 text-xs">
              <a
                href={SHOP_CONTACT.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#FDF8F3] underline underline-offset-4 hover:text-[#F2B5C1]"
              >
                Google Maps
              </a>
              <a
                href={`tel:${SHOP_CONTACT.zaloPhone}`}
                className="font-semibold text-[#FDF8F3] underline underline-offset-4 hover:text-[#F2B5C1]"
              >
                Hotline {SHOP_CONTACT.zaloPhone}
              </a>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold uppercase tracking-wider text-[#FDF8F3]">Không gian</div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => jumpToTourScene('facade')}
                  className="transition hover:text-white"
                >
                  Mặt tiền phố đi bộ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToTourScene('flower-stand')}
                  className="transition hover:text-white"
                >
                  Quầy hoa nhiều tầng
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToTourScene('cafe-bar')}
                  className="transition hover:text-white"
                >
                  Quầy pha chế &amp; bánh ngọt
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpToTourScene('balcony')}
                  className="transition hover:text-white"
                >
                  Ban công lầu 2 ngắm phố
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold uppercase tracking-wider text-[#FDF8F3]">Tiện ích</div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={enter3DMode}
                  className="transition hover:text-white"
                >
                  Mở không gian 3D
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setFloorplanOpen(true)}
                  className="transition hover:text-white"
                >
                  Sơ đồ mặt bằng &amp; kích thước
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPanel('brand')}
                  className="transition hover:text-white"
                >
                  Bộ nhận diện thương hiệu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPanel('settings')}
                  className="inline-flex items-center gap-1 transition hover:text-white"
                >
                  <Settings className="h-3 w-3" />
                  Cài đặt âm thanh &amp; hiển thị
                </button>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      <FloorplanModal isOpen={floorplanOpen} onClose={() => setFloorplanOpen(false)} />

      {/* Mobile Floating Quick Action Bar */}
      <div className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-2 rounded-2xl border border-[#E6D7C8] bg-[#FDF8F3]/95 p-1.5 shadow-xl backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={enter3DMode}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#3D281F] px-3 text-xs font-semibold text-[#FDF8F3] shadow-sm"
        >
          <Box className="h-3.5 w-3.5" />
          Vào 3D
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playClickPop();
            openPanel('bouquet');
          }}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B84E64] px-3 text-xs font-semibold text-white shadow-sm"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tự cắm hoa
        </button>
        <button
          type="button"
          onClick={() => {
            audioManager.playClickPop();
            openPanel('cart');
          }}
          aria-label="Mở giỏ đặt hoa và bàn"
          className="relative flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#E2D4C6] bg-white px-3 text-xs font-semibold text-[#3D281F]"
        >
          <ShoppingBag className="h-4 w-4 text-[#B84E64]" />
          {cartBadgeCount > 0 && (
            <span className="rounded-full bg-[#B84E64] px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-white">
              {cartBadgeCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
