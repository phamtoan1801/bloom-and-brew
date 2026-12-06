import { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { VirtualJoystick } from '../components/ui/VirtualJoystick';
import { parseBouquetShareUrl } from '../engine/bouquetShare';
import { detectBrowserCapability } from '../engine/deviceTier';
import { BouquetBuilderModal } from '../features/bouquet-builder/BouquetBuilderModal';
import { BrandKitModal } from '../features/brand-kit/BrandKitModal';
import { CartDrawer } from '../features/cart/CartDrawer';
import { Home2DView } from '../features/home-2d/Home2DView';
import { MainHud } from '../features/hud/MainHud';
import { InspectorDrawer } from '../features/inspector/InspectorDrawer';
import { LoadingWelcome } from '../features/loading/LoadingWelcome';
import { QuestCompletionModal } from '../features/quest/QuestCompletionModal';
import { SettingsModal } from '../features/settings/SettingsModal';
import { StyleSwitcherPanel } from '../features/style-switcher/StyleSwitcherPanel';
import { Experience } from '../scene/Experience';
import { useBouquetStore } from '../stores/useBouquetStore';
import { useGameConfigStore } from '../stores/useGameConfigStore';
import { useInteractionStore } from '../stores/useInteractionStore';
import { useLayoutStore } from '../stores/useLayoutStore';
import { useNavigationStore } from '../stores/useNavigationStore';
import { useSceneStore } from '../stores/useSceneStore';
import { WebGLErrorBoundary } from './ErrorBoundary';

function ToastNotification() {
  const toastMessage = useInteractionStore((s) => s.toastMessage);
  const clearToast = useInteractionStore((s) => s.clearToast);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => clearToast(), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage, clearToast]);

  if (!toastMessage) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 px-4">
      <div className="rounded-2xl bg-[#4A3228] px-4 py-2.5 text-center text-xs font-medium text-[#FDF8F3] shadow-xl">
        {toastMessage}
      </div>
    </div>
  );
}

export function App() {
  const capability = useMemo(() => detectBrowserCapability(), []);
  const renderMode = useSceneStore((s) => s.renderMode);
  const dpr = useSceneStore((s) => s.dpr);
  const setDeviceTier = useSceneStore((s) => s.setDeviceTier);
  const setRenderMode = useSceneStore((s) => s.setRenderMode);

  const shadowsEnabled = useGameConfigStore((s) => s.shadowsEnabled);
  const qualityPreset = useGameConfigStore((s) => s.qualityPreset);
  const dprCap = useGameConfigStore((s) => s.dprCap);
  const initFromCapability = useGameConfigStore((s) => s.initFromCapability);
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    initFromCapability(capability.tier, capability.isMobile);
  }, [capability, initFromCapability]);

  useEffect(() => {
    const shared = parseBouquetShareUrl(window.location.search);
    if (!shared) return;
    useBouquetStore.getState().loadSharedBouquet(shared.items, shared.wrapId, shared.cardNote);
    useInteractionStore.getState().openPanel('bouquet');
    useInteractionStore.getState().showToast('💐 Đã mở bó hoa được chia sẻ!');
  }, []);

  useEffect(() => {
    setDeviceTier(capability.tier, Math.min(dprCap, capability.recommendedDpr));
    if (capability.shouldFallback2d) {
      setRenderMode('2d', capability.fallbackReason);
    }
  }, [capability, dprCap, setDeviceTier, setRenderMode]);

  useEffect(() => {
    if (import.meta.env.DEV) {
      window.__THREE_GAME_TEST_HOOKS__ = {
      seed: () => {},
      setPausedForScreenshot: (paused) => {
        useNavigationStore
          .getState()
          .setTourAutoPlay(!paused && useNavigationStore.getState().mode === 'tour');
      },
      setReducedMotion: (reduced) => {
        useGameConfigStore.getState().setReducedMotion(reduced);
      },
      hideDebugUi: (hide) => {
        if (hide) {
          useGameConfigStore.getState().setShowPerfHud(false);
          if (useSceneStore.getState().showDimensions) {
            useSceneStore.getState().toggleDimensions();
          }
        }
      },
      setState: (name) => {
        useSceneStore.getState().dismissWelcome();
        useInteractionStore.getState().closePanels();
        const layout = useLayoutStore.getState().activeLayout;
        const nav = useNavigationStore.getState();
        const scene = useSceneStore.getState();

        switch (name) {
          case 'home2d':
            scene.setTimeOfDay('morning');
            scene.setRenderMode('2d');
            break;
          case 'street':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('morning');
            scene.setViewFloor('all');
            nav.setWaypointIndex(0);
            break;
          case 'floor1_flowers':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('morning');
            scene.setViewFloor('all');
            nav.setWaypointIndex(1);
            break;
          case 'floor2_lounge':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('afternoon');
            scene.setViewFloor('all');
            nav.setWaypointIndex(5);
            break;
          case 'balcony':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('afternoon');
            scene.setViewFloor('all');
            nav.teleportToZone('balcony', layout);
            break;
          case 'overview':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('morning');
            scene.setViewFloor('all');
            nav.setMode('overview');
            break;
          case 'evening_street':
            scene.setRenderMode('3d');
            scene.setTimeOfDay('evening');
            scene.setViewFloor('all');
            nav.setWaypointIndex(0);
            break;
          default:
            throw new Error(`Unknown QA state: ${name}`);
        }
        return { state: name };
      },
    };
    }
    return () => {
      if (import.meta.env.DEV) {
        window.__THREE_GAME_TEST_HOOKS__ = undefined;
      }
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  const activeShadows = capability.enableShadows && shadowsEnabled && qualityPreset !== 'low';

  return (
    <div
      className={
        renderMode === '3d'
          ? 'relative h-[100dvh] w-full select-none overflow-hidden touch-none bg-[#FDF8F3]'
          : 'min-h-[100dvh] w-full overflow-x-hidden bg-[#FDF8F3] text-[#3D281F]'
      }
    >
      {renderMode === '2d' ? (
        <Home2DView />
      ) : (
        <WebGLErrorBoundary>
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
        </WebGLErrorBoundary>
      )}

      {/* Shared interactive drawers & modals working in BOTH 3D and 2D modes */}
      <InspectorDrawer />
      <StyleSwitcherPanel />
      <BouquetBuilderModal />
      <BrandKitModal />
      <CartDrawer />
      <SettingsModal />
      <QuestCompletionModal />
      <ToastNotification />
    </div>
  );
}
export default App;
