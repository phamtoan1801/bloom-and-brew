import { Check, LayoutGrid, Palette, Ruler, X } from 'lucide-react';
import {
  CHAIR_STYLES,
  THEME_PRESETS,
  WALL_COLOR_SWATCHES,
  type ChairStyle,
  type ThemeId,
} from '../../config/themes';
import { formatVnd, localShopRepository } from '../../data/repository';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useSceneStore } from '../../stores/useSceneStore';

export function StyleSwitcherPanel() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);

  const themeId = useSceneStore((s) => s.themeId);
  const setThemeId = useSceneStore((s) => s.setThemeId);
  const wallColorOverride = useSceneStore((s) => s.wallColorOverride);
  const setWallColorOverride = useSceneStore((s) => s.setWallColorOverride);
  const chairStyle = useSceneStore((s) => s.chairStyle);
  const setChairStyle = useSceneStore((s) => s.setChairStyle);
  const showDimensions = useSceneStore((s) => s.showDimensions);
  const toggleDimensions = useSceneStore((s) => s.toggleDimensions);

  const activeLayoutId = useLayoutStore((s) => s.activeLayoutId);
  const estimatedCostVnd = useLayoutStore((s) => s.estimatedCostVnd);
  const setActiveLayout = useLayoutStore((s) => s.setActiveLayout);

  if (activePanel !== 'style') return null;

  const layouts = localShopRepository.getLayouts();

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-t border-[#E6D7C8] bg-[#FDF8F3] p-5 shadow-2xl sm:inset-y-4 sm:left-auto sm:right-4 sm:max-h-[calc(100dvh-2rem)] sm:w-[390px] sm:rounded-3xl sm:border">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-[#C87D55]" />
          <h3 className="font-serif text-lg font-bold text-[#4A3228]">
            Thử Thiết Kế &amp; Mặt Bằng
          </h3>
        </div>
        <button
          type="button"
          onClick={closePanels}
          aria-label="Đóng"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE4D8] text-[#4A3228]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5">
        {/* Estimated Interior Cost Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#4A3228] to-[#6B483A] p-4 text-[#FDF8F3] shadow-md">
          <div className="text-[11px] uppercase tracking-wider text-[#E8CFC0]">
            Dự toán nội thất cơ bản (phương án hiện tại)
          </div>
          <div className="mt-1 text-2xl font-bold">{formatVnd(estimatedCostVnd)}</div>
          <div className="mt-1 text-[11px] text-[#E8CFC0]">
            Gồm kệ hoa, tủ lạnh hoa, quầy bar, bàn ghế &amp; góc đọc sách
          </div>
        </div>

        {/* Layout A/B Selector */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
            <LayoutGrid className="h-3.5 w-3.5" />
            Bố trí mặt bằng (Layout)
          </div>
          <div className="space-y-2">
            {layouts.map((layout) => {
              const active = layout.id === activeLayoutId;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => setActiveLayout(layout.id)}
                  className={`w-full rounded-2xl border p-3 text-left transition ${
                    active
                      ? 'border-[#4A3228] bg-white shadow-sm'
                      : 'border-[#E6D7C8] bg-[#FAF3EB] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#4A3228]">{layout.nameVi}</span>
                    {active && <Check className="h-4 w-4 text-[#4A3228]" />}
                  </div>
                  <p className="mt-0.5 text-xs text-[#705548]">{layout.subtitleVi}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Theme Presets */}
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
            Phong cách tổng thể
          </div>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(THEME_PRESETS) as ThemeId[]).map((id) => {
              const preset = THEME_PRESETS[id];
              const active = themeId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeId(id)}
                  className={`flex items-center justify-between rounded-2xl border p-3 text-left transition ${
                    active
                      ? 'border-[#4A3228] bg-white shadow-sm'
                      : 'border-[#E6D7C8] bg-[#FAF3EB] hover:bg-white'
                  }`}
                >
                  <div className="pr-2">
                    <div className="text-sm font-bold text-[#4A3228]">{preset.nameVi}</div>
                    <div className="text-[11px] text-[#705548]">{preset.descriptionVi}</div>
                  </div>
                  <div className="flex shrink-0 -space-x-1">
                    {preset.swatch.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border-2 border-white shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wall Color Override */}
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
            Thử màu sơn tường
          </div>
          <div className="flex flex-wrap gap-2">
            {WALL_COLOR_SWATCHES.map((sw) => {
              const active = wallColorOverride === sw.hex;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setWallColorOverride(sw.hex)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-[#4A3228] bg-[#4A3228] text-white'
                      : 'border-[#E2D2C3] bg-white text-[#5C4033] hover:bg-[#FAF1E6]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: sw.hex ?? THEME_PRESETS[themeId].wallColor }}
                  />
                  {sw.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chair Style */}
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
            Kiểu ghế bàn cafe
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(CHAIR_STYLES) as ChairStyle[]).map((styleId) => {
              const item = CHAIR_STYLES[styleId];
              const active = chairStyle === styleId;
              return (
                <button
                  key={styleId}
                  type="button"
                  onClick={() => setChairStyle(styleId)}
                  className={`rounded-xl border p-2.5 text-center text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#4A3228] bg-[#4A3228] text-[#FDF8F3]'
                      : 'border-[#E2D2C3] bg-white text-[#5C4033] hover:bg-[#FAF1E6]'
                  }`}
                >
                  <div
                    className="mx-auto mb-1.5 h-4 w-4 rounded-full border border-white/50"
                    style={{ backgroundColor: item.seatColor }}
                  />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Metric Dimension Toggle */}
        <button
          type="button"
          onClick={toggleDimensions}
          className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-xs font-semibold transition ${
            showDimensions
              ? 'border-amber-600 bg-amber-50 text-amber-900'
              : 'border-[#E2D2C3] bg-white text-[#4A3228]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-amber-600" />
            Hiển thị lưới &amp; kích thước theo mét
          </span>
          <span className="rounded-full bg-[#4A3228] px-2.5 py-0.5 text-[10px] text-white">
            {showDimensions ? 'Đang bật' : 'Đang tắt'}
          </span>
        </button>
      </div>
    </div>
  );
}
