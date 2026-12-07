import { useEffect, useMemo, useRef } from 'react';
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
  Sparkles,
} from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import {
  Download,
  Flower2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { formatVnd, localShopRepository } from '../../data/repository';
import { computeBouquetStemLayout } from '../../engine/bouquetLayout';
import { buildBouquetShareUrl } from '../../engine/bouquetShare';
import { detectBrowserCapability } from '../../engine/deviceTier';
import {
  createBouquetWrapGeometry,
  createLeafGeometry,
} from '../../engine/proceduralGeometry';
import { getPetalMicroTexture } from '../../engine/proceduralTextures';
import { buildCustomBouquetMessage, copyAndOpenZalo } from '../../engine/zaloOrder';
import { useCartStore } from '../../stores/useCartStore';
import { StylizedFlowerStem } from '../../scene/zones/FlowerMesh';
import { audioManager } from '../../services/audioManager';
import { useBouquetStore, WRAP_OPTIONS } from '../../stores/useBouquetStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useQuestStore } from '../../stores/useQuestStore';

const OUTER_WRAP_GEOM = createBouquetWrapGeometry(0.365, 0.62, 10, 56, 16, true);
const INNER_WRAP_GEOM = createBouquetWrapGeometry(0.305, 0.635, 10, 56, 14, false);
const FILLER_LEAF_GEOM = createLeafGeometry(0.11, 0.048, 6, 8);

const RIBBON_TAIL_LEFT = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.014, 0.165, 0.116),
    new THREE.Vector3(-0.048, 0.115, 0.146),
    new THREE.Vector3(-0.076, 0.068, 0.168),
    new THREE.Vector3(-0.095, 0.028, 0.184),
  ]),
  16,
  0.01,
  8,
  false,
);

const RIBBON_TAIL_RIGHT = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.014, 0.165, 0.116),
    new THREE.Vector3(0.048, 0.112, 0.146),
    new THREE.Vector3(0.074, 0.064, 0.168),
    new THREE.Vector3(0.092, 0.022, 0.184),
  ]),
  16,
  0.01,
  8,
  false,
);

const ROMANTIC_NOTES = [
  'Dành tặng em một góc tiệm hoa nhỏ thật dịu dàng 🌸',
  'Mong mỗi ngày của em đều rực rỡ như đóa hoa này 💕',
  'Một tách trà ấm & bó hoa tươi gửi riêng người thương ✨',
];

