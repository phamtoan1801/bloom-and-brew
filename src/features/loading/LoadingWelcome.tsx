import { Heart, Layers, Sparkles, Volume2 } from 'lucide-react';
import { audioManager } from '../../services/audioManager';
import { useAudioStore } from '../../stores/useAudioStore';
import { useSceneStore } from '../../stores/useSceneStore';

export function LoadingWelcome() {
  const isSceneReady = useSceneStore((s) => s.isSceneReady);
  const showWelcomeOverlay = useSceneStore((s) => s.showWelcomeOverlay);
  const dismissWelcome = useSceneStore((s) => s.dismissWelcome);
  const setRenderMode = useSceneStore((s) => s.setRenderMode);
  const setAudioEnabled = useAudioStore((s) => s.setEnabled);
  const audioEnabled = useAudioStore((s) => s.enabled);
  const masterVolume = useAudioStore((s) => s.masterVolume);
  const bgmVolume = useAudioStore((s) => s.bgmVolume);
  const ambientVolume = useAudioStore((s) => s.ambientVolume);
  const sfxVolume = useAudioStore((s) => s.sfxVolume);
  const uiVolume = useAudioStore((s) => s.uiVolume);
  const musicTrack = useAudioStore((s) => s.musicTrack);

  if (!showWelcomeOverlay) return null;

  const handleStart3D = (withAudio: boolean) => {
    if (withAudio && !audioEnabled) {
      audioManager.start(bgmVolume, ambientVolume, masterVolume, sfxVolume, uiVolume);
      audioManager.setMusicTrack(musicTrack);
      setAudioEnabled(true);
    }
    dismissWelcome();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#FDF8F3]/95 p-4 backdrop-blur-md">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E7D8C9] bg-white/95 shadow-2xl">
        <div className="relative h-32 w-full">
          <img
            src="/images/brand/banner-hero.jpg"
            alt="Bloom & Brew Interior"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/25 to-transparent" />
          <img
            src="/images/brand/logo-main.jpg"
            alt="Bloom & Brew Logo"
            className="absolute -bottom-5 left-1/2 h-16 w-16 -translate-x-1/2 rounded-2xl border-2 border-white bg-white object-cover shadow-lg"
          />
        </div>

        <div className="p-6 pt-8 sm:px-8 sm:pb-8">

        <div className="text-center">
          <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FCE9ED] px-3 py-1 text-[11px] font-semibold text-[#9E4255]">
            <Heart className="h-3 w-3 fill-current" />
            Món quà nhỏ dành tặng người thương
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A27B5C]">
            Tiệm Hoa Tươi &amp; Cà Phê 3D
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#4A3228]">Bloom &amp; Brew</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6E5346]">
            Một góc tiệm hoa ngập nắng và hương cà phê ấm áp — nơi em có thể dạo bước ngắm hoa dưới
            ánh Sáng · Chiều · Tối, bày trí lại góc quán nhỏ và tự tay gói những bó hoa xinh xắn.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF3EB] p-3 text-center text-xs text-[#6E5346]">
          <div>
            <span className="block font-semibold text-[#4A3228]">Đi tự do</span>
            <span>WASD / Vuốt</span>
          </div>
          <div>
            <span className="block font-semibold text-[#4A3228]">Chạm vật thể</span>
            <span>Xem hoa &amp; menu</span>
          </div>
          <div>
            <span className="block font-semibold text-[#4A3228]">Chủ tiệm</span>
            <span>Đổi layout &amp; mét</span>
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          {!isSceneReady ? (
            <div className="space-y-2">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE5DA]">
                <div className="h-full w-3/4 animate-pulse rounded-full bg-gradient-to-r from-[#E88B9C] to-[#C89B7B]" />
              </div>
              <p className="text-center text-xs text-[#8D6E5D]">
                Đang chuẩn bị không gian 3D &amp; ánh sáng...
              </p>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleStart3D(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4A3228] px-5 py-3.5 text-sm font-semibold text-[#FDF8F3] shadow-lg transition hover:bg-[#3A251D] active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4 text-[#F4D4D4]" />
                Bắt đầu tham quan 3D (kèm nhạc nhẹ)
                <Volume2 className="h-4 w-4 opacity-80" />
              </button>
              <button
                type="button"
                onClick={() => handleStart3D(false)}
                className="w-full rounded-2xl border border-[#E2D2C3] bg-[#FDF8F3] px-5 py-2.5 text-xs font-medium text-[#5E4235] transition hover:bg-[#F5EADF]"
              >
                Vào tham quan 3D (tắt tiếng)
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setRenderMode('2d', 'Bạn đã chọn chế độ bản đồ 2D & ảnh thực tế.')}
            className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-[#8C6957] underline-offset-4 hover:text-[#4A3228] hover:underline"
          >
            <Layers className="h-3.5 w-3.5" />
            Xem Sơ đồ Mặt bằng 2D &amp; Bộ Ảnh Thực Tế
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
