import { useEffect, useState } from 'react';
import {
  Calendar,
  Camera,
  MessageCircle,
  Plus,
  ShoppingBag,
  Snowflake,
  Sparkles,
  X,
} from 'lucide-react';
import { formatVnd, localShopRepository } from '../../data/repository';
import type { MenuCategory } from '../../data/types';
import {
  buildFlowerOrderMessage,
  buildTableBookingMessage,
  copyAndOpenZalo,
} from '../../engine/zaloOrder';
import { audioManager } from '../../services/audioManager';
import { useBouquetStore } from '../../stores/useBouquetStore';
import { useCartStore } from '../../stores/useCartStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useNavigationStore } from '../../stores/useNavigationStore';

const FLOWER_SIZES = [
  { id: 'S', label: 'Size S', multiplier: 1.0 },
  { id: 'M', label: 'Size M', multiplier: 1.35 },
  { id: 'L', label: 'Size L', multiplier: 1.75 },
] as const;

const MENU_TABS: Array<{ id: MenuCategory; label: string }> = [
  { id: 'coffee', label: 'Cà phê' },
  { id: 'tea', label: 'Trà hoa' },
  { id: 'pastry', label: 'Bánh ngọt' },
];

export function InspectorDrawer() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const selected = useInteractionStore((s) => s.selectedHotspot);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const openPanel = useInteractionStore((s) => s.openPanel);
  const showToast = useInteractionStore((s) => s.showToast);
  const focusCamera = useNavigationStore((s) => s.focusCamera);
  const addStem = useBouquetStore((s) => s.addStem);
  const addCartItem = useCartStore((s) => s.addItem);
  const setTableBooking = useCartStore((s) => s.setTableBooking);

  const [menuTab, setMenuTab] = useState<MenuCategory>('coffee');
  const [flowerSize, setFlowerSize] = useState<'S' | 'M' | 'L'>('S');

  useEffect(() => {
    if (activePanel !== 'inspector') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'inspector' || !selected) return null;

  const handleZaloAction = async (msg: string) => {
    const copied = await copyAndOpenZalo(msg);
    showToast(
      copied
        ? 'Đã sao chép nội dung đặt hàng & mở Zalo Bloom & Brew!'
        : 'Đang mở Zalo Bloom & Brew...',
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={selected.titleVi}
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-t border-[#E6D7C8] bg-[#FDF8F3] p-5 shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:top-20 sm:max-h-[calc(100dvh-6rem)] sm:w-[410px] sm:rounded-3xl sm:border"
    >
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-[#F4D4D4] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E3A4D]">
            {selected.kind === 'flower' && 'Ảnh thật & Thông tin loài hoa'}
            {selected.kind === 'bar' && 'Quầy Bar & Thực Đơn Ảnh Thật'}
            {selected.kind === 'table' && 'Vị trí bàn & Góc chụp'}
            {selected.kind === 'workbench' && 'Góc Florist Thủ Công'}
            {selected.kind === 'fridge' && 'Tủ Hoa Tươi 4–6°C'}
          </span>
          <h3 className="mt-1 font-serif text-xl font-bold text-[#4A3228]">{selected.titleVi}</h3>
        </div>
        <button
          type="button"
          onClick={closePanels}
          aria-label="Đóng bảng thông tin"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* FLOWER VIEW WITH REAL PHOTOGRAPH */}
      {selected.kind === 'flower' &&
        (() => {
          const flower = localShopRepository.getFlowerById(selected.flowerId);
          if (!flower) return null;
          const sizeMeta = FLOWER_SIZES.find((s) => s.id === flowerSize) ?? FLOWER_SIZES[0];
          const sizedPrice = Math.round((flower.bouquetPriceVnd * sizeMeta.multiplier) / 1000) * 1000;
          return (
            <div className="space-y-3.5">
              <div className="overflow-hidden rounded-2xl border border-[#EADACA] bg-white shadow-sm">
                <div className="relative h-44 w-full">
                  <img
                    src={flower.imageUrl}
                    alt={flower.nameVi}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-sm backdrop-blur">
                    ● Hoa tươi Đà Lạt mỗi sáng
                  </div>
                </div>
                <div className="flex items-center justify-between p-3.5">
                  <div>
                    <div className="text-lg font-bold text-[#C95F73]">
                      {formatVnd(sizedPrice)}
                      <span className="text-xs font-normal text-[#8D6E5D]"> / bó {sizeMeta.id}</span>
                    </div>
                    <div className="text-xs text-[#6E5346]">
                      Bán lẻ: <strong>{formatVnd(flower.pricePerStemVnd)}</strong> / cành
                    </div>
                  </div>
                  <span
                    className="h-8 w-8 rounded-full border-2 border-white shadow"
                    style={{
                      background: `linear-gradient(135deg, ${flower.colorHex}, ${flower.secondaryHex})`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-2xl bg-[#EFE4D8] p-1">
                {FLOWER_SIZES.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setFlowerSize(sz.id)}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition ${
                      flowerSize === sz.id
                        ? 'bg-[#4A3228] text-[#FDF8F3] shadow-sm'
                        : 'text-[#6A4E40] hover:bg-white/60'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 text-sm text-[#5C4033]">
                <div className="rounded-2xl bg-[#FAF1E6] p-3.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#9A745A]">
                    Ý nghĩa loài hoa
                  </div>
                  <p className="mt-1 leading-relaxed">{flower.meaningVi}</p>
                </div>

                <div className="grid grid-cols-1 gap-2 rounded-2xl bg-white p-3.5 text-xs shadow-sm">
                  <div>
                    <span className="font-semibold text-[#4A3228]">Mùa hoa đẹp nhất: </span>
                    <span className="text-[#6E5346]">{flower.seasonVi}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#4A3228]">Mẹo giữ hoa tươi lâu: </span>
                    <span className="text-[#6E5346]">{flower.careTipsVi}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playClickPop();
                    addCartItem({
                      id: `flower:${flower.id}:${sizeMeta.id}`,
                      kind: 'flower',
                      titleVi: flower.nameVi,
                      detailVi: sizeMeta.label,
                      unitPriceVnd: sizedPrice,
                      imageUrl: flower.imageUrl,
                    });
                    showToast(`Đã thêm ${flower.nameVi} (${sizeMeta.label}) vào giỏ!`);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#B84E64] px-3 py-3 text-xs font-semibold text-white shadow-md transition hover:bg-[#9E3E52]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Thêm vào giỏ ({formatVnd(sizedPrice)})
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addStem(flower.id);
                      openPanel('bouquet');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E5B8C0] bg-[#FDF0F2] px-3 py-2.5 text-xs font-semibold text-[#9E4255] transition hover:bg-[#F9DFE3]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Bó tự cắm
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZaloAction(buildFlowerOrderMessage(flower))}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#4A3228] px-3 py-2.5 text-xs font-semibold text-[#FDF8F3] shadow-md transition hover:bg-[#3A251D]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Zalo nhanh
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* COFFEE BAR MENU VIEW WITH REAL PHOTOGRAPHS */}
      {selected.kind === 'bar' &&
        (() => {
          const items = localShopRepository.getMenu().filter((m) => m.category === menuTab);
          return (
            <div className="space-y-3">
              <div className="flex gap-1.5 rounded-2xl bg-[#EFE4D8] p-1">
                {MENU_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMenuTab(tab.id)}
                    className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                      menuTab === tab.id
                        ? 'bg-[#4A3228] text-[#FDF8F3] shadow'
                        : 'text-[#6A4E40] hover:bg-white/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 rounded-2xl border border-[#EFE4D8] bg-white p-2.5 shadow-sm"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.nameVi}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#4A3228]">{item.nameVi}</h4>
                        <span className="shrink-0 text-sm font-bold text-[#B8623B]">
                          {formatVnd(item.priceVnd)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#705548]">
                        {item.descriptionVi}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[#FAF1E6] px-2 py-0.5 text-[10px] font-medium text-[#8C6146]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            audioManager.playClickPop();
                            addCartItem({
                              id: `menu:${item.id}`,
                              kind: 'menu',
                              titleVi: item.nameVi,
                              unitPriceVnd: item.priceVnd,
                              imageUrl: item.imageUrl,
                            });
                            showToast(`Đã thêm ${item.nameVi} vào giỏ!`);
                          }}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#4A3228] px-2.5 py-1 text-[11px] font-semibold text-[#FDF8F3] transition hover:bg-[#B84E64]"
                        >
                          <Plus className="h-3 w-3" />
                          Giỏ
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

      {/* TABLE & PHOTO ANGLE VIEW */}
      {selected.kind === 'table' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[#EADACA] bg-white shadow-sm">
            <img
              src={
                selected.titleVi.toLowerCase().includes('ban công')
                  ? '/images/tour2d/balcony-morning.webp'
                  : '/images/tour2d/lounge-floor2-morning.webp'
              }
              alt="Bàn trà & hoa tươi Bloom & Brew"
              className="h-36 w-full object-cover"
            />
            <div className="p-4 text-sm text-[#5C4033]">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#7C5F50]">Sức chứa bàn</span>
                <span className="rounded-full bg-[#E9F2EA] px-2.5 py-0.5 text-xs font-bold text-[#3D6B44]">
                  {selected.seats} người
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#6E5346]">
                Bàn luôn có sẵn bình hoa tươi nhỏ thay mới mỗi sáng, tách cà phê thơm và nến lung
                linh vào buổi tối — góc hẹn hò cực xinh dành cho hai người.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {selected.photoAngle && (
              <button
                type="button"
                onClick={() => {
                  focusCamera(selected.photoAngle!);
                  closePanels();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#DFD0C0] bg-white px-4 py-3 text-xs font-semibold text-[#4A3228] shadow-sm transition hover:bg-[#F5EADF]"
              >
                <Camera className="h-4 w-4 text-[#C95F73]" />
                Xem thử góc chụp ảnh từ bàn này
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioManager.playClickPop();
                setTableBooking({ tableLabel: selected.titleVi, seats: selected.seats });
                openPanel('cart');
                showToast(`Đã lưu ${selected.titleVi} vào giỏ đặt đơn!`);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B84E64] px-4 py-3 text-xs font-semibold text-white shadow-md transition hover:bg-[#9E3E52]"
            >
              <ShoppingBag className="h-4 w-4" />
              Lưu bàn vào giỏ (gộp hoa &amp; đồ uống)
            </button>

            <button
              type="button"
              onClick={() =>
                handleZaloAction(buildTableBookingMessage(selected.titleVi, selected.seats))
              }
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4A3228] px-4 py-3 text-xs font-semibold text-[#FDF8F3] shadow-md transition hover:bg-[#3A251D]"
            >
              <Calendar className="h-4 w-4" />
              Đặt trước bàn này qua Zalo
            </button>
          </div>
        </div>
      )}

      {/* WORKBENCH VIEW */}
      {selected.kind === 'workbench' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[#EADACA] bg-white shadow-sm">
            <img
              src="/images/brand/cip-cards-apron.jpg"
              alt="Bàn cắm hoa & gói quà"
              className="h-36 w-full object-cover"
            />
            <p className="p-4 text-sm leading-relaxed text-[#5C4033]">
              Đây là bàn cắm hoa mở của Bloom &amp; Brew — nơi bạn có thể tự tay chọn hoa tươi, giấy
              gói xếp nếp Hàn Quốc, thắt nơ lụa và viết thiệp tay tặng người thương!
            </p>
          </div>
          <button
            type="button"
            onClick={() => openPanel('bouquet')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C95F73] px-4 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#B24D60]"
          >
            <Sparkles className="h-4 w-4" />
            Mở Studio: Tự Cắm Bó Hoa 3D
          </button>
        </div>
      )}

      {/* FLOWER FRIDGE VIEW */}
      {selected.kind === 'fridge' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3.5 text-xs text-sky-900">
            <Snowflake className="h-5 w-5 shrink-0 text-sky-600" />
            <span>
              Tủ kính duy trì nhiệt độ chuẩn <strong>4–6°C</strong> và độ ẩm 80%, giúp các giống hoa
              nhập Đà Lạt &amp; nhập khẩu giữ độ tươi lâu gấp 2 lần.
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {localShopRepository.getFlowers().map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  useInteractionStore
                    .getState()
                    .selectHotspot({ kind: 'flower', flowerId: f.id, titleVi: f.nameVi })
                }
                className="flex items-center gap-2 rounded-xl border border-[#EFE4D8] bg-white p-2 text-left transition hover:border-[#C95F73]"
              >
                <img
                  src={f.imageUrl}
                  alt={f.nameVi}
                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#4A3228]">{f.nameVi}</div>
                  <div className="text-[11px] font-semibold text-[#C95F73]">
                    {formatVnd(f.pricePerStemVnd)} / cành
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
