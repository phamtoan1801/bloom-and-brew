import { useEffect, useState } from 'react';
import {
  Award,
  Copy,
  Download,
  ExternalLink,
  Image,
  Layers,
  Palette,
  Presentation,
  Sparkles,
  X,
} from 'lucide-react';
import { BRAND_SVG_ICONS } from '../../components/icons/BrandIcons';
import { localShopRepository } from '../../data/repository';
import { useInteractionStore } from '../../stores/useInteractionStore';

type BrandTab = 'logo' | 'tokens' | 'cip' | 'icons' | 'social' | 'slides';

const LOGO_STYLE_MATRIX = [
  { name: '01 · Vintage Botanical Emblem (Chính thức)', desc: 'Vòng nguyệt quế lá khuynh diệp, hoa hồng kem & tách espresso nét khắc mảnh.' },
  { name: '02 · Minimalist Continuous Line', desc: 'Một nét liền thanh mảnh dùng dập nổi nhũ vàng trên giấy gói hoa Hàn Quốc.' },
  { name: '03 · Monogram Crest (B&B)', desc: 'Chữ lồng cổ điển khắc trên con dấu sáp niêm phong phong bì thiệp tặng.' },
  { name: '04 · Hand-Drawn Watercolor', desc: 'Màu nước pastel nhẹ nhàng in trên nhãn lọ trà hoa cúc & nến thơm.' },
  { name: '05 · Modern Editorial Serif', desc: 'Wordmark thanh lịch dùng cho tiêu đề Website, thực đơn & Slide thuyết trình.' },
  { name: '06 · Korean Pastel Stamp', desc: 'Con dấu tròn mộc mạc đóng trên thẻ tích điểm (10 ly tặng 1 bó hoa nhỏ).' },
];

const CIP_SPECS = [
  { title: 'Ly giấy Kraft & Sleeve Hoa', spec: 'Ly 12oz/16oz kèm đai hồng phấn dập nổi logo, chống nóng 2 lớp.' },
  { title: 'Name Card & Thẻ Tích Điểm', spec: 'Giấy mỹ thuật Cotton 350gsm kem ấm, bo góc 4mm, ép kim nâu đồng.' },
  { title: 'Thiệp Chúc & Dấu Sáp Hồng', spec: 'Phong bì giấy gân cổ điển kèm con dấu sáp hồng phấn thủ công.' },
  { title: 'Tạp Dề Florist & Barista', spec: 'Vải Linen tự nhiên tông Sage-Beige thêu chữ nổi Bloom & Brew.' },
  { title: 'Túi Tote Vải Bố Tái Sử Dụng', spec: 'Canvas mộc 14oz in lụa biểu tượng hoa hồng & hạt cà phê.' },
  { title: 'Giấy Gói & Ruy-băng Lụa', spec: 'Giấy mờ chống thấm kiểu Hàn phối nơ satin hồng/kem in tên thương hiệu.' },
];

