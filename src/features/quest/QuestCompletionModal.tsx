import { useEffect, useState } from 'react';
import { Flower2, Heart, RotateCcw, Sparkles, X } from 'lucide-react';
import { audioManager } from '../../services/audioManager';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useQuestStore } from '../../stores/useQuestStore';
import { useVfxStore } from '../../stores/useVfxStore';

export function QuestCompletionModal() {
  const completed = useQuestStore((s) => s.completed);
  const resetQuest = useQuestStore((s) => s.resetQuest);
  const openPanel = useInteractionStore((s) => s.openPanel);
  const [open, setOpen] = useState(false);
  const [celebratedThisRun, setCelebratedThisRun] = useState(false);

  const allDone = Object.values(completed).every(Boolean);

  useEffect(() => {
    if (allDone && !celebratedThisRun) {
      setCelebratedThisRun(true);
      setOpen(true);
      audioManager.playCelebrationChime();
      useVfxStore.getState().triggerBurst([0, 2.2, 0], '#F4B8C4');
    } else if (!allDone && celebratedThisRun) {
      setCelebratedThisRun(false);
    }
  }, [allDone, celebratedThisRun]);

  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#2A1B14]/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#EDD0D6] bg-[#FDF8F3] p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Đóng thiệp kỷ niệm"
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E4D3C2]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE6EB] text-[#C95F73] shadow-sm">
          <Heart className="h-7 w-7 fill-[#C95F73]" />
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A27B5C]">
          Kỷ niệm Bloom &amp; Brew 3D
        </p>
        <h2 className="mt-1 font-serif text-2xl font-bold text-[#4A3228]">
          Trọn Vẹn 5 Khoảnh Khắc
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#6E5346]">
          Bạn đã dạo bước qua con phố hoa, thưởng thức cà phê, ngắm phố từ ban công lầu 2 và tự tay
          chọn bó hoa tươi tại Bloom &amp; Brew.
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openPanel('love-letter');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#B84E64] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#9F3D52]"
          >
            <Heart className="h-4 w-4 fill-white" />
            Mở Thiệp Bí Mật Dành Tặng Nhơn
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openPanel('bouquet');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E2D2C3] bg-white px-4 py-2.5 text-sm font-semibold text-[#4A3228] transition hover:bg-[#FAF1E6]"
          >
            <Flower2 className="h-4 w-4 text-[#B84E64]" />
            Mở Studio Gói Hoa Lại
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#4A3228] px-4 py-2.5 text-xs font-semibold text-[#FDF8F3] transition hover:bg-[#3A251D]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tiếp tục dạo chơi
            </button>
            <button
              type="button"
              onClick={() => {
                resetQuest();
                setOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E2D2C3] bg-white px-4 py-2.5 text-xs font-semibold text-[#5E4235] transition hover:bg-[#F5EADF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Chơi lại
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
