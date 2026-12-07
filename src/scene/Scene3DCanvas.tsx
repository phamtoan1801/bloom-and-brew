import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { VirtualJoystick } from '../components/ui/VirtualJoystick';
import type { CapabilityProfile } from '../engine/deviceTier';
import { MainHud } from '../features/hud/MainHud';
import { LoadingWelcome } from '../features/loading/LoadingWelcome';
import { useGameConfigStore } from '../stores/useGameConfigStore';
import { useSceneStore } from '../stores/useSceneStore';
import { Experience } from './Experience';

export default function Scene3DCanvas({ capability }: { capability: CapabilityProfile }) {
  const dpr = useSceneStore((s) => s.dpr);
  const setRenderMode = useSceneStore((s) => s.setRenderMode);
  const shadowsEnabled = useGameConfigStore((s) => s.shadowsEnabled);
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const dprCap = useGameConfigStore((s) => s.dprCap);
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  const activeShadows = capability.enableShadows && shadowsEnabled && qualityPreset !== 'low';

  return (
    <>
      <Canvas
        shadows={activeShadows}
        dpr={[1, Math.min(dpr, dprCap)]}
        camera={{ position: [0.4, 2.35, 14.5], fov: 56, near: 0.2, far: 120 }}
        gl={{
          antialias: qualityPreset !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          canvasCleanupRef.current?.();
          const canvas = gl.domElement;
          const onLost = (e: Event) => {
            if (useSceneStore.getState().renderMode !== '3d') return;
            e.preventDefault();
            setRenderMode(
              '2d',
              'Kết nối đồ họa 3D (WebGL) bị gián đoạn trên thiết bị. Đã tự động chuyển sang bản 2D nhẹ.',
            );
          };
          canvas.addEventListener('webglcontextlost', onLost, false);
          canvasCleanupRef.current = () => {
            canvas.removeEventListener('webglcontextlost', onLost, false);
          };
        }}
      >
        <Experience capability={capability} />
      </Canvas>
      <MainHud />
      <VirtualJoystick />
      <LoadingWelcome />
    </>
  );
}
