import { useEffect, useState } from 'react';
import {
  Activity,
  Gamepad2,
  Monitor,
  Music2,
  RotateCcw,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import { RangeSlider, SectionHeader, SwitchControl } from '../../components/ui/GameControls';
import { audioManager } from '../../services/audioManager';
import { type MusicTrackId, useAudioStore } from '../../stores/useAudioStore';
import { type QualityPreset, useGameConfigStore } from '../../stores/useGameConfigStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useSceneStore, type WeatherMode } from '../../stores/useSceneStore';

type SettingsTab = 'graphics' | 'audio' | 'controls';

const QUALITY_CARDS: Array<{ id: QualityPreset; title: string; desc: string }> = [
  { id: 'low', title: 'Siêu Mượt', desc: 'DPR 1.0x · Tắt bóng đổ · Phù hợp máy yếu' },
  { id: 'mid', title: 'Cân Bằng', desc: 'DPR 1.25x · Bóng tiếp xúc · Hiệu ứng nhẹ' },
  { id: 'high', title: 'Cao Cấp', desc: 'DPR 1.5x · Bóng mềm · Hoa bay & tia nắng' },
  { id: 'ultra', title: 'Ultra Cinema', desc: 'DPR 2.0x · Bóng 2048px · Tối đa chi tiết' },
];

const MUSIC_TRACKS: Array<{ id: MusicTrackId; title: string; mood: string }> = [
  { id: 'jazz_lofi', title: 'Piano Jazz Lầu 2', mood: 'Rhodes 9th ấm áp & trống chổi nhẹ' },
  { id: 'acoustic_morning', title: 'Guitar Gỗ Sớm Mai', mood: 'Giai điệu acoustic rải dây dịu êm' },
  { id: 'evening_waltz', title: 'Bản Waltz Ánh Đèn Phố', mood: 'Hộp nhạc Celesta & dây đàn lãng mạn' },
];

export function SettingsModal() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const showToast = useInteractionStore((s) => s.showToast);
  const weather = useSceneStore((s) => s.weather);
  const setWeather = useSceneStore((s) => s.setWeather);

  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const dprCap = useGameConfigStore((s) => s.dprCap);
  const shadowsEnabled = useGameConfigStore((s) => s.shadowsEnabled);
  const vfxEnabled = useGameConfigStore((s) => s.vfxEnabled);
  const bloomEnabled = useGameConfigStore((s) => s.bloomEnabled);
  const adaptiveDpr = useGameConfigStore((s) => s.adaptiveDpr);
  const reducedMotion = useGameConfigStore((s) => s.reducedMotion);
  const showPerfHud = useGameConfigStore((s) => s.showPerfHud);
  const fov = useGameConfigStore((s) => s.fov);
  const walkSpeed = useGameConfigStore((s) => s.walkSpeed);
  const mouseSensitivity = useGameConfigStore((s) => s.mouseSensitivity);
  const headBobEnabled = useGameConfigStore((s) => s.headBobEnabled);

  const applyQualityPreset = useGameConfigStore((s) => s.applyQualityPreset);
  const setDprCap = useGameConfigStore((s) => s.setDprCap);
  const setShadowsEnabled = useGameConfigStore((s) => s.setShadowsEnabled);
  const setVfxEnabled = useGameConfigStore((s) => s.setVfxEnabled);
  const setBloomEnabled = useGameConfigStore((s) => s.setBloomEnabled);
  const setAdaptiveDpr = useGameConfigStore((s) => s.setAdaptiveDpr);
  const setReducedMotion = useGameConfigStore((s) => s.setReducedMotion);
  const setShowPerfHud = useGameConfigStore((s) => s.setShowPerfHud);
  const setFov = useGameConfigStore((s) => s.setFov);
  const setWalkSpeed = useGameConfigStore((s) => s.setWalkSpeed);
  const setMouseSensitivity = useGameConfigStore((s) => s.setMouseSensitivity);
  const setHeadBobEnabled = useGameConfigStore((s) => s.setHeadBobEnabled);
  const resetDefaults = useGameConfigStore((s) => s.resetDefaults);

  const audioEnabled = useAudioStore((s) => s.enabled);
  const masterVolume = useAudioStore((s) => s.masterVolume);
  const bgmVolume = useAudioStore((s) => s.bgmVolume);
  const ambientVolume = useAudioStore((s) => s.ambientVolume);
  const sfxVolume = useAudioStore((s) => s.sfxVolume);
  const uiVolume = useAudioStore((s) => s.uiVolume);
  const musicTrack = useAudioStore((s) => s.musicTrack);

  const setAudioEnabled = useAudioStore((s) => s.setEnabled);
  const setUserMuted = useAudioStore((s) => s.setUserMuted);
  const setMasterVolume = useAudioStore((s) => s.setMasterVolume);
  const setBgmVolume = useAudioStore((s) => s.setBgmVolume);
  const setAmbientVolume = useAudioStore((s) => s.setAmbientVolume);
  const setSfxVolume = useAudioStore((s) => s.setSfxVolume);
  const setUiVolume = useAudioStore((s) => s.setUiVolume);
  const setMusicTrack = useAudioStore((s) => s.setMusicTrack);

  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [liveStats, setLiveStats] = useState(window.__BLOOM_STATS__ ?? null);

  useEffect(() => {
    if (activePanel !== 'settings') return;
    if (window.__BLOOM_STATS__) setLiveStats({ ...window.__BLOOM_STATS__ });
    const id = window.setInterval(() => {
      if (window.__BLOOM_STATS__) setLiveStats({ ...window.__BLOOM_STATS__ });
    }, 400);
    return () => window.clearInterval(id);
  }, [activePanel]);

  useEffect(() => {
    if (activePanel !== 'settings') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'settings') return null;

  const syncAudioVolumes = (patch: Partial<{ master: number; bgm: number; ambient: number; sfx: number; ui: number }>) => {
    audioManager.setAllVolumes({
      master: patch.master ?? masterVolume,
      bgm: patch.bgm ?? bgmVolume,
      ambient: patch.ambient ?? ambientVolume,
      sfx: patch.sfx ?? sfxVolume,
      ui: patch.ui ?? uiVolume,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt cấu hình game và âm thanh"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#2A1B14]/60 p-2 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#E6D7C8] bg-[#FDF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6D7C8] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FAF1E6] text-[#4A3228]">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#4A3228]">
                Cài Đặt Cấu Hình Game &amp; Âm Thanh
              </h2>
              <p className="text-xs text-[#7A5E4E]">
                Tùy chỉnh chất lượng đồ họa 3D, bộ trộn âm thanh 5 kênh &amp; điều khiển nhân vật
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closePanels}
            aria-label="Đóng cài đặt"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228] hover:bg-[#E2D2C2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 border-b border-[#E6D7C8] bg-[#FAF3EB] px-4 py-2">
          {(
            [
              { id: 'graphics', label: 'Đồ họa & Hiệu năng', Icon: Monitor },
              { id: 'audio', label: 'Âm thanh 5 Kênh & Nhạc', Icon: Volume2 },
              { id: 'controls', label: 'Điều khiển & Trợ năng', Icon: Gamepad2 },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audioManager.playClickPop();
                setTab(id);
              }}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === id ? 'bg-[#4A3228] text-[#FDF8F3] shadow-sm' : 'text-[#5C4033] hover:bg-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'graphics' && (
            <div className="space-y-4">
              <SectionHeader
                title="Mức chất lượng đồ họa 3D"
                subtitle="Tự động cân chỉnh độ phân giải, bóng đổ mềm & hiệu ứng cánh hoa bay"
                icon={<Monitor className="h-4 w-4" />}
              />

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {QUALITY_CARDS.map((card) => {
                  const active = qualityPreset === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        audioManager.playClickPop();
                        applyQualityPreset(card.id);
                      }}
                      className={`rounded-2xl border p-3 text-left transition ${
                        active
                          ? 'border-[#4A3228] bg-[#4A3228] text-[#FDF8F3] shadow-md'
                          : 'border-[#E6D7C8] bg-white text-[#4A3228] hover:border-[#C89B7B]'
                      }`}
                    >
                      <div className="text-xs font-bold">{card.title}</div>
                      <div
                        className={`mt-1 text-[10px] leading-snug ${
                          active ? 'text-[#E8CFC0]' : 'text-[#7A5E4E]'
                        }`}
                      >
                        {card.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <RangeSlider
                  label="Độ sắc nét màn hình (DPR)"
                  value={dprCap}
                  min={0.85}
                  max={2.0}
                  step={0.05}
                  displayValue={`${dprCap.toFixed(2)}×`}
                  onChange={setDprCap}
                />
                <SwitchControl
                  label="Bóng đổ mặt trời & nội thất"
                  description="Bật bóng đổ mềm trên sàn gỗ và đường phố"
                  checked={shadowsEnabled}
                  onChange={setShadowsEnabled}
                />
                <SwitchControl
                  label="Hiệu ứng không khí (VFX)"
                  description="Cánh hoa bay ngoài ban công, khói cà phê & tia nắng"
                  checked={vfxEnabled}
                  onChange={setVfxEnabled}
                />
                <SwitchControl
                  label="Ánh sáng Bloom (Hậu kỳ)"
                  description="Quầng sáng ấm quanh đèn đồng buổi tối (tắt để tăng FPS)"
                  checked={bloomEnabled}
                  onChange={setBloomEnabled}
                />
                <SwitchControl
                  label="Tự động giữ mượt FPS (Adaptive DPR)"
                  description="Tự hạ độ phân giải nhẹ khi máy yếu để tránh giật khung hình"
                  checked={adaptiveDpr}
                  onChange={setAdaptiveDpr}
                />
                <SwitchControl
                  label="Hiển thị FPS & Thông số WebGL"
                  description="Hiện bảng đo FPS, Draw Calls & Triangles ở góc trên"
                  checked={showPerfHud}
                  onChange={setShowPerfHud}
                />
              </div>

              <div className="rounded-2xl border border-[#E6D7C8] bg-white p-3.5">
                <div className="mb-2 text-xs font-bold text-[#4A3228]">Thời tiết ngoài phố</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'clear', label: 'Nắng đẹp' },
                      { id: 'petals', label: 'Hoa rơi' },
                      { id: 'rain', label: 'Mưa nhẹ' },
                    ] as Array<{ id: WeatherMode; label: string }>
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setWeather(w.id);
                        audioManager.setWeather(w.id);
                        audioManager.playClickPop();
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        weather === w.id
                          ? 'border-[#4A3228] bg-[#4A3228] text-[#FDF8F3]'
                          : 'border-[#E6D7C8] bg-[#FAF3EB] text-[#4A3228] hover:bg-[#EFE4D8]'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Renderer Diagnostics */}
              <div className="rounded-2xl border border-[#E6D7C8] bg-white p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#4A3228]">
                  <Activity className="h-3.5 w-3.5 text-[#7A9E7E]" />
                  Thông số Render Thời Gian Thực
                </div>
                {liveStats ? (
                  <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
                    <div className="rounded-xl bg-[#FAF3EB] p-2">
                      <div className="text-[10px] text-[#7A5E4E]">FPS</div>
                      <div className="text-sm font-bold tabular-nums text-[#3B5E40]">
                        {liveStats.fps}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF3EB] p-2">
                      <div className="text-[10px] text-[#7A5E4E]">Draw Calls</div>
                      <div className="text-sm font-bold tabular-nums text-[#4A3228]">
                        {liveStats.drawCalls}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF3EB] p-2">
                      <div className="text-[10px] text-[#7A5E4E]">Triangles</div>
                      <div className="text-sm font-bold tabular-nums text-[#4A3228]">
                        {Math.round(liveStats.triangles / 1000)}k
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF3EB] p-2">
                      <div className="text-[10px] text-[#7A5E4E]">Geometries</div>
                      <div className="text-sm font-bold tabular-nums text-[#4A3228]">
                        {liveStats.geometries}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FAF3EB] p-2">
                      <div className="text-[10px] text-[#7A5E4E]">Textures</div>
                      <div className="text-sm font-bold tabular-nums text-[#4A3228]">
                        {liveStats.textures}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#7A5E4E]">Đang đo thông số khung hình WebGL...</p>
                )}
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              <SectionHeader
                title="Bộ Trộn Âm Thanh 5 Kênh & Nhạc Nền"
                subtitle="Âm thanh thích ứng theo từng tầng (Phố / Tầng 1 / Lầu 2 / Ban Công)"
                icon={<Music2 className="h-4 w-4" />}
              />

              <SwitchControl
                label="Bật hệ thống âm thanh 3D (Web Audio)"
                description="Tự động hòa âm theo khu vực & tiếng chuông cửa khi bước vào tiệm"
                checked={audioEnabled}
                onChange={(next) => {
                  setAudioEnabled(next);
                  setUserMuted(!next);
                  if (next) {
                    audioManager.start(bgmVolume, ambientVolume, masterVolume, sfxVolume, uiVolume);
                    audioManager.setMusicTrack(musicTrack);
                  } else {
                    audioManager.stop();
                  }
                }}
              />

              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
                  Chọn bản nhạc nền
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MUSIC_TRACKS.map((tr) => {
                    const active = musicTrack === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setMusicTrack(tr.id);
                          audioManager.setMusicTrack(tr.id);
                          audioManager.playClickPop();
                        }}
                        className={`rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#C95F73] bg-[#FDF0F2] text-[#8E3A4D] shadow-sm'
                            : 'border-[#E6D7C8] bg-white text-[#4A3228] hover:border-[#C89B7B]'
                        }`}
                      >
                        <div className="text-xs font-bold">{tr.title}</div>
                        <div className="mt-0.5 text-[10px] opacity-80">{tr.mood}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <RangeSlider
                  label="Âm lượng tổng (Master)"
                  value={masterVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  displayValue={`${Math.round(masterVolume * 100)}%`}
                  onChange={(v) => {
                    setMasterVolume(v);
                    syncAudioVolumes({ master: v });
                  }}
                />
                <RangeSlider
                  label="Nhạc nền (Music)"
                  value={bgmVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  displayValue={`${Math.round(bgmVolume * 100)}%`}
                  onChange={(v) => {
                    setBgmVolume(v);
                    syncAudioVolumes({ bgm: v });
                  }}
                />
                <RangeSlider
                  label="Không gian phố & quán (Ambience)"
                  value={ambientVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  displayValue={`${Math.round(ambientVolume * 100)}%`}
                  onChange={(v) => {
                    setAmbientVolume(v);
                    syncAudioVolumes({ ambient: v });
                  }}
                />
                <RangeSlider
                  label="Bước chân, chuông cửa & pha chế (SFX)"
                  value={sfxVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  displayValue={`${Math.round(sfxVolume * 100)}%`}
                  onChange={(v) => {
                    setSfxVolume(v);
                    syncAudioVolumes({ sfx: v });
                  }}
                />
                <RangeSlider
                  label="Âm thanh nút bấm giao diện (UI)"
                  value={uiVolume}
                  min={0}
                  max={1}
                  step={0.05}
                  displayValue={`${Math.round(uiVolume * 100)}%`}
                  onChange={(v) => {
                    setUiVolume(v);
                    syncAudioVolumes({ ui: v });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!audioEnabled) {
                      setAudioEnabled(true);
                      audioManager.start(bgmVolume, ambientVolume, masterVolume, sfxVolume, uiVolume);
                    }
                    audioManager.playDoorBell();
                    window.setTimeout(() => audioManager.playCelebrationChime(), 360);
                    showToast('🔔 Đã phát thử chuông cửa & hiệu ứng chúc mừng!');
                  }}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[#DFD0C0] bg-white px-4 py-3 text-xs font-bold text-[#4A3228] shadow-sm hover:bg-[#FAF1E6]"
                >
                  <Volume2 className="h-4 w-4 text-[#C95F73]" />
                  Nghe thử chuông cửa &amp; nhạc chuông
                </button>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
              <SectionHeader
                title="Điều Khiển Di Chuyển & Trợ Năng"
                subtitle="Tinh chỉnh góc nhìn camera, tốc độ đi bộ qua 2 tầng và chống say chuyển động"
                icon={<Gamepad2 className="h-4 w-4" />}
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <RangeSlider
                  label="Góc nhìn ống kính (FOV)"
                  value={fov}
                  min={45}
                  max={75}
                  step={1}
                  displayValue={`${fov}°`}
                  onChange={setFov}
                />
                <RangeSlider
                  label="Tốc độ đi bộ (Shift để đi nhanh)"
                  value={walkSpeed}
                  min={1.8}
                  max={4.2}
                  step={0.1}
                  displayValue={`${walkSpeed.toFixed(1)} m/s`}
                  onChange={setWalkSpeed}
                />
                <RangeSlider
                  label="Độ nhạy xoay chuột / vuốt"
                  value={mouseSensitivity}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  displayValue={`${mouseSensitivity.toFixed(1)}×`}
                  onChange={setMouseSensitivity}
                />
                <SwitchControl
                  label="Nhịp bước chân nhẹ (Head-bob)"
                  description="Tạo cảm giác bước đi chân thực trên sàn gỗ & cầu thang"
                  checked={headBobEnabled}
                  onChange={setHeadBobEnabled}
                />
                <SwitchControl
                  label="Chế độ giảm chuyển động (Reduced Motion)"
                  description="Dừng xe chạy ngoài phố, cánh hoa rơi và nhịp nhấp nhô"
                  checked={reducedMotion}
                  onChange={setReducedMotion}
                />
              </div>

              <div className="rounded-2xl border border-[#E6D7C8] bg-white p-4 text-xs text-[#5C4033]">
                <div className="font-bold text-[#4A3228]">Phím tắt nhanh trong chế độ Đi tự do:</div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div>
                    <strong>W / A / S / D</strong> hoặc Mũi tên: Đi bộ
                  </div>
                  <div>
                    <strong>Shift + Di chuyển</strong>: Đi nhanh qua phố
                  </div>
                  <div>
                    <strong>Kéo chuột / Vuốt</strong>: Xoay góc nhìn
                  </div>
                  <div>
                    <strong>Chạm chấm sáng</strong>: Xem hoa, đặt bàn, order
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E6D7C8] bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => {
              resetDefaults();
              audioManager.playClickPop();
              showToast('Đã khôi phục cấu hình mặc định!');
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[#DFD0C0] bg-[#FAF3EB] px-3 py-2 text-xs font-semibold text-[#5C4033] hover:bg-[#EFE2D4]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Mặc định
          </button>
          <button
            type="button"
            onClick={closePanels}
            className="rounded-xl bg-[#4A3228] px-5 py-2 text-xs font-semibold text-[#FDF8F3] shadow hover:bg-[#3A251D]"
          >
            Áp dụng &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
