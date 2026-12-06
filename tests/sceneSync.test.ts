import { describe, expect, it } from 'vitest';
import {
  map3DStateToTour2DScene,
  mapTour2DTo3DWaypoint,
} from '../src/config/sceneSync';

describe('Bidirectional 2D <-> 3D room sync', () => {
  it('maps every 2D tour scene to its matching 3D waypoint and spatial zone', () => {
    expect(mapTour2DTo3DWaypoint('facade')).toEqual({ waypointIndex: 0, zone: 'street' });
    expect(mapTour2DTo3DWaypoint('flower-stand')).toEqual({ waypointIndex: 1, zone: 'floor1' });
    expect(mapTour2DTo3DWaypoint('cafe-bar')).toEqual({ waypointIndex: 3, zone: 'floor1' });
    expect(mapTour2DTo3DWaypoint('aisle-stairs')).toEqual({ waypointIndex: 4, zone: 'stairs' });
    expect(mapTour2DTo3DWaypoint('lounge-floor2')).toEqual({ waypointIndex: 5, zone: 'floor2' });
    expect(mapTour2DTo3DWaypoint('balcony')).toEqual({ waypointIndex: 6, zone: 'balcony' });
  });

  it('maps 3D zone, waypoint index, and nav mode back to the matching 2D tour scene', () => {
    expect(map3DStateToTour2DScene('street', 0, 'tour')).toBe('facade');
    expect(map3DStateToTour2DScene('floor1', 1, 'tour')).toBe('flower-stand');
    expect(map3DStateToTour2DScene('floor1', 3, 'tour')).toBe('cafe-bar');
    expect(map3DStateToTour2DScene('floor1', 0, 'free')).toBe('flower-stand');
    expect(map3DStateToTour2DScene('stairs', 4, 'tour')).toBe('aisle-stairs');
    expect(map3DStateToTour2DScene('floor2', 5, 'tour')).toBe('lounge-floor2');
    expect(map3DStateToTour2DScene('balcony', 6, 'free')).toBe('balcony');
    expect(map3DStateToTour2DScene('floor1', 7, 'overview')).toBe('facade');
  });
});
