import { create } from 'zustand';
import { getEffectiveShopDimensions } from '../config/shopDimensions';
import { TOUR_WAYPOINTS } from '../config/tourWaypoints';
import type { LayoutPreset, SpatialZone } from '../data/types';
import { FLOOR2_ELEVATION } from '../engine/spatialNavigation';

export type NavigationMode = 'tour' | 'free' | 'overview' | 'focus';

export interface CameraTarget {
  position: [number, number, number];
  lookAt: [number, number, number];
}

export interface TeleportCommand {
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
  yaw: number;
  seq: number;
}

interface NavigationState {
  mode: NavigationMode;
  waypointIndex: number;
  tourAutoPlay: boolean;
  focusTarget: CameraTarget | null;
  currentZone: SpatialZone;
  teleportTarget: TeleportCommand | null;
  joystickX: number;
  joystickY: number;
  isSprinting: boolean;
  isPointerLocked: boolean;
  cameraImpulse: number;
  setMode: (mode: NavigationMode) => void;
  setWaypointIndex: (index: number) => void;
  nextWaypoint: () => void;
  prevWaypoint: () => void;
  setTourAutoPlay: (auto: boolean) => void;
  focusCamera: (target: CameraTarget) => void;
  clearFocus: () => void;
  setCurrentZone: (zone: SpatialZone) => void;
  teleportToZone: (zone: 'street' | 'floor1' | 'floor2' | 'balcony', layout?: LayoutPreset | null) => void;
  setJoystick: (x: number, y: number) => void;
  setSprinting: (sprinting: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
  triggerCameraImpulse: (amount?: number) => void;
  consumeCameraImpulse: () => number;
}

let teleportSeq = 1;

export function getZoneForWaypointIndex(index: number): SpatialZone {
  const safe = ((index % TOUR_WAYPOINTS.length) + TOUR_WAYPOINTS.length) % TOUR_WAYPOINTS.length;
  if (safe === 0 || safe === 7) return 'street';
  if (safe >= 1 && safe <= 3) return 'floor1';
  if (safe === 4) return 'stairs';
  if (safe === 5) return 'floor2';
  return 'balcony';
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  mode: 'tour',
  waypointIndex: 0,
  tourAutoPlay: false,
  focusTarget: null,
  currentZone: 'street',
  teleportTarget: null,
  joystickX: 0,
  joystickY: 0,
  isSprinting: false,
  isPointerLocked: false,
  cameraImpulse: 0,
  setMode: (mode) =>
    set({
      mode,
      tourAutoPlay: mode === 'tour' ? get().tourAutoPlay : false,
      focusTarget: mode === 'focus' ? get().focusTarget : null,
      isSprinting: mode === 'free' ? get().isSprinting : false,
      isPointerLocked: mode === 'free' ? get().isPointerLocked : false,
    }),
  setWaypointIndex: (index) => {
    const safeIndex =
      ((index % TOUR_WAYPOINTS.length) + TOUR_WAYPOINTS.length) % TOUR_WAYPOINTS.length;
    set({
      waypointIndex: safeIndex,
      mode: 'tour',
      focusTarget: null,
      currentZone: getZoneForWaypointIndex(safeIndex),
    });
  },
  nextWaypoint: () => {
    const next = (get().waypointIndex + 1) % TOUR_WAYPOINTS.length;
    set({
      waypointIndex: next,
      mode: 'tour',
      focusTarget: null,
      currentZone: getZoneForWaypointIndex(next),
    });
  },
  prevWaypoint: () => {
    const prev = (get().waypointIndex - 1 + TOUR_WAYPOINTS.length) % TOUR_WAYPOINTS.length;
    set({
      waypointIndex: prev,
      mode: 'tour',
      focusTarget: null,
      currentZone: getZoneForWaypointIndex(prev),
    });
  },
  setTourAutoPlay: (tourAutoPlay) => set({ tourAutoPlay }),
  focusCamera: (focusTarget) => set({ mode: 'focus', focusTarget, tourAutoPlay: false }),
  clearFocus: () => set({ mode: 'free', focusTarget: null }),
  setCurrentZone: (currentZone) => set({ currentZone }),
  teleportToZone: (zone, layout) => {
    const dims = getEffectiveShopDimensions(layout);
    const halfL = dims.length / 2;
    let cmd: TeleportCommand;
    if (zone === 'street') {
      cmd = { x: 0, y: 0, z: halfL + 4.4, floor: 1, yaw: 0, seq: teleportSeq++ };
    } else if (zone === 'floor1') {
      cmd = { x: 0, y: 0, z: halfL - 1.5, floor: 1, yaw: 0, seq: teleportSeq++ };
    } else if (zone === 'floor2') {
      cmd = { x: 0, y: FLOOR2_ELEVATION, z: 1.0, floor: 2, yaw: 0.25, seq: teleportSeq++ };
    } else {
      cmd = { x: 0, y: FLOOR2_ELEVATION, z: halfL + 0.85, floor: 2, yaw: Math.PI, seq: teleportSeq++ };
    }
    set({
      mode: 'free',
      tourAutoPlay: false,
      focusTarget: null,
      currentZone: zone,
      teleportTarget: cmd,
    });
  },
  setJoystick: (joystickX, joystickY) => set({ joystickX, joystickY }),
  setSprinting: (isSprinting) => set({ isSprinting }),
  setPointerLocked: (isPointerLocked) => set({ isPointerLocked }),
  triggerCameraImpulse: (amount = 0.04) =>
    set((s) => ({ cameraImpulse: Math.min(0.12, s.cameraImpulse + amount) })),
  consumeCameraImpulse: () => {
    const imp = get().cameraImpulse;
    if (imp !== 0) set({ cameraImpulse: 0 });
    return imp;
  },
}));
