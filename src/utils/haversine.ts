import { Coordinates, Geofence, ValidationResult } from '../types'

const EARTH_RADIUS_METERS = 6_371_000
const MAX_ACCURACY_METERS = 50
const MAX_FIX_AGE_MS = 30_000

/**
 * Compute great-circle distance between two GPS coordinates using the Haversine formula.
 * @precondition  -90 ≤ lat1, lat2 ≤ 90 and -180 ≤ lng1, lng2 ≤ 180
 * @postcondition Returns distance in metres ≥ 0
 */
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lng2 - lng1) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2

  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * Returns true only if the student's worst-case position (coords + accuracy buffer)
 * is within the geofence radius.
 * @precondition  coords.accuracy is a positive number in metres
 * @postcondition Returns false if accuracy > MAX_ACCURACY_METERS regardless of position
 */
export function isInsideGeofence(coords: Coordinates, fence: Geofence): boolean {
  if (coords.accuracy > MAX_ACCURACY_METERS) return false
  const distance = haversineDistance(
    coords.latitude, coords.longitude,
    fence.latitude, fence.longitude
  )
  return (distance + coords.accuracy) <= fence.radiusMeters
}

/**
 * Validates a GPS fix for accuracy and freshness.
 */
export function validateGPSFix(coords: Coordinates): ValidationResult {
  if (coords.accuracy > MAX_ACCURACY_METERS) {
    return { valid: false, reason: 'LOW_ACCURACY' }
  }
  if (coords.timestamp !== undefined) {
    const ageMs = Date.now() - coords.timestamp
    if (ageMs > MAX_FIX_AGE_MS) {
      return { valid: false, reason: 'STALE_FIX' }
    }
  }
  return { valid: true }
}

export { MAX_ACCURACY_METERS, MAX_FIX_AGE_MS }
