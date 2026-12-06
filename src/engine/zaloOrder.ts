import { SHOP_CONTACT } from '../config/shopDimensions';
import { formatVnd } from '../data/repository';
import type { FlowerItem } from '../data/types';
import type { CartItem, TableBookingDraft } from '../stores/useCartStore';

export function buildFlowerOrderMessage(flower: FlowerItem, quantity = 1): string {
  return [
    `Xin chào ${SHOP_CONTACT.shopName} 🌸`,
    `Mình muốn hỏi đặt hoa từ bản tham quan 3D:`,
    `- Mẫu hoa: ${flower.nameVi}`,
    `- Số lượng dự kiến: ${quantity} bó`,
    `- Giá tham khảo: ${formatVnd(flower.bouquetPriceVnd * quantity)}`,
    `Nhờ tiệm tư vấn thêm giúp mình nhé!`,
  ].join('\n');
}

export function buildTableBookingMessage(tableLabel: string, seats: number): string {
  return [
    `Xin chào ${SHOP_CONTACT.shopName} ☕`,
    `Mình muốn đặt bàn trước qua web 3D:`,
    `- Vị trí mong muốn: ${tableLabel} (${seats} chỗ)`,
    `- Thời gian dự kiến: ...`,
    `- Số người: ${seats}`,
    `Cảm ơn tiệm nhé!`,
  ].join('\n');
}

export function buildCustomBouquetMessage(
  items: Array<{ nameVi: string; count: number }>,
  wrapLabel: string,
  cardNote: string,
  totalVnd: number,
): string {
  const flowerLines = items.map((i) => `  • ${i.nameVi} × ${i.count} cành`).join('\n');
  return [
    `Xin chào ${SHOP_CONTACT.shopName} 💐`,
    `Mình vừa tự phối một bó hoa trên Bloom & Brew 3D:`,
    flowerLines,
    `- Giấy gói: ${wrapLabel}`,
    cardNote.trim() ? `- Lời chúc thiệp: "${cardNote.trim()}"` : null,
    `- Tổng dự kiến: ${formatVnd(totalVnd)}`,
    `Nhờ tiệm xác nhận và báo lịch giao giúp mình nhé!`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildUnifiedCartMessage(
  items: CartItem[],
  tableBooking: TableBookingDraft | null,
  pickupTime: string,
  customerNote: string,
): string {
  const lines: string[] = [`Xin chào ${SHOP_CONTACT.shopName} 🌸☕`, `Mình muốn đặt đơn tổng hợp qua web:`];

  if (items.length > 0) {
    lines.push('📦 Danh sách món & hoa:');
    for (const item of items) {
      const detail = item.detailVi ? ` (${item.detailVi})` : '';
      lines.push(
        `  • ${item.titleVi}${detail} × ${item.quantity} = ${formatVnd(item.unitPriceVnd * item.quantity)}`,
      );
    }
  }

  if (tableBooking) {
    lines.push(`🪑 Đặt bàn: ${tableBooking.tableLabel} (${tableBooking.seats} chỗ)`);
  }
  if (pickupTime.trim()) {
    lines.push(`🕒 Thời gian nhận / đến quán: ${pickupTime.trim()}`);
  }
  if (customerNote.trim()) {
    lines.push(`💌 Ghi chú / Lời chúc: "${customerNote.trim()}"`);
  }

  const totalVnd = items.reduce((sum, i) => sum + i.unitPriceVnd * i.quantity, 0);
  if (items.length > 0) {
    lines.push(`💰 Tạm tính: ${formatVnd(totalVnd)}`);
  }
  lines.push(`Nhờ tiệm xác nhận giúp mình nhé!`);
  return lines.join('\n');
}

export async function copyAndOpenZalo(message: string): Promise<boolean> {
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(message);
      copied = true;
    }
  } catch {
    copied = false;
  }
  window.open(SHOP_CONTACT.zaloUrl, '_blank', 'noopener,noreferrer');
  return copied;
}
