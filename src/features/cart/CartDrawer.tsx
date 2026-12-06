import { useEffect } from 'react';
import { Calendar, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatVnd } from '../../data/repository';
import { buildUnifiedCartMessage, copyAndOpenZalo } from '../../engine/zaloOrder';
import { audioManager } from '../../services/audioManager';
import { useCartStore } from '../../stores/useCartStore';
import { useInteractionStore } from '../../stores/useInteractionStore';

export function CartDrawer() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const showToast = useInteractionStore((s) => s.showToast);

  const items = useCartStore((s) => s.items);
  const tableBooking = useCartStore((s) => s.tableBooking);
  const pickupTime = useCartStore((s) => s.pickupTime);
  const customerNote = useCartStore((s) => s.customerNote);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const setTableBooking = useCartStore((s) => s.setTableBooking);
  const setPickupTime = useCartStore((s) => s.setPickupTime);
  const setCustomerNote = useCartStore((s) => s.setCustomerNote);
  const clearCart = useCartStore((s) => s.clearCart);

  useEffect(() => {
    if (activePanel !== 'cart') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'cart') return null;

  const totalVnd = items.reduce((sum, i) => sum + i.unitPriceVnd * i.quantity, 0);
  const hasAnything = items.length > 0 || tableBooking !== null;
  const message = buildUnifiedCartMessage(items, tableBooking, pickupTime, customerNote);

  const handleCopyOnly = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        showToast('Đã sao chép phiếu đặt đơn Bloom & Brew!');
        return;
      }
    } catch {
      // ignore clipboard errors
    }
    showToast('Vui lòng nhấn Gửi đơn qua Zalo để tiếp tục.');
  };

  const handleSendZalo = async () => {
    const copied = await copyAndOpenZalo(message);
    showToast(
      copied
        ? 'Đã sao chép đơn tổng hợp & mở Zalo Bloom & Brew!'
        : 'Đang mở Zalo Bloom & Brew...',
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ đặt hoa và bàn"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-[#E6D7C8] bg-[#FDF8F3] p-5 shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:top-20 sm:max-h-[calc(100dvh-6rem)] sm:w-[420px] sm:rounded-3xl sm:border"
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#EAE0D5] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FCE6EB] text-[#B84E64]">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-serif text-lg font-bold text-[#4A3228]">Giỏ Đặt Hoa &amp; Bàn</h3>
            <p className="text-[11px] text-[#7C5F50]">
              Gộp hoa, bó tự cắm, đồ uống &amp; đặt bàn vào 1 đơn Zalo
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={closePanels}
          aria-label="Đóng giỏ hàng"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
        {!hasAnything ? (
          <div className="rounded-2xl border border-dashed border-[#DFCFC0] bg-white/70 px-4 py-8 text-center">
            <ShoppingBag className="mx-auto h-7 w-7 text-[#C4AE9A]" />
            <p className="mt-2 text-sm font-semibold text-[#4A3228]">Giỏ đặt đơn đang trống</p>
            <p className="mt-1 text-xs text-[#7C5F50]">
              Chọn hoa tươi, tự cắm bó hoa, thêm đồ uống hoặc lưu một bàn để gửi đơn một lần qua Zalo.
            </p>
          </div>
        ) : (
          <>
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-[#EFE4D8] bg-white p-2.5 shadow-sm"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.titleVi}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FDF0F2] text-[#B84E64]">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[#4A3228]">{item.titleVi}</div>
                  {item.detailVi && (
                    <div className="truncate text-[11px] text-[#7C5F50]">{item.detailVi}</div>
                  )}
                  <div className="mt-0.5 text-xs font-bold text-[#B84E64]">
                    {formatVnd(item.unitPriceVnd * item.quantity)}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Giảm số lượng ${item.titleVi}`}
                    onClick={() => {
                      audioManager.playClickPop();
                      updateQuantity(item.id, -1);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D7C8] bg-[#FAF3EB] text-[#4A3228] hover:bg-[#EFE4D8]"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center text-xs font-bold tabular-nums text-[#4A3228]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tăng số lượng ${item.titleVi}`}
                    onClick={() => {
                      audioManager.playClickPop();
                      updateQuantity(item.id, 1);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D7C8] bg-[#FAF3EB] text-[#4A3228] hover:bg-[#EFE4D8]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa ${item.titleVi}`}
                    onClick={() => removeItem(item.id)}
                    className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg text-[#9C7D6B] hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {tableBooking && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#DCE7DD] bg-[#F3F8F3] px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#2E5434]">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-bold">{tableBooking.tableLabel}</div>
                    <div className="text-[11px]">{tableBooking.seats} chỗ ngồi</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTableBooking(null)}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#6F5345] hover:bg-white"
                >
                  Bỏ bàn
                </button>
              </div>
            )}

            <div className="space-y-2 rounded-2xl border border-[#EFE4D8] bg-white p-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#8C6957]">
                  Giờ nhận hoa / đến quán
                </label>
                <input
                  type="text"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  placeholder="Ví dụ: 18:30 hôm nay hoặc sáng mai 9h"
                  className="w-full rounded-xl border border-[#DFD0C0] bg-[#FDF8F3] px-3 py-2 text-xs text-[#4A3228] focus:border-[#4A3228] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#8C6957]">
                  Ghi chú / Lời chúc trên thiệp
                </label>
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="Ví dụ: Ít ngọt, ghi thiệp Chúc mừng sinh nhật..."
                  className="w-full rounded-xl border border-[#DFD0C0] bg-[#FDF8F3] px-3 py-2 text-xs text-[#4A3228] focus:border-[#4A3228] focus:outline-none"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      {hasAnything && (
        <div className="mt-3 border-t border-[#EAE0D5] pt-3">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={clearCart}
              className="text-[11px] font-semibold text-[#8D6E5D] hover:text-rose-600"
            >
              Xóa tất cả
            </button>
            <div className="text-right">
              <span className="text-xs text-[#705548]">Tạm tính: </span>
              <span className="text-base font-bold text-[#B84E64]">{formatVnd(totalVnd)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyOnly}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#DFD0C0] bg-white px-3 py-2.5 text-xs font-semibold text-[#4A3228] shadow-sm transition hover:bg-[#FAF1E6]"
            >
              <Copy className="h-3.5 w-3.5" />
              Sao chép đơn
            </button>
            <button
              type="button"
              onClick={handleSendZalo}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#4A3228] px-3 py-2.5 text-xs font-semibold text-[#FDF8F3] shadow-md transition hover:bg-[#3A251D]"
            >
              <MessageCircle className="h-4 w-4" />
              Gửi đơn qua Zalo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
