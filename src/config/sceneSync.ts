import type { SpatialZone } from '../data/types';
import type { NavigationMode } from '../stores/useNavigationStore';
import type { Tour2DSceneId } from './tour2dScenes';

export interface WaypointMapping {
  waypointIndex: number;
  zone: SpatialZone;
}

const TOUR_2D_TO_3D: Record<Tour2DSceneId, WaypointMapping> = {
  facade: { waypointIndex: 0, zone: 'street' },
  'flower-stand': { waypointIndex: 1, zone: 'floor1' },
  'cafe-bar': { waypointIndex: 3, zone: 'floor1' },
  'aisle-stairs': { waypointIndex: 4, zone: 'stairs' },
  'lounge-floor2': { waypointIndex: 5, zone: 'floor2' },
  balcony: { waypointIndex: 6, zone: 'balcony' },
};

export function mapTour2DTo3DWaypoint(sceneId: Tour2DSceneId): WaypointMapping {
  return TOUR_2D_TO_3D[sceneId] ?? TOUR_2D_TO_3D.facade;
}

export function map3DStateToTour2DScene(
  zone: SpatialZone,
  waypointIndex: number,
  navMode: NavigationMode,
): Tour2DSceneId {
  if (navMode === 'overview') return 'facade';

  if (navMode === 'tour') {
    if (waypointIndex === 0) return 'facade';
    if (waypointIndex === 1 || waypointIndex === 2) return 'flower-stand';
    if (waypointIndex === 3) return 'cafe-bar';
    if (waypointIndex === 4) return 'aisle-stairs';
    if (waypointIndex === 5) return 'lounge-floor2';
    if (waypointIndex === 6) return 'balcony';
    if (waypointIndex === 7) return 'facade';
  }

  switch (zone) {
    case 'street':
      return 'facade';
    case 'floor1':
      return waypointIndex === 3 ? 'cafe-bar' : 'flower-stand';
    case 'stairs':
      return 'aisle-stairs';
    case 'floor2':
      return 'lounge-floor2';
    case 'balcony':
      return 'balcony';
    default:
      return 'facade';
  }
}