function Bouquet3DPreview() {
  const stems = useBouquetStore((s) => s.stems);
  const wrapId = useBouquetStore((s) => s.wrapId);
  const wrap = WRAP_OPTIONS.find((w) => w.id === wrapId) ?? WRAP_OPTIONS[0];
  const layout = useMemo(() => computeBouquetStemLayout(stems.length), [stems.length]);

  const petalMicro = useMemo(() => getPetalMicroTexture(), []);

  // Delicate white baby's breath (gypsophila) sprigs tucked around the bouquet
  const babyBreathClusters = useMemo(() => {
    const items: Array<[number, number, number]> = [];
    const count = Math.max(6, stems.length * 2);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.35;
      const r = 0.11 + (i % 3) * 0.052;
      const y = 0.5 + (i % 2) * 0.05;
      items.push([Math.sin(a) * r, y, Math.cos(a) * r]);
    }
    return items;
  }, [stems.length]);

  return (
    <Float speed={1.2} rotationIntensity={0.04} floatIntensity={0.05}>
      <group position={[0, -0.39, 0]}>
        {/* Outer silky frosted Korean floral wrapping paper */}
        <mesh geometry={OUTER_WRAP_GEOM} position={[0, 0.02, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={wrap.colorHex}
            bumpMap={petalMicro}
            bumpScale={0.0012}
            roughness={wrapId === 'kraft_warm' ? 0.72 : 0.46}
            sheen={0.78}
            sheenRoughness={0.42}
            sheenColor="#FFFFFF"
            clearcoat={wrapId === 'kraft_warm' ? 0.02 : 0.1}
            clearcoatRoughness={0.45}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Inner translucent ivory silk tissue collar (strictly nested inside outer wrap) */}
        <mesh geometry={INNER_WRAP_GEOM} position={[0, 0.024, 0]}>
          <meshPhysicalMaterial
            color="#FFFDF9"
            roughness={0.55}
            sheen={0.8}
            sheenColor="#FFFFFF"
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Gathered satin ribbon waist band */}
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.112, 0.108, 0.06, 28]} />
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.3}
            sheen={0.92}
            sheenRoughness={0.3}
            sheenColor="#FFFFFF"
            clearcoat={0.16}
          />
        </mesh>

        {/* Satin bow center knot, sculpted loops & graceful skirt-draped ribbon tails */}
        <mesh position={[0, 0.17, 0.114]} scale={[1.15, 0.9, 0.75]}>
          <sphereGeometry args={[0.021, 12, 12]} />
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.28}
            sheen={0.95}
            sheenColor="#FFFFFF"
          />
        </mesh>
        <mesh position={[0.05, 0.182, 0.114]} rotation={[0.15, 0.35, 0.28]} scale={[1.25, 0.85, 0.65]}>
          <torusGeometry args={[0.036, 0.012, 10, 20]} />
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.28}
            sheen={0.95}
            sheenColor="#FFFFFF"
          />
        </mesh>
        <mesh position={[-0.05, 0.182, 0.114]} rotation={[0.15, -0.35, -0.28]} scale={[1.25, 0.85, 0.65]}>
          <torusGeometry args={[0.036, 0.012, 10, 20]} />
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.28}
            sheen={0.95}
            sheenColor="#FFFFFF"
          />
        </mesh>
        <mesh geometry={RIBBON_TAIL_LEFT} scale={[1.25, 1, 0.55]} castShadow>
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.3}
            sheen={0.92}
            sheenColor="#FFFFFF"
          />
        </mesh>
        <mesh geometry={RIBBON_TAIL_RIGHT} scale={[1.25, 1, 0.55]} castShadow>
          <meshPhysicalMaterial
            color={wrap.ribbonHex}
            roughness={0.3}
            sheen={0.92}
            sheenColor="#FFFFFF"
          />
        </mesh>

        {/* Lush eucalyptus / ruscus foliage collar */}
        {Array.from({ length: 10 }).map((_, idx) => {
          const a = (idx / 10) * Math.PI * 2;
          return (
            <mesh
              key={`fol-${idx}`}
              geometry={FILLER_LEAF_GEOM}
              position={[Math.sin(a) * 0.15, 0.43, Math.cos(a) * 0.15]}
              rotation={[0.92 + (idx % 2) * 0.16, a, 0]}
              castShadow
            >
              <meshPhysicalMaterial
                color={idx % 2 === 0 ? '#5C8D58' : '#739F71'}
                bumpMap={petalMicro}
                bumpScale={0.002}
                roughness={0.52}
                sheen={0.42}
                sheenColor="#C5E3C2"
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}

        {/* Delicate white baby's breath (hoa baby trắng) sprigs */}
        {stems.length > 0 &&
          babyBreathClusters.map((pos, idx) => (
            <group key={`bb-${idx}`} position={pos}>
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.0018, 0.0025, 0.1, 5]} />
                <meshStandardMaterial color="#6D9B68" roughness={0.7} />
              </mesh>
              {[
                [0, 0.008, 0],
                [0.014, -0.004, 0.008],
                [-0.012, 0.002, -0.01],
              ].map((off, bIdx) => (
                <mesh key={bIdx} position={off as [number, number, number]}>
                  <sphereGeometry args={[0.0085, 8, 8]} />
                  <meshPhysicalMaterial
                    color="#FFFDF9"
                    roughness={0.38}
                    sheen={0.9}
                    sheenColor="#FFFFFF"
                  />
                </mesh>
              ))}
            </group>
          ))}

        {/* User's selected flowers arranged with phyllotaxis spiral */}
        {stems.map((stem, idx) => {
          const flower = localShopRepository.getFlowerById(stem.flowerId);
          const slot = layout[idx];
          if (!flower || !slot) return null;
          return (
            <group
              key={stem.uid}
              position={[slot.headPosition[0] * 0.36, 0.225, slot.headPosition[2] * 0.36]}
              rotation={[slot.tiltX * 0.88, slot.yaw, slot.tiltZ * 0.88]}
            >
              <StylizedFlowerStem
                species={flower.species}
                colorHex={flower.colorHex}
                secondaryHex={flower.secondaryHex}
                stemHeight={slot.height * 0.84}
                scale={1.12}
              />
            </group>
          );
        })}
      </group>
    </Float>
  );
}

