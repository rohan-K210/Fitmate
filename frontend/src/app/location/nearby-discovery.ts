/** Browser location and distance helpers for nearby event discovery. */

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface NearbyEventCoordinates {
  routeType?: 'POINT' | 'ROUTE';
  lat?: number | null;
  lng?: number | null;
  startLat?: number | null;
  startLng?: number | null;
  endLat?: number | null;
  endLng?: number | null;
}

export type GeolocationState =
  | { status: 'idle' }
  | { status: 'requesting' }
  | { status: 'available'; coordinates: Coordinates }
  | { status: 'denied'; message: string }
  | { status: 'unavailable'; message: string };

export const DEFAULT_NEARBY_RADIUS_KM = 10;
export const MIN_NEARBY_RADIUS_KM = 1;
export const MAX_NEARBY_RADIUS_KM = 100;
export const NEARBY_RADIUS_STEP_KM = 1;

/** Requests the user's location without assuming or fabricating a fallback location. */
export function requestBrowserLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject({ status: 'unavailable', message: 'Location is not supported by this browser.' } satisfies GeolocationState);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      error => {
        const denied = error.code === error.PERMISSION_DENIED;
        reject({
          status: denied ? 'denied' : 'unavailable',
          message: denied
            ? 'Location permission was denied. Allow location access to filter nearby activities.'
            : 'Your location is currently unavailable. Try again or browse all activities.',
        } satisfies GeolocationState);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  });
}

/** Great-circle distance in kilometers. */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returns the nearest point distance for an event or route, or null if its
 * coordinates are missing/invalid. A route is considered nearby when either
 * its start or finish is within the selected radius.
 */
export function nearestEventDistanceKm(origin: Coordinates, event: NearbyEventCoordinates): number | null {
  const points: Coordinates[] = event.routeType === 'ROUTE'
    ? [validPoint(event.startLat, event.startLng), validPoint(event.endLat, event.endLng)]
        .filter((point): point is Coordinates => point !== null)
    : [validPoint(event.lat, event.lng)].filter((point): point is Coordinates => point !== null);

  return points.length ? Math.min(...points.map(point => distanceKm(origin, point))) : null;
}

/**
 * Nearby-only filtering. Events with no usable coordinates are deliberately
 * omitted from the nearby result; callers can show them in a separate
 * "Location not provided" group or offer an "All activities" view.
 */
export function isWithinNearbyRadius(
  origin: Coordinates,
  event: NearbyEventCoordinates,
  radiusKm = DEFAULT_NEARBY_RADIUS_KM,
): boolean {
  const distance = nearestEventDistanceKm(origin, event);
  return distance !== null && distance <= radiusKm;
}

export function clampNearbyRadius(radiusKm: number): number {
  return Math.min(MAX_NEARBY_RADIUS_KM, Math.max(MIN_NEARBY_RADIUS_KM, radiusKm));
}

function validPoint(lat?: number | null, lng?: number | null): Coordinates | null {
  return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90
    && typeof lng === 'number' && Number.isFinite(lng) && lng >= -180 && lng <= 180
    ? { lat, lng }
    : null;
}
