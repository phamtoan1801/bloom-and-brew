import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { HotspotSelection } from '../../data/types';
import { audioManager } from '../../services/audioManager';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useQuestStore } from '../../stores/useQuestStore';
import { useVfxStore } from '../../stores/useVfxStore';

const TAP_MAX_DISTANCE_PX = 8;

interface HotspotMarkerProps {
  position: [number, number, number];
  label: string;
  accentColor?: string;
  selection: HotspotSelection;
  showLabelOnHover?: boolean;
}

export function HotspotMarker({
  position,
  label,
  accentColor = '#E88B9C',
  selection,
}: HotspotMarkerProps) {
  const [hovered, setHovered] = useState(false);
  const ringRef = useRef<THREE.Mesh>(null);
  const clickPopRef = useRef(0);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const worldVec = useRef(new THREE.Vector3());
  const selectHotspot = useInteractionStore((s) => s.selectHotspot);
  const showToast = useInteractionStore((s) => s.showToast);

  useFrame((state, rawDelta) => {
    if (!ringRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    clickPopRef.current *= Math.exp(-10 * dt);
    if (clickPopRef.current < 0.005) clickPopRef.current = 0;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 3.2) * 0.14;
    const baseScale = hovered ? 1.25 : pulse;
    ringRef.current.scale.setScalar(baseScale + clickPopRef.current);
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDownPos.current) {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.current.x,
        e.clientY - pointerDownPos.current.y,
      );
      if (dist > TAP_MAX_DISTANCE_PX) return;
    }

    const reducedMotion = useGameConfigStore.getState().reducedMotion;
    if (!reducedMotion) {
      clickPopRef.current = 0.48;
      useNavigationStore.getState().triggerCameraImpulse(0.05);
    }

    if (ringRef.current) {
      ringRef.current.getWorldPosition(worldVec.current);
      useVfxStore
        .getState()
        .triggerBurst([worldVec.current.x, worldVec.current.y, worldVec.current.z], accentColor);
    }

    const quest = useQuestStore.getState();
    if (selection.kind === 'flower') {
      audioManager.playClickPop();
      if (quest.completeStep('inspect_flower')) {
        showToast('✨ Đã hoàn thành chặng: Ngắm hoa tươi Tầng 1!');
      }
    } else if (selection.kind === 'bar') {
      audioManager.playCoffeeOrder();
      if (quest.completeStep('order_drink')) {
        showToast('☕ Đã hoàn thành chặng: Ghé Quầy Order Tầng 1!');
      }
    } else {
      audioManager.playClickPop();
    }

    selectHotspot(selection);
  };

  return (
    <group position={position}>
      <mesh
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          audioManager.playUiHover();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[0.24, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh ref={ringRef}>
        <sphereGeometry args={[0.068, 12, 12]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive={accentColor}
          emissiveIntensity={hovered ? 1.9 : 1.15}
          roughness={0.2}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.09, 0.125, 16]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={hovered ? 0.9 : 0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {hovered && (
        <Html
          position={[0, 0.24, 0]}
          center
          distanceFactor={8}
          zIndexRange={[15, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full bg-[#4A3228]/92 px-3 py-1 text-xs font-medium text-[#FDF8F3] shadow-lg backdrop-blur">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
