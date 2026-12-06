import { useEffect, useState } from 'react';
import { LayoutGrid, Ruler, X } from 'lucide-react';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { formatVnd, localShopRepository } from '../../data/repository';
import { BALCONY_DEPTH, getStaircaseSpec } from '../../engine/spatialNavigation';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useSceneStore } from '../../stores/useSceneStore';

type Map2DTab = 'floor1' | 'floor2' | 'street';

interface FloorplanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SCALE = 40;
const PAD = 36;

export function FloorplanModal({ isOpen, onClose }: FloorplanModalProps) {
  const showDimensions = useSceneStore((s) => s.showDimensions);
  const toggleDimensions = useSceneStore((s) => s.toggleDimensions);

  const activeLayout = useLayoutStore((s) => s.activeLayout);
  const activeLayoutId = useLayoutStore((s) => s.activeLayoutId);
  const estimatedCostVnd = useLayoutStore((s) => s.estimatedCostVnd);
  const setActiveLayout = useLayoutStore((s) => s.setActiveLayout);

  const selectHotspot = useInteractionStore((s) => s.selectHotspot);
  const [mapTab, setMapTab] = useState<Map2DTab>('floor1');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const flowers = localShopRepository.getFlowers();
  const layouts = localShopRepository.getLayouts();
  const dims = getEffectiveShopDimensions(activeLayout);
  const { width: W, length: L } = dims;
  const area = Math.round(W * L);
  const stairs = getStaircaseSpec(dims);

  const extraDepthM = mapTab === 'street' ? 11.5 : mapTab === 'floor2' ? BALCONY_DEPTH : 0;
  const extraSideM = mapTab === 'street' ? 4.5 : 0;
  const svgW = (W + extraSideM * 2) * SCALE + PAD * 2;
  const svgH = (L + extraDepthM) * SCALE + PAD * 2;

  const toSvgX = (x: number) => PAD + (x + W / 2 + extraSideM) * SCALE;
  const toSvgY = (z: number) => PAD + (z + L / 2) * SCALE;

  const firstShelf = activeLayout.items.find((i) => i.catalogId === 'cat_flower_shelf');
  const shelfBaseX = firstShelf ? firstShelf.position[0] : -W / 2 + 0.65;
  const shelfBaseZ = firstShelf ? firstShelf.position[2] : 2.2;

  const visibleItems = activeLayout.items.filter((item) => {
    if (mapTab === 'floor1') return (item.floor ?? 1) === 1;
    if (mapTab === 'floor2') return (item.floor ?? 1) === 2;
    return false;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="floorplan-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1B14]/65 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#E6D7C8] bg-[#FDF8F3] text-[#3D281F] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6D7C8] bg-white px-5 py-3.5">
          <div>
            <h2 id="floorplan-modal-title" className="font-serif text-lg font-bold sm:text-xl">
              Sơ Đồ Mặt Bằng 2 Tầng &amp; 4 Phương Án Layout
            </h2>
            <p className="text-xs text-[#6F5345]">
              {activeLayout.nameVi} · {W.toFixed(1)}m × {L.toFixed(1)}m ({area} m² × 2 tầng) ·{' '}
              {activeLayout.capacitySeats} chỗ ngồi · Dự toán {formatVnd(estimatedCostVnd)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDimensions}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
                showDimensions
                  ? 'border-[#B8623B] bg-[#B8623B] text-white'
                  : 'border-[#E2D4C6] bg-white text-[#3D281F] hover:bg-[#FAF1E6]'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              Đo mét (1m)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng sơ đồ"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFE4D8] text-[#3D281F] transition hover:bg-[#E2D2C2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Controls & SVG Blueprint */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {layouts.map((l) => {
              const lDims = getEffectiveShopDimensions(l);
              const lArea = Math.round(lDims.width * lDims.length);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setActiveLayout(l.id)}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                    activeLayoutId === l.id
                      ? 'bg-[#3D281F] text-[#FDF8F3] shadow-sm'
                      : 'bg-white text-[#5C4033] hover:bg-[#F3E7DA]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  {l.nameVi.split('—')[0].trim()} ({lArea}m²)
                </button>
              );
            })}
          </div>

          <div className="mb-4 flex flex-wrap gap-1.5 rounded-2xl bg-[#EFE4D8] p-1">
            {(
              [
                { id: 'floor1', label: 'Tầng 1: Hoa & Quầy Order' },
                { id: 'floor2', label: 'Tầng 2: Cafe & Ban Công' },
                { id: 'street', label: 'Con Phố Xung Quanh' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMapTab(t.id)}
                className={`min-h-[40px] flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  mapTab === t.id
                    ? 'bg-[#B84E64] text-white shadow-sm'
                    : 'text-[#5C4033] hover:bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex justify-center rounded-2xl border border-[#E6D7C8] bg-white p-3">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-auto max-h-[540px] w-full max-w-[540px] select-none"
            >
              <defs>
                <pattern id="woodPlanks2DModal" width="16" height="44" patternUnits="userSpaceOnUse">
                  <rect width="16" height="44" fill="#F7EDE1" />
                  <line x1="16" y1="0" x2="16" y2="44" stroke="#E9D8C4" strokeWidth="1" />
                </pattern>
                {flowers.map((f) => (
                  <clipPath key={`clip-modal-${f.id}`} id={`clip-modal-${f.id}`}>
                    <circle r={11} cx={0} cy={0} />
                  </clipPath>
                ))}
              </defs>

              {mapTab === 'street' && (
                <g>
                  <rect
                    x={toSvgX(-W / 2 - 4.3)}
                    y={toSvgY(-L / 2)}
                    width={4.0 * SCALE}
                    height={L * SCALE}
                    rx={8}
                    fill="#EAD8C0"
                    stroke="#9C7A5C"
                  />
                  <text
                    x={toSvgX(-W / 2 - 2.3)}
                    y={toSvgY(0)}
                    fontSize={10}
                    fontWeight="bold"
                    fill="#4A3228"
                    textAnchor="middle"
                  >
                    Tiệm Sách Mùa Thu
                  </text>

                  <rect
                    x={toSvgX(W / 2 + 0.3)}
                    y={toSvgY(-L / 2)}
                    width={4.0 * SCALE}
                    height={L * SCALE}
                    rx={8}
                    fill="#F2E4DA"
                    stroke="#9C7A5C"
                  />
                  <text
                    x={toSvgX(W / 2 + 2.3)}
                    y={toSvgY(0)}
                    fontSize={10}
                    fontWeight="bold"
                    fill="#4A3228"
                    textAnchor="middle"
                  >
                    Boulangerie Pháp
                  </text>

                  <rect
                    x={PAD}
                    y={toSvgY(L / 2)}
                    width={(W + extraSideM * 2) * SCALE}
                    height={3.5 * SCALE}
                    fill="#EFE5D8"
                  />
                  <rect
                    x={PAD}
                    y={toSvgY(L / 2 + 3.5)}
                    width={(W + extraSideM * 2) * SCALE}
                    height={5.5 * SCALE}
                    fill="#6E727A"
                  />
                  {[-1.5, -0.75, 0, 0.75, 1.5].map((zx, i) => (
                    <rect
                      key={i}
                      x={toSvgX(zx) - 7}
                      y={toSvgY(L / 2 + 4.1)}
                      width={14}
                      height={4.3 * SCALE}
                      fill="#FAF5EC"
                    />
                  ))}
                  <rect
                    x={PAD}
                    y={toSvgY(L / 2 + 9.0)}
                    width={(W + extraSideM * 2) * SCALE}
                    height={2.4 * SCALE}
                    fill="#E7DDD0"
                  />
                  <text
                    x={toSvgX(0)}
                    y={toSvgY(L / 2 + 6.4)}
                    fontSize={10.5}
                    fontWeight="bold"
                    fill="#FFFDF9"
                    textAnchor="middle"
                  >
                    ĐẠI LỘ BLOOM &amp; BREW (CÓ XE CAFE CỔ &amp; VỈA HÈ)
                  </text>
                </g>
              )}

              <rect
                x={toSvgX(-W / 2)}
                y={toSvgY(-L / 2)}
                width={W * SCALE}
                height={L * SCALE}
                rx={12}
                fill="url(#woodPlanks2DModal)"
                stroke="#4A3228"
                strokeWidth={4}
              />

              {showDimensions && (
                <g stroke="#D9BFA6" strokeWidth={1} strokeDasharray="3 3">
                  {Array.from({ length: Math.floor(W) + 1 }).map((_, i) => (
                    <line
                      key={`gx-${i}`}
                      x1={toSvgX(-W / 2 + i)}
                      y1={toSvgY(-L / 2)}
                      x2={toSvgX(-W / 2 + i)}
                      y2={toSvgY(L / 2)}
                    />
                  ))}
                  {Array.from({ length: Math.floor(L) + 1 }).map((_, i) => (
                    <line
                      key={`gz-${i}`}
                      x1={toSvgX(-W / 2)}
                      y1={toSvgY(-L / 2 + i)}
                      x2={toSvgX(W / 2)}
                      y2={toSvgY(-L / 2 + i)}
                    />
                  ))}
                </g>
              )}

              {mapTab !== 'street' && (
                <g>
                  <rect
                    x={toSvgX(stairs.minX)}
                    y={toSvgY(stairs.endZ)}
                    width={(stairs.maxX - stairs.minX) * SCALE}
                    height={(stairs.startZ - stairs.endZ) * SCALE}
                    rx={6}
                    fill={mapTab === 'floor1' ? '#E9D6BE' : '#DFEEF4'}
                    stroke="#8C6146"
                    strokeWidth={1.6}
                    strokeDasharray={mapTab === 'floor2' ? '4 3' : undefined}
                  />
                  <text
                    x={toSvgX((stairs.minX + stairs.maxX) / 2)}
                    y={toSvgY((stairs.startZ + stairs.endZ) / 2)}
                    fontSize={8.5}
                    fontWeight="bold"
                    fill="#4A3228"
                    textAnchor="middle"
                    transform={`rotate(-90 ${toSvgX((stairs.minX + stairs.maxX) / 2)} ${toSvgY((stairs.startZ + stairs.endZ) / 2)})`}
                  >
                    {mapTab === 'floor1' ? 'CẦU THANG LÊN LẦU 2' : 'GIẾNG THANG (LAN CAN)'}
                  </text>
                </g>
              )}

              {mapTab === 'floor2' && (
                <g>
                  <rect
                    x={toSvgX(-W / 2 + 0.2)}
                    y={toSvgY(L / 2)}
                    width={(W - 0.4) * SCALE}
                    height={BALCONY_DEPTH * SCALE}
                    rx={8}
                    fill="#F3E2D2"
                    stroke="#4A3228"
                    strokeWidth={2.5}
                  />
                  <text
                    x={toSvgX(0)}
                    y={toSvgY(L / 2 + BALCONY_DEPTH * 0.6)}
                    fontSize={10}
                    fontWeight="bold"
                    fill="#8E3A4D"
                    textAnchor="middle"
                  >
                    BAN CÔNG NGẮM PHỐ LẦU 2 (2 BÀN ĐÔI &amp; BỒN HOA)
                  </text>
                </g>
              )}

              <text x={toSvgX(-W / 2) + 8} y={toSvgY(-L / 2) - 10} fontSize={11} fontWeight="bold" fill="#B55B6E">
                {mapTab === 'floor1' ? 'TẦNG 1: HOA & ORDER' : mapTab === 'floor2' ? 'LẦU 2: CAFE LOUNGE' : 'BLOOM & BREW (2 TẦNG)'}
              </text>

              {visibleItems.map((item) => {
                const cat = localShopRepository.getFurnitureById(item.catalogId);
                if (!cat) return null;
                const bw = cat.dimensionsM.w * SCALE;
                const bd = cat.dimensionsM.d * SCALE;
                const cx = toSvgX(item.position[0]);
                const cy = toSvgY(item.position[2]);
                const isInteractive = Boolean(item.hotspotType);
                const fill = item.zone === 'flower' ? '#F8DFE4' : '#ECDAC6';
                const stroke = item.zone === 'flower' ? '#C95F73' : '#8C6146';

                const cleanLabel = item.labelVi.split('(')[0].trim();
                const rotated = bd > bw * 1.45;
                const spanPx = rotated ? bd : bw;
                const maxChars = Math.max(6, Math.floor((spanPx - 4) / 4.0));
                const displayLabel =
                  cleanLabel.length > maxChars
                    ? `${cleanLabel.slice(0, Math.max(5, maxChars - 1))}…`
                    : cleanLabel;

                return (
                  <g
                    key={item.instanceId}
                    onClick={() => {
                      if (item.hotspotType === 'bar') {
                        selectHotspot({ kind: 'bar', titleVi: item.labelVi });
                      } else if (item.hotspotType === 'workbench') {
                        selectHotspot({ kind: 'workbench', titleVi: item.labelVi });
                      } else if (item.hotspotType === 'fridge') {
                        selectHotspot({ kind: 'fridge', titleVi: item.labelVi });
                      } else if (item.hotspotType === 'table') {
                        selectHotspot({
                          kind: 'table',
                          instanceId: item.instanceId,
                          titleVi: item.labelVi,
                          seats: cat.seats ?? 2,
                        });
                      }
                    }}
                    className={
                      isInteractive ? 'cursor-pointer transition-opacity hover:opacity-85' : ''
                    }
                  >
                    <title>{item.labelVi}</title>
                    <rect
                      x={cx - bw / 2}
                      y={cy - bd / 2}
                      width={bw}
                      height={bd}
                      rx={7}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isInteractive ? 2 : 1.2}
                    />
                    <text
                      x={cx}
                      y={cy + 2.5}
                      fontSize={6.8}
                      fontWeight="600"
                      fill="#4A3228"
                      textAnchor="middle"
                      transform={rotated ? `rotate(-90 ${cx} ${cy})` : undefined}
                    >
                      {displayLabel}
                    </text>
                  </g>
                );
              })}

              {mapTab === 'floor1' &&
                flowers.map((f, idx) => {
                  const isTop = idx < 3;
                  const fx = shelfBaseX + (isTop ? -0.16 : 0.2);
                  const fz = shelfBaseZ + (isTop ? (1 - idx) * 0.95 : (1 - (idx - 3)) * 0.95);
                  const sx = toSvgX(fx);
                  const sy = toSvgY(fz);
                  return (
                    <g
                      key={f.id}
                      transform={`translate(${sx}, ${sy})`}
                      onClick={() =>
                        selectHotspot({ kind: 'flower', flowerId: f.id, titleVi: f.nameVi })
                      }
                      className="cursor-pointer"
                    >
                      <title>{f.nameVi}</title>
                      <circle r={12.5} fill="#FFFFFF" stroke={f.colorHex} strokeWidth={2.5} />
                      <image
                        href={f.imageUrl}
                        x={-11}
                        y={-11}
                        width={22}
                        height={22}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#clip-modal-${f.id})`}
                      />
                    </g>
                  );
                })}
            </svg>
          </div>
          <p className="mt-2.5 text-center text-xs text-[#6F5345]">
            Chạm trực tiếp vào quầy bar, bàn cafe hoặc biểu tượng hoa trên sơ đồ để xem thông tin chi tiết &amp; đặt giữ chỗ.
          </p>
        </div>
      </div>
    </div>
  );
}
