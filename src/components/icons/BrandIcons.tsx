import type { ReactNode } from 'react';

export interface BespokeSvgIconSpec {
  id: string;
  nameVi: string;
  category: string;
  svgRaw: string;
  render: (className?: string) => ReactNode;
}

interface IconDef {
  id: string;
  nameVi: string;
  category: string;
  paths: string;
}

const ICON_DEFS: IconDef[] = [
  {
    id: 'rose',
    nameVi: 'Hoa Hồng Kem',
    category: 'Hoa tươi',
    paths:
      '<circle cx="12" cy="10" r="5" fill="#F4D4D4" stroke="#4A3228" stroke-width="1.6"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2.8-2.5 2.8S9.5 11.3 9.5 9.5Z" fill="#C95F73"/><path d="M12 15v6M12 18c-2 0-3-1-3-2.5M12 19c2 0 3-1 3-2.5" stroke="#4A3228" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'tulip',
    nameVi: 'Tulip Cam Đào',
    category: 'Hoa tươi',
    paths:
      '<path d="M8 6c0 4 1.5 6.5 4 6.5S16 10 16 6l-2 2-2-3-2 3-2-2Z" fill="#F49A7A" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 12.5V21M12 17c-2.5 0-4-1.5-4-3" stroke="#4A3228" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'sunflower',
    nameVi: 'Hướng Dương',
    category: 'Hoa tươi',
    paths:
      '<circle cx="12" cy="11" r="6" fill="#F6D57A" stroke="#4A3228" stroke-width="1.5" stroke-dasharray="2.5 1.8"/><circle cx="12" cy="11" r="3" fill="#5C3A21"/><path d="M12 17v4" stroke="#4A3228" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'lavender',
    nameVi: 'Oải Hương Tím',
    category: 'Hoa khô',
    paths:
      '<path d="M12 4v17" stroke="#4A3228" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="7" r="1.4" fill="#9B82C9"/><circle cx="14" cy="7" r="1.4" fill="#9B82C9"/><circle cx="10" cy="10.5" r="1.5" fill="#B59EE0"/><circle cx="14" cy="10.5" r="1.5" fill="#B59EE0"/><circle cx="12" cy="5" r="1.4" fill="#9B82C9"/>',
  },
  {
    id: 'bouquet',
    nameVi: 'Bó Hoa Giấy Hàn',
    category: 'Dịch vụ',
    paths:
      '<path d="M7 11l5 10 5-10H7Z" fill="#F5EADF" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9.5" cy="8.5" r="2.2" fill="#E88B9C"/><circle cx="14.5" cy="8.5" r="2.2" fill="#F49A7A"/><circle cx="12" cy="6.5" r="2.2" fill="#9BB09E"/>',
  },
  {
    id: 'latte',
    nameVi: 'Rose Latte',
    category: 'Cà phê',
    paths:
      '<path d="M5 10h10v5a5 5 0 0 1-10 0v-5Z" fill="#EFE0D0" stroke="#4A3228" stroke-width="1.6"/><path d="M15 11h2a2 2 0 0 1 0 4h-2" stroke="#4A3228" stroke-width="1.6"/><path d="M8 6.5c0-1 1-1.5 1-2.5M12 6.5c0-1 1-1.5 1-2.5" stroke="#C95F73" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'croissant',
    nameVi: 'Bánh Bơ Pháp',
    category: 'Bánh ngọt',
    paths:
      '<ellipse cx="12" cy="13" rx="7" ry="4" fill="#E8B87D" stroke="#4A3228" stroke-width="1.6"/><path d="M9 9.8v6.4M15 9.8v6.4" stroke="#4A3228" stroke-width="1.4"/>',
  },
  {
    id: 'vase',
    nameVi: 'Bình Gốm Thủ Công',
    category: 'Không gian',
    paths:
      '<path d="M9 6h6l-1 4c2 2 2 6 0 9H10c-2-3-2-7 0-9L9 6Z" fill="#DCE8DD" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/>',
  },
  {
    id: 'bell',
    nameVi: 'Chuông Cửa Tiệm',
    category: 'Trải nghiệm',
    paths:
      '<path d="M18 15H6l1.5-5a4.5 4.5 0 0 1 9 0L18 15Z" fill="#F2D49B" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="17.5" r="1.5" fill="#4A3228"/>',
  },
  {
    id: 'ribbon',
    nameVi: 'Nơ Gói Quà',
    category: 'Đóng gói',
    paths:
      '<rect x="5" y="10" width="14" height="9" rx="2" fill="#FCE6EB" stroke="#4A3228" stroke-width="1.6"/><path d="M12 10v9M5 14h14M12 10c-1.5-3-4-3-4-1.5S10.5 10 12 10Zm0 0c1.5-3 4-3 4-1.5S13.5 10 12 10Z" stroke="#C95F73" stroke-width="1.5"/>',
  },
  {
    id: 'leaf',
    nameVi: 'Lá Khuynh Diệp',
    category: 'Thực vật',
    paths:
      '<path d="M6 18C6 10 11 5 18 6c1 7-4 12-12 12Z" fill="#9BB09E" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 18l9-9" stroke="#4A3228" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'heart',
    nameVi: 'Thiệp Kỷ Niệm',
    category: 'Quà tặng',
    paths:
      '<path d="M12 19s-6.5-4.1-6.5-8.5A3.6 3.6 0 0 1 12 8.2a3.6 3.6 0 0 1 6.5 2.3C18.5 14.9 12 19 12 19Z" fill="#E88B9C" stroke="#4A3228" stroke-width="1.6" stroke-linejoin="round"/>',
  },
];

function makeIconSpec(def: IconDef): BespokeSvgIconSpec {
  const svgRaw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${def.paths}</svg>`;
  return {
    id: def.id,
    nameVi: def.nameVi,
    category: def.category,
    svgRaw,
    render: (className = 'h-6 w-6') => (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        dangerouslySetInnerHTML={{ __html: def.paths }}
      />
    ),
  };
}

export const BRAND_SVG_ICONS: BespokeSvgIconSpec[] = ICON_DEFS.map(makeIconSpec);
