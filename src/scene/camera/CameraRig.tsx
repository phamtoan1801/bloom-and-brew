import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getEffectiveShopDimensions } from '../../config/shopDimensions';
import { getWaypointsForLayout } from '../../config/tourWaypoints';
import { localShopRepository } from '../../data/repository';
import { clampDelta } from '../../engine/collision';
import {
  FLOOR2_ELEVATION,
  getStreetColliders,
  resolveMultiFloorMovement,
  type SpatialPlayerState,
} from '../../engine/spatialNavigation';
import { audioManager } from '../../services/audioManager';
import { useAudioStore } from '../../stores/useAudioStore';
import { useGameConfigStore } from '../../stores/useGameConfigStore';
import { useInteractionStore } from '../../stores/useInteractionStore';
import { useLayoutStore } from '../../stores/useLayoutStore';
import { useNavigationStore } from '../../stores/useNavigationStore';
import { useQuestStore } from '../../stores/useQuestStore';
import { useSceneStore } from '../../stores/useSceneStore';

const EYE_HEIGHT_M = 1.58;

export function CameraRig() {
  const { camera, gl } = useThree();
  const mode = useNavigationStore((s) => s.mode);
  const currentZone = useNavigationStore((s) => s.currentZone);
  const waypointIndex = useNavigationStore((s) => s.waypointIndex);
  const tourAutoPlay = useNavigationStore((s) => s.tourAutoPlay);
  const focusTarget = useNavigationStore((s) => s.focusTarget);
  const teleportTarget = useNavigationStore((s) => s.teleportTarget);
  const activeLayout = useLayoutStore((s) => s.activeLayout);

  const fov = useGameConfigStore((s) => s.fov);

  const orbitRef = useRef<OrbitControlsImpl>(null);
  const overviewIntroFrames = useRef(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.08);
  const lookPointerId = useRef<number | null>(null);
  const lastPointer = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetPos = useRef(new THREE.Vector3(0.4, 2.35, 14.5));
  const targetLook = useRef(new THREE.Vector3(0, 3.1, 6.0));
  const currentLook = useRef(new THREE.Vector3(0, 3.1, 6.0));
  const autoPlayTimer = useRef(0);

  const spatialRef = useRef<SpatialPlayerState>({ x: 0, y: 0, z: 3.8, floor: 1 });
  const velRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const impulseRef = useRef(0);
  const stepDistRef = useRef(0);
  const bobPhaseRef = useRef(0);
  const lastTeleportSeqRef = useRef(0);
  const unlockedByAltRef = useRef(false);

  const dims = useMemo(() => getEffectiveShopDimensions(activeLayout), [activeLayout]);
  const floor1Colliders = useMemo(
    () => localShopRepository.computeLayoutColliders(activeLayout.id, 1),
    [activeLayout.id],
  );
  const floor2Colliders = useMemo(
    () => localShopRepository.computeLayoutColliders(activeLayout.id, 2),
    [activeLayout.id],
  );
  const streetColliders = useMemo(() => getStreetColliders(dims), [dims]);

  // Sync camera FOV dynamically from game config
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.1) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, fov]);

  // Sync spatial ambient audio zone while riding the guided Tour camera
  useEffect(() => {
    if (mode === 'tour') {
      audioManager.setZone(currentZone);
    }
  }, [mode, currentZone]);

  // Sync keyboard listeners for WASD / Arrow / Shift sprint, Alt cursor unlock, and Esc exit-3D
  useEffect(() => {
    const dom = gl.domElement;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current[e.code] = true;

      if (e.key === 'Alt') {
        if (useNavigationStore.getState().mode === 'free') {
          e.preventDefault();
          if (document.pointerLockElement === dom) {
            unlockedByAltRef.current = true;
            document.exitPointerLock?.();
          }
        }
        return;
      }

      if (e.key === 'Escape') {
        const activePanel = useInteractionStore.getState().activePanel;
        if (activePanel !== 'none') return;
        if (document.pointerLockElement !== dom) {
          useNavigationStore.getState().setPointerLocked(false);
          audioManager.setAudioMode('2d');
          useSceneStore.getState().setRenderMode('2d');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl.domElement]);

  // First-person Pointer Lock + mouse look (with touch/fallback drag support)
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === dom;
      useNavigationStore.getState().setPointerLocked(locked);
      if (!locked && useNavigationStore.getState().mode === 'free') {
        if (unlockedByAltRef.current) {
          unlockedByAltRef.current = false;
          useInteractionStore
            .getState()
            .showToast('Đã hiện chuột để chọn chức năng · Nhấp vào màn hình 3D để xoay tiếp');
        } else if (useInteractionStore.getState().activePanel === 'none') {
          useInteractionStore
            .getState()
            .showToast('Đã hiện chuột · Nhấn Esc lần nữa để thoát về Trang chủ 2D');
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const state = useNavigationStore.getState();
      if (state.mode === 'tour' && state.tourAutoPlay) {
        state.setTourAutoPlay(false);
      }
      if (state.mode === 'overview') {
        overviewIntroFrames.current = 0;
      }
      if (state.mode !== 'free') return;

      const activePanel = useInteractionStore.getState().activePanel;
      if (e.pointerType !== 'touch' && activePanel === 'none' && document.pointerLockElement !== dom) {
        try {
          const maybePromise = dom.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {
              // Pointer lock rejected (e.g. headless browser); drag-look fallback remains active
            });
          }
        } catch {
          // Fallback to drag-look below
        }
      }

      if (lookPointerId.current === null) {
        lookPointerId.current = e.pointerId;
        lastPointer.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const state = useNavigationStore.getState();
      if (state.mode !== 'free') return;

      const sens = useGameConfigStore.getState().mouseSensitivity;
      if (document.pointerLockElement === dom) {
        yawRef.current -= e.movementX * 0.0028 * sens;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current - e.movementY * 0.0022 * sens,
          -0.85,
          0.75,
        );
        return;
      }

      if (lookPointerId.current !== e.pointerId) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yawRef.current -= dx * 0.0042 * sens;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0032 * sens, -0.62, 0.52);
    };

    const onPointerRelease = (e: PointerEvent) => {
      if (lookPointerId.current === e.pointerId) {
        lookPointerId.current = null;
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerRelease);
    window.addEventListener('pointercancel', onPointerRelease);
    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerRelease);
      window.removeEventListener('pointercancel', onPointerRelease);
      if (document.pointerLockElement === dom) {
        document.exitPointerLock?.();
      }
    };
  }, [gl.domElement]);

  // Auto-release pointer lock when leaving Free Walk or opening any UI drawer/modal
  const activePanel = useInteractionStore((s) => s.activePanel);
  useEffect(() => {
    if ((mode !== 'free' || activePanel !== 'none') && document.pointerLockElement === gl.domElement) {
      document.exitPointerLock?.();
    }
  }, [mode, activePanel, gl.domElement]);

  // Handle explicit zone teleports (Phố / Tầng 1 / Lầu 2 / Ban Công)
  useEffect(() => {
    if (!teleportTarget || teleportTarget.seq === lastTeleportSeqRef.current) return;
    lastTeleportSeqRef.current = teleportTarget.seq;
    spatialRef.current = {
      x: teleportTarget.x,
      y: teleportTarget.y,
      z: teleportTarget.z,
      floor: teleportTarget.floor,
    };
    yawRef.current = teleportTarget.yaw;
    pitchRef.current = -0.05;
    camera.position.set(teleportTarget.x, teleportTarget.y + EYE_HEIGHT_M, teleportTarget.z);
  }, [teleportTarget, camera]);

  // Synchronize spatial coordinates when entering Free Walk
  useEffect(() => {
    if (mode === 'free') {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      yawRef.current = Math.atan2(-dir.x, -dir.z);
      pitchRef.current = THREE.MathUtils.clamp(Math.asin(dir.y), -0.5, 0.4);

      const isUpstairs = camera.position.y >= FLOOR2_ELEVATION - 0.3;
      const initFloor: 1 | 2 = isUpstairs ? 2 : 1;
      const initY = isUpstairs ? FLOOR2_ELEVATION : 0;

      const resolved = resolveMultiFloorMovement(
        { x: camera.position.x, y: initY, z: camera.position.z, floor: initFloor },
        { x: camera.position.x, z: camera.position.z },
        dims,
        floor1Colliders,
        floor2Colliders,
        streetColliders,
      );
      spatialRef.current = { x: resolved.x, y: resolved.y, z: resolved.z, floor: resolved.floor };
      camera.position.set(resolved.x, resolved.y + EYE_HEIGHT_M, resolved.z);
      useNavigationStore.getState().setCurrentZone(resolved.zone);
      useAudioStore.getState().setCurrentZone(resolved.zone);
      audioManager.setZone(resolved.zone);
    }
  }, [mode, camera, dims, floor1Colliders, floor2Colliders, streetColliders]);

  // Update target waypoint / overview / focus coordinates
  useEffect(() => {
    const waypoints = getWaypointsForLayout(activeLayout);
    const maxDim = Math.max(dims.width, dims.length);

    if (mode === 'tour') {
      const wp = waypoints[waypointIndex] ?? waypoints[0];
      targetPos.current.set(...wp.position);
      targetLook.current.set(...wp.lookAt);
      autoPlayTimer.current = 0;
    } else if (mode === 'overview') {
      targetPos.current.set(0.5, maxDim * 1.05, maxDim * 1.05);
      targetLook.current.set(0, 2.2, 1.5);
      overviewIntroFrames.current = 45;
    } else if (mode === 'focus' && focusTarget) {
      targetPos.current.set(...focusTarget.position);
      targetLook.current.set(...focusTarget.lookAt);
    }
  }, [mode, waypointIndex, focusTarget, activeLayout, dims]);

  useFrame((_, rawDelta) => {
    const dt = clampDelta(rawDelta);

    if (mode === 'free') {
      const nav = useNavigationStore.getState();
      const cfg = useGameConfigStore.getState();

      const pendingImpulse = nav.consumeCameraImpulse();
      if (pendingImpulse > 0 && !cfg.reducedMotion) {
        impulseRef.current = Math.min(0.14, impulseRef.current + pendingImpulse);
      }
      impulseRef.current *= Math.exp(-12 * dt);
      if (impulseRef.current < 0.0005) impulseRef.current = 0;

      let forwardInput = 0;
      let rightInput = 0;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) forwardInput += 1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) forwardInput -= 1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) rightInput += 1;
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) rightInput -= 1;

      forwardInput += nav.joystickY;
      rightInput += nav.joystickX;

      const mag = Math.hypot(forwardInput, rightInput);
      if (mag > 1) {
        forwardInput /= mag;
        rightInput /= mag;
      }

      const sprinting =
        Boolean(keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight']) || nav.isSprinting;
      const targetSpeed = cfg.walkSpeed * (sprinting ? 1.45 : 1.0);

      const forwardX = -Math.sin(yawRef.current);
      const forwardZ = -Math.cos(yawRef.current);
      const rightX = Math.cos(yawRef.current);
      const rightZ = -Math.sin(yawRef.current);

      const desiredVelX = mag > 0.02 ? (forwardX * forwardInput + rightX * rightInput) * targetSpeed : 0;
      const desiredVelZ = mag > 0.02 ? (forwardZ * forwardInput + rightZ * rightInput) * targetSpeed : 0;

      if (cfg.reducedMotion) {
        velRef.current.x = desiredVelX;
        velRef.current.z = desiredVelZ;
      } else {
        const accelFactor = 1 - Math.exp(-11 * dt);
        velRef.current.x += (desiredVelX - velRef.current.x) * accelFactor;
        velRef.current.z += (desiredVelZ - velRef.current.z) * accelFactor;
      }

      const currentSpeed = Math.hypot(velRef.current.x, velRef.current.z);
      const isMoving = currentSpeed > 0.04;

      if (isMoving) {
        const moveX = velRef.current.x * dt;
        const moveZ = velRef.current.z * dt;

        const prev = spatialRef.current;
        const resolved = resolveMultiFloorMovement(
          prev,
          { x: prev.x + moveX, z: prev.z + moveZ },
          dims,
          floor1Colliders,
          floor2Colliders,
          streetColliders,
        );

        const movedDist = Math.hypot(resolved.x - prev.x, resolved.z - prev.z);
        stepDistRef.current += movedDist;
        if (stepDistRef.current >= 0.62) {
          stepDistRef.current = 0;
          audioManager.playFootstep(resolved.surface);
        }

        if (resolved.crossedDoorway) {
          audioManager.playDoorBell();
          if (!cfg.reducedMotion) impulseRef.current = Math.min(0.12, impulseRef.current + 0.045);
          if (useQuestStore.getState().completeStep('enter_shop')) {
            useInteractionStore
              .getState()
              .showToast('🔔 Kính coong! Chào mừng ghé Bloom & Brew');
          }
        }

        if (resolved.floor === 2 && prev.floor === 1) {
          audioManager.playFloorSwitch(true);
          if (!cfg.reducedMotion) impulseRef.current = Math.min(0.12, impulseRef.current + 0.05);
        } else if (resolved.floor === 1 && prev.floor === 2) {
          audioManager.playFloorSwitch(false);
          if (!cfg.reducedMotion) impulseRef.current = Math.min(0.12, impulseRef.current + 0.05);
        }

        if (resolved.floor === 2 || resolved.zone === 'balcony') {
          if (useQuestStore.getState().completeStep('visit_floor2')) {
            useInteractionStore
              .getState()
              .showToast('✨ Đã lên Lầu 2 ngắm không gian Cafe & Ban công!');
          }
        }

        if (resolved.zone !== nav.currentZone) {
          nav.setCurrentZone(resolved.zone);
          useAudioStore.getState().setCurrentZone(resolved.zone);
          audioManager.setZone(resolved.zone);
        }

        spatialRef.current = {
          x: resolved.x,
          y: resolved.y,
          z: resolved.z,
          floor: resolved.floor,
        };

        const speedNorm = Math.min(1.4, currentSpeed / Math.max(0.5, cfg.walkSpeed));
        const useBob = cfg.headBobEnabled && !cfg.reducedMotion;
        if (useBob) bobPhaseRef.current += dt * (sprinting ? 12.5 : 9.0);
        const bobOffset = useBob ? Math.sin(bobPhaseRef.current) * 0.022 * speedNorm : 0;

        camera.position.set(
          resolved.x,
          resolved.y + EYE_HEIGHT_M + bobOffset + impulseRef.current,
          resolved.z,
        );
      } else {
        const targetEyeY = spatialRef.current.y + EYE_HEIGHT_M + impulseRef.current;
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetEyeY, Math.min(1, dt * 10));
      }

      if (camera instanceof THREE.PerspectiveCamera) {
        const targetFov = cfg.fov + (isMoving && sprinting && !cfg.reducedMotion ? 4.0 : 0);
        const nextFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-8 * dt));
        if (Math.abs(camera.fov - nextFov) > 0.02) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      const pitchWithImpulse = pitchRef.current - impulseRef.current * 0.45;
      const lookX = camera.position.x - Math.sin(yawRef.current) * Math.cos(pitchWithImpulse);
      const lookY = camera.position.y + Math.sin(pitchWithImpulse);
      const lookZ = camera.position.z - Math.cos(yawRef.current) * Math.cos(pitchWithImpulse);
      currentLook.current.set(lookX, lookY, lookZ);
      camera.lookAt(currentLook.current);
      return;
    }

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, fov, 1 - Math.exp(-8 * dt));
      camera.updateProjectionMatrix();
    }

    if (mode === 'tour' || mode === 'focus') {
      const reduced = useGameConfigStore.getState().reducedMotion;
      if (reduced) {
        camera.position.copy(targetPos.current);
        currentLook.current.copy(targetLook.current);
      } else {
        const lerpFactor = 1 - Math.exp(-3.4 * dt);
        camera.position.lerp(targetPos.current, lerpFactor);
        currentLook.current.lerp(targetLook.current, lerpFactor);
      }
      camera.lookAt(currentLook.current);

      if (mode === 'tour' && tourAutoPlay) {
        autoPlayTimer.current += dt;
        if (autoPlayTimer.current > 6.5) {
          autoPlayTimer.current = 0;
          useNavigationStore.getState().nextWaypoint();
        }
      }
      return;
    }

    if (mode === 'overview' && orbitRef.current) {
      if (overviewIntroFrames.current > 0) {
        if (useGameConfigStore.getState().reducedMotion) {
          overviewIntroFrames.current = 0;
          camera.position.copy(targetPos.current);
          orbitRef.current.target.copy(targetLook.current);
        } else {
          overviewIntroFrames.current -= 1;
          const lerpFactor = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(targetPos.current, lerpFactor);
          orbitRef.current.target.lerp(targetLook.current, lerpFactor);
        }
      }
      orbitRef.current.update();
    }
  });

  if (mode === 'overview') {
    const maxDim = Math.max(dims.width, dims.length);
    return (
      <OrbitControls
        ref={orbitRef}
        makeDefault
        target={[0, 2.2, 1.5]}
        enableDamping
        dampingFactor={0.08}
        minDistance={4.0}
        maxDistance={maxDim * 2.2}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    );
  }

  return null;
}
