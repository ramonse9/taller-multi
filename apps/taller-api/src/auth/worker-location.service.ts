import { Injectable } from '@nestjs/common';
import {
  WORKER_LOCATION_MAX_ACCURACY_METERS,
  WORKER_LOCATION_MAX_AGE_MS,
  WORKER_LOCATION_RADIUS_METERS,
} from '../subscriptions/subscription.types';

const EARTH_RADIUS_METERS = 6_371_000;
const RADIANS_PER_DEGREE = Math.PI / 180;
// Allow only floating-point error in angular differences at the boundary (under 10 nm).
const DISTANCE_EPSILON_METERS = 2 * Math.PI * EARTH_RADIUS_METERS * Number.EPSILON;

interface Coordinates {
  latitude: number;
  longitude: number;
}

function hasCoordinates(value: unknown): value is Coordinates {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'latitude' in value &&
    typeof value.latitude === 'number' &&
    Math.abs(value.latitude) <= 90 &&
    'longitude' in value &&
    typeof value.longitude === 'number' &&
    Math.abs(value.longitude) <= 180
  );
}

@Injectable()
export class WorkerLocationService {
  /** Haversine distance for decimal degrees. Invalid points have no distance. */
  distanceMeters(from: unknown, to: unknown): number | null {
    if (!hasCoordinates(from) || !hasCoordinates(to)) return null;

    const deltaLat = (to.latitude - from.latitude) * RADIANS_PER_DEGREE;
    const deltaLon = (to.longitude - from.longitude) * RADIANS_PER_DEGREE;
    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(from.latitude * RADIANS_PER_DEGREE) *
        Math.cos(to.latitude * RADIANS_PER_DEGREE) *
        Math.sin(deltaLon / 2) ** 2;
    const angle = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    return EARTH_RADIUS_METERS * angle;
  }

  /** Expects latitude, longitude, accuracy in meters and timestamp in Unix milliseconds. */
  isAllowed(workshop: unknown, reading: unknown): boolean {
    if (
      typeof reading !== 'object' ||
      reading === null ||
      !('accuracy' in reading) ||
      !('timestamp' in reading)
    )
      return false;

    const { accuracy, timestamp } = reading;
    if (
      typeof accuracy !== 'number' ||
      !Number.isFinite(accuracy) ||
      accuracy < 0 ||
      accuracy > WORKER_LOCATION_MAX_ACCURACY_METERS ||
      typeof timestamp !== 'number' ||
      !Number.isSafeInteger(timestamp)
    )
      return false;

    const age = Date.now() - timestamp;
    if (age < 0 || age > WORKER_LOCATION_MAX_AGE_MS) return false;

    const distance = this.distanceMeters(workshop, reading);
    return distance !== null && distance <= WORKER_LOCATION_RADIUS_METERS + DISTANCE_EPSILON_METERS;
  }
}