export function BouquetBuilderModal() {
  const activePanel = useInteractionStore((s) => s.activePanel);
  const closePanels = useInteractionStore((s) => s.closePanels);
  const showToast = useInteractionStore((s) => s.showToast);

  const canRender3D = useMemo(() => !detectBrowserCapability().shouldFallback2d, []);
  const stems = useBouquetStore((s) => s.stems);
  const wrapId = useBouquetStore((s) => s.wrapId);
  const cardNote = useBouquetStore((s) => s.cardNote);
  const addStem = useBouquetStore((s) => s.addStem);
  const removeLastStemOfFlower = useBouquetStore((s) => s.removeLastStemOfFlower);
  const clearStems = useBouquetStore((s) => s.clearStems);
  const loadSampleBouquet = useBouquetStore((s) => s.loadSampleBouquet);
  const setWrapId = useBouquetStore((s) => s.setWrapId);
  const setCardNote = useBouquetStore((s) => s.setCardNote);
  const getTotalPriceVnd = useBouquetStore((s) => s.getTotalPriceVnd);
  const addCartItem = useCartStore((s) => s.addItem);
  const openPanel = useInteractionStore((s) => s.openPanel);

  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activePanel !== 'bouquet') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, closePanels]);

  if (activePanel !== 'bouquet') return null;

  const flowers = localShopRepository.getFlowers();
  const wrap = WRAP_OPTIONS.find((w) => w.id === wrapId) ?? WRAP_OPTIONS[0];
  const totalPrice = getTotalPriceVnd();

  const countByFlower = (id: string) => stems.filter((s) => s.flowerId === id).length;

  const summaryItems = flowers
    .map((f) => ({ nameVi: f.nameVi, count: countByFlower(f.id) }))
    .filter((i) => i.count > 0);

  const handleExportPng = () => {
    const outCanvas = document.createElement('canvas');
    outCanvas.width = 900;
    outCanvas.height = 1120;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FDF8F3';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

    ctx.strokeStyle = '#E6D5C3';
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, outCanvas.width - 52, outCanvas.height - 52);

    const frameX = 60;
    const frameY = 120;
    const frameW = 780;
    const frameH = 680;
    ctx.fillStyle = '#F6ECE2';
    ctx.fillRect(frameX, frameY, frameW, frameH);

    const webglCanvas = previewContainerRef.current?.querySelector('canvas');
    if (webglCanvas) {
      ctx.drawImage(webglCanvas, frameX, frameY, frameW, frameH);
    } else {
      ctx.fillStyle = wrap.colorHex;
      ctx.beginPath();
      ctx.moveTo(450, 740);
      ctx.lineTo(290, 420);
      ctx.lineTo(610, 420);
      ctx.closePath();
      ctx.fill();
      stems.forEach((st, idx) => {
        const f = localShopRepository.getFlowerById(st.flowerId);
        if (!f) return;
        const angle = idx * 2.4;
        const r = idx === 0 ? 0 : 40 + idx * 10;
        ctx.fillStyle = f.colorHex;
        ctx.beginPath();
        ctx.arc(450 + Math.cos(angle) * r, 380 + Math.sin(angle) * r * 0.6, 32, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.fillStyle = '#4A3228';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLOOM & BREW', 450, 86);

    ctx.fillStyle = '#8E3A4D';
    ctx.font = 'italic 27px Georgia, serif';
    ctx.fillText(`"${cardNote || 'Dành tặng em bó hoa tươi dịu dàng'}"`, 450, 870);

    ctx.fillStyle = '#6E5346';
    ctx.font = '500 21px sans-serif';
    const summaryText =
      summaryItems.map((i) => `${i.nameVi} (×${i.count})`).join(' · ') || 'Chưa chọn hoa';
    ctx.fillText(summaryText.slice(0, 72), 450, 930);

    ctx.fillStyle = '#4A3228';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${wrap.labelVi}  •  Dự kiến: ${formatVnd(totalPrice)}`, 450, 995);

    ctx.fillStyle = '#A07F6B';
    ctx.font = '18px sans-serif';
    ctx.fillText('Bó hoa 3D gói trọn yêu thương tại Bloom & Brew', 450, 1050);

    const url = outCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `bloom-and-brew-bo-hoa-${Date.now()}.png`;
    link.href = url;
    link.click();

    audioManager.playCelebrationChime();
    useQuestStore.getState().completeStep('craft_bouquet');
    showToast('Đã lưu thiệp bó hoa 3D thành công! Gửi tặng người thương ngay nhé 🌸');
  };

  const handleOrderZalo = async () => {
    if (stems.length === 0) {
      showToast('Hãy chọn ít nhất 1 cành hoa trước khi gửi đơn nhé!');
      return;
    }
    const msg = buildCustomBouquetMessage(summaryItems, wrap.labelVi, cardNote, totalPrice);
    const copied = await copyAndOpenZalo(msg);
    showToast(
      copied
        ? 'Đã sao chép chi tiết bó hoa tự cắm & mở Zalo!'
        : 'Đang mở Zalo để gửi mẫu bó hoa...',
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tự cắm bó hoa Bloom & Brew"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#2A1D17]/55 p-2 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#E6D7C8] bg-[#FDF8F3] shadow-2xl md:flex-row">
        {/* Left: Live 3D Studio Bouquet Preview & Drag Drop Zone */}
        <div
          ref={previewContainerRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const flowerId = e.dataTransfer.getData('text/flower-id');
            if (flowerId) {
              addStem(flowerId);
              audioManager.playFlowerSnip();
              useQuestStore.getState().completeStep('craft_bouquet');
            }
          }}
          className="relative flex h-[300px] w-full shrink-0 flex-col bg-gradient-to-b from-[#FAF0E8] via-[#F7E8DE] to-[#EED9CB] md:h-auto md:w-[48%]"
        >
          <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#4A3228] shadow-sm backdrop-blur">
            <Flower2 className="h-3.5 w-3.5 text-[#C95F73]" />
            {stems.length}/15 cành · Xoay ngắm 360°
          </div>

          <div className="absolute right-3 top-3 z-10 flex gap-1">
            <button
              type="button"
              onClick={loadSampleBouquet}
              title="Bó mẫu gợi ý"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#4A3228] shadow hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={clearStems}
              title="Xóa hết cành"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-700 shadow hover:bg-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {canRender3D ? (
            <Canvas
              shadows
              dpr={[1, 1.75]}
              camera={{ position: [0, 0.36, 1.72], fov: 40 }}
              gl={{
                preserveDrawingBuffer: true,
                antialias: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
              }}
            >
              <color attach="background" args={['#F7ECE2']} />
              <Environment resolution={256} frames={1} environmentIntensity={0.85}>
                <Lightformer
                  form="rect"
                  intensity={2.6}
                  color="#FFF8EE"
                  scale={[4, 4, 1]}
                  position={[2.5, 2.8, 3]}
                  rotation={[0, -0.6, 0]}
                />
                <Lightformer
                  form="rect"
                  intensity={1.6}
                  color="#FFE2E8"
                  scale={[4, 3, 1]}
                  position={[-3, 1.5, 2]}
                  rotation={[0, 0.8, 0]}
                />
                <Lightformer
                  form="ring"
                  intensity={1.4}
                  color="#FFF2DC"
                  scale={2.5}
                  position={[0, 3.5, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                />
              </Environment>

              <ambientLight intensity={0.62} color="#FFF8F0" />
              <directionalLight
                position={[2.2, 3.8, 2.8]}
                intensity={1.35}
                color="#FFF5E6"
                castShadow
                shadow-mapSize-width={512}
                shadow-mapSize-height={512}
                shadow-normalBias={0.02}
              />
              <directionalLight position={[-2.2, 1.8, -1.8]} intensity={0.55} color="#FFDCE4" />

              <Bouquet3DPreview />

              <ContactShadows
                position={[0, -0.49, 0]}
                opacity={0.34}
                scale={1.7}
                blur={2.4}
                far={1.2}
                frames={1}
                color="#4E2E22"
              />
              <Sparkles
                count={18}
                scale={[1.2, 1.2, 1.2]}
                position={[0, 0.1, 0]}
                size={1.5}
                speed={0.25}
                opacity={0.45}
                color="#FFF7E6"
              />

              <OrbitControls
                target={[0, 0.05, 0]}
                enablePan={false}
                minDistance={1.05}
                maxDistance={2.4}
                autoRotate
                autoRotateSpeed={1.0}
              />
            </Canvas>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="flex flex-wrap justify-center gap-2">
                {stems.map((st) => {
                  const f = localShopRepository.getFlowerById(st.flowerId);
                  return (
                    <span
                      key={st.uid}
                      className="h-8 w-8 rounded-full border-2 border-white shadow"
                      style={{ backgroundColor: f?.colorHex ?? '#E88B9C' }}
                    />
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-[#705548]">
                Đang ở chế độ 2D nhẹ · Bấm &quot;Xuất ảnh chia sẻ&quot; để tải thiệp bó hoa!
              </p>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-3 bottom-2 text-center text-[11px] font-medium text-[#7C5E4E]">
            Mẹo: Kéo thả loài hoa vào khung này hoặc bấm nút + để cắm thêm
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex flex-1 flex-col overflow-y-auto p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#A34258]">
                <Heart className="h-3 w-3 fill-current" />
                Góc cắm hoa dành tặng người thương
              </div>
              <h2 className="mt-1 font-serif text-xl font-bold text-[#4A3228]">
                Tự Tay Phối Bó Hoa 3D
              </h2>
              <p className="text-xs text-[#7C5E4E]">
                Chọn từng đóa hoa, giấy gói Hàn Quốc, viết thiệp &amp; lưu ảnh kỷ niệm
              </p>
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

          {/* Flower Picker */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8C6957]">
              1. Chọn loài hoa yêu thích (tối đa 15 cành)
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {flowers.map((f) => {
                const count = countByFlower(f.id);
                return (
                  <div
                    key={f.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/flower-id', f.id)}
                    className="flex cursor-grab items-center justify-between rounded-2xl border border-[#ECE0D4] bg-white px-2.5 py-2 shadow-sm active:cursor-grabbing"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <img
                        src={f.imageUrl}
                        alt={f.nameVi}
                        className="h-9 w-9 shrink-0 rounded-xl border border-[#E6D7C8] object-cover shadow-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-bold leading-snug text-[#4A3228]">
                          {f.nameVi}
                        </div>
                        <div className="text-[10px] font-medium text-[#8C6957]">
                          {formatVnd(f.pricePerStemVnd)}/cành
                        </div>
                      </div>
                    </div>
                    <div className="ml-1 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          removeLastStemOfFlower(f.id);
                          audioManager.playStemRemove();
                        }}
                        disabled={count === 0}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5EAE0] text-[#4A3228] disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center text-xs font-bold text-[#4A3228]">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addStem(f.id);
                          audioManager.playFlowerSnip();
                          useQuestStore.getState().completeStep('craft_bouquet');
                        }}
                        disabled={stems.length >= 15}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#4A3228] text-white disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wrapping Paper */}
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#8C6957]">
              2. Giấy gói xếp nếp &amp; nơ lụa
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {WRAP_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWrapId(opt.id)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                    wrapId === opt.id
                      ? 'border-[#4A3228] bg-white shadow-sm'
                      : 'border-[#E6D7C8] bg-[#FAF3EB]'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: opt.colorHex }}
                  />
                  <span className="truncate">{opt.labelVi}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Greeting Card Note + Romantic Quick Picks */}
          <div className="mt-3">
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#8C6957]">
              3. Lời nhắn trên thiệp (tối đa 80 ký tự)
            </label>
            <input
              type="text"
              value={cardNote}
              onChange={(e) => setCardNote(e.target.value)}
              placeholder="Nhập lời nhắn thương yêu..."
              className="w-full rounded-xl border border-[#DFD0C0] bg-white px-3 py-2 text-xs text-[#4A3228] focus:border-[#4A3228] focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {ROMANTIC_NOTES.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCardNote(preset)}
                  className="rounded-full border border-[#EDD5DA] bg-[#FFF5F7] px-2.5 py-0.5 text-[10px] font-medium text-[#964156] transition hover:bg-[#FCE6EB]"
                >
                  {preset.slice(0, 28)}…
                </button>
              ))}
            </div>
          </div>

          {/* Footer Price & Actions */}
          <div className="mt-4 border-t border-[#EAE0D5] pt-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#705548]">Giá ước tính (gồm giấy gói)</span>
              <span className="text-lg font-bold text-[#C95F73]">{formatVnd(totalPrice)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportPng}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#DFD0C0] bg-white px-3 py-2.5 text-xs font-semibold text-[#4A3228] shadow-sm transition hover:bg-[#FAF1E6]"
              >
                <Download className="h-4 w-4 text-[#C95F73]" />
                Lưu thiệp
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (stems.length === 0) {
                    showToast('Hãy chọn ít nhất 1 cành hoa trước khi chia sẻ nhé!');
                    return;
                  }
                  const baseUrl = `${window.location.origin}${window.location.pathname}`;
                  const shareUrl = buildBouquetShareUrl(baseUrl, stems, wrapId, cardNote);
                  window.history.replaceState(null, '', shareUrl);
                  try {
                    if (navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(shareUrl);
                    }
                  } catch {
                    // ignore clipboard errors
                  }
                  audioManager.playClickPop();
                  showToast('Đã sao chép link chia sẻ bó hoa!');
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E5B8C0] bg-[#FDF0F2] px-3 py-2.5 text-xs font-semibold text-[#9E4255] shadow-sm transition hover:bg-[#F9DFE3]"
              >
                <Share2 className="h-4 w-4" />
                Chia sẻ link
              </button>
              <button
                type="button"
                onClick={() => {
                  if (summaryItems.length === 0) {
                    showToast('Hãy chọn ít nhất 1 cành hoa trước nhé!');
                    return;
                  }
                  const detail = `${summaryItems.map((i) => `${i.nameVi} ×${i.count}`).join(', ')} · ${wrap.labelVi}${cardNote.trim() ? ` · "${cardNote.trim()}"` : ''}`;
                  addCartItem({
                    id: `bouquet:${wrap.id}:${summaryItems.map((i) => `${i.nameVi}-${i.count}`).join('|')}`,
                    kind: 'bouquet',
                    titleVi: 'Bó hoa tự phối 3D',
                    detailVi: detail,
                    unitPriceVnd: totalPrice,
                  });
                  useQuestStore.getState().completeStep('craft_bouquet');
                  audioManager.playCelebrationChime();
                  openPanel('cart');
                  showToast('Đã thêm bó hoa tự phối vào giỏ!');
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#B84E64] px-3 py-2.5 text-xs font-semibold text-white shadow-md transition hover:bg-[#9E3E52]"
              >
                <ShoppingBag className="h-4 w-4" />
                Thêm vào giỏ
              </button>
              <button
                type="button"
                onClick={handleOrderZalo}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#4A3228] px-3 py-2.5 text-xs font-semibold text-[#FDF8F3] shadow-md transition hover:bg-[#3A251D]"
              >
                <MessageCircle className="h-4 w-4" />
                Gửi Zalo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BouquetBuilderModal;
