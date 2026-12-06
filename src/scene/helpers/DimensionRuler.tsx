import { Html, Line } from '@react-three/drei';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useSceneStore } from '../../stores/useSceneStore';

export function DimensionRuler() {
  const showDimensions = useSceneStore((s) => s.showDimensions);
  const activePanel = useInteractionStore((s) => s.activePanel);
  const activeLayout = useLayoutStore((s) => s.activeLayout);

  if (!showDimensions || activePanel === 'bouquet' || activePanel === 'brand') return null;

  const { width: W, length: L, height: H } = getEffectiveShopDimensions(activeLayout);
  const gridSize = Math.ceil(Math.max(W, L));

  return (
    <group name="MetricDimensionRuler" position={[0, 0.03, 0]}>
      <gridHelper args={[gridSize, gridSize, '#C86D51', '#D9A794']} position={[0, 0.01, 0]} />

      <Line
        points={[
          [-W / 2, 0.05, L / 2 - 0.3],
          [W / 2, 0.05, L / 2 - 0.3],
        ]}
        color="#C84B31"
        lineWidth={2.5}
      />
      <Html position={[0, 0.25, L / 2 - 0.3]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md bg-[#C84B31] px-2 py-0.5 text-[11px] font-bold text-white shadow">
          Mặt tiền: {W.toFixed(1)} m
        </div>
      </Html>

      <Line
        points={[
          [0, 0.05, -L / 2 + 0.2],
          [0, 0.05, L / 2 - 0.2],
        ]}
        color="#2E7D6B"
        lineWidth={2.5}
      />
      <Html position={[0, 0.25, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md bg-[#2E7D6B] px-2 py-0.5 text-[11px] font-bold text-white shadow">
          Chiều sâu: {L.toFixed(1)} m · Diện tích: {Math.round(W * L)} m²
        </div>
      </Html>

      <Line
        points={[
          [-W * 0.15, 0.08, 2.2],
          [W * 0.15, 0.08, 2.2],
        ]}
        color="#D97706"
        lineWidth={2.5}
      />
      <Html position={[0, 0.3, 2.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-bold text-white shadow">
          Lối đi nắng rộng: {(W * 0.3).toFixed(1)} m
        </div>
      </Html>

      <Line
        points={[
          [-W / 2 + 0.25, 0, -L / 2 + 0.25],
          [-W / 2 + 0.25, H, -L / 2 + 0.25],
        ]}
        color="#5B4B8A"
        lineWidth={2}
      />
      <Html position={[-W / 2 + 0.75, H / 2, -L / 2 + 0.3]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md bg-indigo-700 px-2 py-0.5 text-[11px] font-bold text-white shadow">
          Trần cao: {H.toFixed(2)} m
        </div>
      </Html>
    </group>
  );
}
