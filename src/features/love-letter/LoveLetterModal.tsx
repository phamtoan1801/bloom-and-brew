import { useEffect } from 'react';
import { Flower2, Heart, Sparkles, X } from 'lucide-react';
import { audioManager } from '../../services/audioManager';
import { useInteractionStore } from '../../stores/useInteractionStore';

export function LoveLetterModal() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const openPanel = useInteractionStore((s) => s.openPanel);

  useEffect(() => {
    if (activePanel !== 'love-letter') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'love-letter') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="love-letter-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#2A1B14]/60 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#E8D5D8] bg-[#FDF8F3] p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={closePanels}
          aria-label="Đóng thiệp bí mật"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] transition hover:bg-[#E4D3C2]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Wax Seal Emblem */}
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#F5D6DC] bg-[#B84E64] text-white shadow-md">
          <Heart className="h-6 w-6 fill-white" />
        </div>

        <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-[#B84E64]">
          Thiệp Bí Mật · Bloom &amp; Brew
        </p>
        <h2
          id="love-letter-title"
          className="mt-1.5 text-center font-serif text-2xl font-bold leading-snug text-[#3D281F]"
        >
          Gửi Đặng Việt Nhơn — Chủ nhân của Bloom &amp; Brew
        </h2>

        <div className="mt-5 space-y-3 rounded-2xl border border-[#EFE2D5] bg-white/85 p-5 text-sm leading-relaxed text-[#4A3228] shadow-inner">
          <p>
            Nhơn thương mến,
          </p>
          <p>
            Tiệm hoa tươi và quán cà phê hai tầng này được dựng lên từ từng chi tiết nhỏ mà bạn
            yêu thích: mùi hương hoa sớm mai ở tầng một, góc thưởng trà ngập nắng lầu hai, ánh đèn
            ban công ngắm phố và hai bé mèo Mochi – Latte luôn quấn quýt.
          </p>
          <p>
            Mong rằng mỗi ngày của bạn đều dịu dàng như nắng sớm trên con phố hoa, và mọi ước mơ
            của chúng mình sẽ sớm thành hiện thực tại <span className="font-semibold">24 Trương Văn Thành</span>.
          </p>
          <div className="pt-2 text-right font-serif italic text-[#8E3A4D]">
            Thương tặng em,<br />
            <span className="font-bold not-italic text-[#3D281F]">Lưu Phạm Toàn</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playClickPop();
              openPanel('bouquet');
            }}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#B84E64] px-4 text-sm font-semibold text-white shadow-md transition hover:bg-[#9F3D52]"
          >
            <Flower2 className="h-4 w-4" />
            Tự cắm bó hoa tặng Nhơn
          </button>
          <button
            type="button"
            onClick={closePanels}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#DFCFC0] bg-white px-4 text-xs font-semibold text-[#4A3228] transition hover:bg-[#FAF1E6]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B84E64]" />
            Đóng thiệp
          </button>
        </div>
      </div>
    </div>
  );
}