export function BrandKitModal() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const showToast = useInteractionStore((s) => s.showToast);

  const [tab, setTab] = useState<BrandTab>('logo');

  useEffect(() => {
    if (activePanel !== 'brand') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'brand') return null;

  const flowers = localShopRepository.getFlowers().slice(0, 3);
  const drinks = localShopRepository.getMenu().filter((m) => m.isSignature).slice(0, 3);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Đã sao chép ${label}!`);
    } catch {
      showToast(`Đã chọn ${label}`);
    }
  };

  const handleDownloadSvg = (id: string, svgRaw: string) => {
    const blob = new Blob([svgRaw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bloom-and-brew-${id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã tải icon ${id}.svg!`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bộ nhận diện thương hiệu Bloom & Brew"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#2A1B14]/60 p-2 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#E6D7C8] bg-[#FDF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6D7C8] bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <img
              src="/images/brand/logo-main.jpg"
              alt="Bloom & Brew Logo"
              className="h-11 w-11 rounded-2xl border border-[#E6D7C8] object-cover shadow-sm"
            />
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#EBF3EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#3B5E40]">
                <Award className="h-3 w-3" />
                Hệ Thống Thiết Kế Thương Hiệu (/design)
              </div>
              <h2 className="font-serif text-lg font-bold text-[#4A3228] sm:text-xl">
                Bloom &amp; Brew — Brand Identity (Founder: Đặng Việt Nhơn)
              </h2>
              <p className="text-[11px] text-[#7C5F50]">
                24 Trương Văn Thành, P. Tăng Nhơn Phú, TP. HCM · Quà tặng từ Lưu Phạm Toàn
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closePanels}
            aria-label="Đóng"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E2D2C2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#E6D7C8] bg-[#FAF3EB] px-4 py-2">
          {(
            [
              { id: 'logo', label: 'Logo AI & 55 Phong cách', Icon: Sparkles },
              { id: 'tokens', label: 'Design Tokens 3 Lớp', Icon: Palette },
              { id: 'cip', label: 'Bộ CIP Mockups', Icon: Layers },
              { id: 'icons', label: '12 Icon SVG', Icon: Award },
              { id: 'social', label: 'Banner & Mạng xã hội', Icon: Image },
              { id: 'slides', label: 'Slide HTML (Chart.js)', Icon: Presentation },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                tab === id
                  ? 'bg-[#4A3228] text-[#FDF8F3] shadow-sm'
                  : 'text-[#5C4033] hover:bg-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'logo' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Primary Logo on Pure White */}
                <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E6D7C8] bg-white p-5 text-center shadow-sm">
                  <img
                    src="/images/brand/logo-main.jpg"
                    alt="Primary AI Logo"
                    className="h-44 w-44 object-contain"
                  />
                  <span className="mt-2 text-xs font-bold text-[#4A3228]">
                    Bản chuẩn nền trắng (#FFFFFF)
                  </span>
                </div>

                {/* Warm Cream Card Variant */}
                <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E6D7C8] bg-[#FAF1E6] p-5 text-center shadow-sm">
                  <div className="overflow-hidden rounded-full border-4 border-white shadow-md">
                    <img
                      src="/images/brand/logo-main.jpg"
                      alt="Seal Crest"
                      className="h-36 w-36 object-cover"
                    />
                  </div>
                  <span className="mt-3 text-xs font-bold text-[#4A3228]">
                    Huy hiệu tròn bảng hiệu &amp; tem hoa
                  </span>
                </div>

                {/* Espresso Dark Brand Story Card */}
                <div className="flex flex-col justify-between rounded-3xl bg-[#4A3228] p-5 text-[#FDF8F3] shadow-md">
                  <div>
                    <span className="rounded-full bg-[#C95F73] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      Brand Voice
                    </span>
                    <h3 className="mt-2 font-serif text-lg font-bold">
                      The Lover &amp; The Artisan
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#EAD8C9]">
                      Kết hợp nét lãng mạn của vườn hoa Đà Lạt buổi sớm với sự tỉ mỉ của nghệ thuật
                      pha chế cà phê thủ công — tạo nên món quà ấm áp gửi trao người thương.
                    </p>
                  </div>
                  <div className="mt-4 border-t border-white/15 pt-3 text-[11px] text-[#E8CFC0]">
                    Font tiêu đề: <strong>Playfair Display / Georgia</strong> · Nội dung:{' '}
                    <strong>Plus Jakarta Sans</strong>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
                  Hệ 6 Biến Thể Chọn Lọc Từ Thư Viện 55 Phong Cách Logo AI
                </h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {LOGO_STYLE_MATRIX.map((st) => (
                    <div
                      key={st.name}
                      className="rounded-2xl border border-[#E6D7C8] bg-white p-3.5 shadow-sm"
                    >
                      <div className="text-xs font-bold text-[#4A3228]">{st.name}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#6E5346]">{st.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'tokens' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#E6D7C8] bg-white p-4">
                <h3 className="font-serif text-base font-bold text-[#4A3228]">
                  Kiến Trúc Token 3 Lớp (Primitive → Semantic → Component)
                </h3>
                <p className="mt-1 text-xs text-[#6E5346]">
                  Đồng bộ từ <code>assets/design-tokens.json</code> sang{' '}
                  <code>src/styles/design-tokens.css</code> và Slide HTML. Bấm vào bất kỳ token nào
                  để sao chép biến CSS.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {[
                    { token: '--color-primary', hex: '#4A3228', name: 'Espresso Roast' },
                    { token: '--color-accent', hex: '#C95F73', name: 'Pastel Rose' },
                    { token: '--color-botanical', hex: '#7A9E7E', name: 'Eucalyptus Sage' },
                    { token: '--color-warm-craft', hex: '#C87D55', name: 'Golden Croissant' },
                    { token: '--color-bg', hex: '#FDF8F3', name: 'Warm Oat Cream' },
                  ].map((sw) => (
                    <button
                      key={sw.token}
                      type="button"
                      onClick={() => handleCopy(`var(${sw.token})`, sw.token)}
                      className="group rounded-2xl border border-[#E6D7C8] bg-[#FDF8F3] p-2.5 text-left transition hover:border-[#4A3228]"
                    >
                      <div
                        className="h-14 w-full rounded-xl border border-black/10 shadow-inner"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <div className="mt-2 text-xs font-bold text-[#4A3228]">{sw.name}</div>
                      <div className="flex items-center justify-between text-[10px] text-[#7C5E4E]">
                        <code>{sw.token}</code>
                        <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-[#E6D7C8] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase text-[#9E4255]">
                    Layer 1 · Primitive
                  </div>
                  <pre className="mt-2 overflow-x-auto text-[11px] text-[#4A3228]">
{`--primitive-espresso-800: #4A3228;
--primitive-blush-500: #C95F73;
--primitive-sage-500: #7A9E7E;
--primitive-cream-50: #FDF8F3;`}
                  </pre>
                </div>
                <div className="rounded-2xl border border-[#E6D7C8] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase text-[#3B5E40]">
                    Layer 2 · Semantic
                  </div>
                  <pre className="mt-2 overflow-x-auto text-[11px] text-[#4A3228]">
{`--color-primary: var(--primitive-espresso-800);
--color-accent: var(--primitive-blush-500);
--color-botanical: var(--primitive-sage-500);
--color-bg: var(--primitive-cream-50);`}
                  </pre>
                </div>
                <div className="rounded-2xl border border-[#E6D7C8] bg-white p-4">
                  <div className="text-[11px] font-bold uppercase text-[#C87D55]">
                    Layer 3 · Component
                  </div>
                  <pre className="mt-2 overflow-x-auto text-[11px] text-[#4A3228]">
{`--slide-bg: var(--color-bg);
--button-primary-bg: var(--color-primary);
--button-floral-bg: var(--color-accent);
--card-radius: var(--radius-xl);`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === 'cip' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="overflow-hidden rounded-3xl border border-[#E6D7C8] bg-white shadow-sm">
                  <img
                    src="/images/brand/cip-cup-sleeve.jpg"
                    alt="CIP Takeaway Cup & Greeting Card"
                    className="h-60 w-full object-cover"
                  />
                  <div className="p-4">
                    <h4 className="font-serif text-base font-bold text-[#4A3228]">
                      CIP Mockup #1 — Bao Bì Cà Phê, Hoa Tươi &amp; Thiệp Đóng Dấu Sáp
                    </h4>
                    <p className="mt-1 text-xs text-[#6E5346]">
                      Ly giấy kraft thân thiện môi trường kèm sleeve hồng phấn dập nổi biểu tượng
                      hoa hồng &amp; phong bì thiệp chúc niêm sáp thủ công.
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-3xl border border-[#E6D7C8] bg-white shadow-sm">
                  <img
                    src="/images/brand/cip-cards-apron.jpg"
                    alt="CIP Apron, Tote Bag & Stationery"
                    className="h-60 w-full object-cover"
                  />
                  <div className="p-4">
                    <h4 className="font-serif text-base font-bold text-[#4A3228]">
                      CIP Mockup #2 — Đồng Phục Tạp Dề Linen, Túi Tote &amp; Ấn Phẩm Thẻ
                    </h4>
                    <p className="mt-1 text-xs text-[#6E5346]">
                      Tạp dề linen cho Florist, túi vải canvas tái sử dụng, name card cotton và thẻ
                      tích điểm đóng dấu hoa.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {CIP_SPECS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#E6D7C8] bg-white p-3.5 shadow-sm"
                  >
                    <div className="text-xs font-bold text-[#4A3228]">{item.title}</div>
                    <p className="mt-1 text-[11px] text-[#6E5346]">{item.spec}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'icons' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#6E5346]">
                  Bộ <strong>12 Icon SVG Duotone</strong> thiết kế riêng cho Bloom &amp; Brew (viewBox{' '}
                  <code>24×24</code>, nét tròn mềm mại). Bấm để chép mã hoặc tải file <code>.svg</code>.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {BRAND_SVG_ICONS.map((icon) => (
                  <div
                    key={icon.id}
                    className="flex flex-col items-center rounded-2xl border border-[#E6D7C8] bg-white p-3.5 text-center shadow-sm"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF8F3]">
                      {icon.render('h-9 w-9')}
                    </div>
                    <div className="mt-2 text-xs font-bold text-[#4A3228]">{icon.nameVi}</div>
                    <div className="text-[10px] font-medium text-[#8C6957]">{icon.category}</div>
                    <div className="mt-2.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(icon.svgRaw, icon.nameVi)}
                        className="flex items-center gap-1 rounded-lg bg-[#FAF1E6] px-2 py-1 text-[10px] font-semibold text-[#4A3228] hover:bg-[#EFE2D3]"
                      >
                        <Copy className="h-3 w-3" />
                        SVG
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSvg(icon.id, icon.svgRaw)}
                        className="flex items-center gap-1 rounded-lg bg-[#4A3228] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#3A251D]"
                      >
                        <Download className="h-3 w-3" />
                        Tải
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'social' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#6E5346]">
                  Bộ Banner Website, Facebook Cover &amp; bài đăng Instagram sử dụng ảnh chụp thật và
                  AI chuẩn bố cục vùng an toàn.
                </p>
                <a
                  href="/brand-kit/social-media.html"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A3228] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3A251D]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở trang Banner &amp; Social đầy đủ
                </a>
              </div>

              {/* Website Hero Banner Preview */}
              <div className="relative h-52 w-full overflow-hidden rounded-3xl border border-[#E6D7C8] shadow-md">
                <img
                  src="/images/brand/banner-hero.jpg"
                  alt="Hero Banner"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#2A1B14]/85 via-[#2A1B14]/45 to-transparent p-6 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#F4D4D4]">
                    Website Hero Banner · 1920 × 720
                  </span>
                  <h3 className="mt-1 max-w-md font-serif text-2xl font-bold">
                    Mỗi Đóa Hoa Là Một Lời Thương Dịu Dàng
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-white/90">
                    Không gian hoa tươi Đà Lạt &amp; cà phê specialty mở rộng 168 m².
                  </p>
                </div>
              </div>

              {/* Instagram Square Posts */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[...flowers.slice(0, 2), ...drinks.slice(0, 1)].map((item, idx) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-3xl border border-[#E6D7C8] shadow-sm"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.nameVi}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2A1B14]/90 via-[#2A1B14]/40 to-transparent p-4 text-white">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#F4D4D4]">
                        IG Post 1080×1080 · #{idx + 1}
                      </span>
                      <div className="font-serif text-base font-bold">{item.nameVi}</div>
                      <div className="text-[11px] opacity-90">Bloom &amp; Brew · Đà Lạt</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'slides' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#6E5346]">
                  Slide thuyết trình HTML tích hợp <strong>Design Tokens</strong> &amp; biểu đồ tương
                  tác <strong>Chart.js</strong> (dùng mũi tên hoặc nút chuyển slide).
                </p>
                <a
                  href="/brand-kit/slides.html"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C95F73] px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-[#B24D60]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở toàn màn hình Slide HTML
                </a>
              </div>

              <div className="h-[480px] w-full overflow-hidden rounded-2xl border border-[#E6D7C8] bg-white shadow-inner">
                <iframe
                  src="/brand-kit/slides.html"
                  title="Bloom & Brew Presentation Slides"
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
