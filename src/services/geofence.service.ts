import * as Location from 'expo-location'
import { isInsideGeofence } from '../utils/haversine'
import { Coordinates, Geofence } from '../types'

const GPS_TIMEOUT_MS = 10_000

export const GeofenceService = {
  async requestPermissions(): Promise<boolean> {
    const { status } = await Location.requestForegroundPermissionsAsync()
    return status === 'granted'
  },

  async getCurrentPosition(): Promise<Coordinates> {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      timeInterval: GPS_TIMEOUT_MS,
    })
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy ?? 999,
      timestamp: location.timestamp,
    }
  },

  isInsideGeofence(coords: Coordinates, fence: Geofence): boolean {
    return isInsideGeofence(coords, fence)
  },

  watchPosition(callback: (coords: Coordinates) => void): { remove: () => void } {
    let subscription: Location.LocationSubscription | null = null

    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 5 },
      (location) => {
        callback({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy ?? 999,
          timestamp: location.timestamp,
        })
      }
    ).then((sub) => { subscription = sub })

    return {
      remove: () => { subscription?.remove() }
    }
  },
}
