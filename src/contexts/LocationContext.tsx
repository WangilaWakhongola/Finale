import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { GeofenceService } from '../services/geofence.service'
import { Coordinates } from '../types'

// ─── Context value interface ────────────────────────────────────────────────

interface LocationContextValue {
  coords: Coordinates | null
  permissionGranted: boolean
  watching: boolean
  requestPermission: () => Promise<boolean>
  refreshPosition: () => Promise<void>
}

// ─── Context creation ────────────────────────────────────────────────────────

const LocationContext = createContext<LocationContextValue | undefined>(undefined)

// ─── Provider ────────────────────────────────────────────────────────────────

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [coords, setCoords] = useState<Coordinates | null>(null)
  const [permissionGranted, setPermissionGranted] = useState(false)
  const [watching, setWatching] = useState(false)

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const granted = await GeofenceService.requestPermissions()
    setPermissionGranted(granted)
    return granted
  }, [])

  const refreshPosition = useCallback(async (): Promise<void> => {
    try {
      const position = await GeofenceService.getCurrentPosition()
      setCoords(position)
    } catch {
      // Silently ignore - coords remain at last known value
    }
  }, [])

  useEffect(() => {
    let subscription: { remove: () => void } | null = null

    async function startWatching() {
      const granted = await GeofenceService.requestPermissions()
      setPermissionGranted(granted)

      if (!granted) return

      setWatching(true)
      subscription = GeofenceService.watchPosition((newCoords) => {
        setCoords(newCoords)
      })
    }

    startWatching()

    return () => {
      subscription?.remove()
      setWatching(false)
    }
  }, [])

  return (
    <LocationContext.Provider
      value={{ coords, permissionGranted, watching, requestPermission, refreshPosition }}
    >
      {children}
    </LocationContext.Provider>
  )
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useLocation(): LocationContextValue {
  const ctx = useContext(LocationContext)
  if (!ctx) {
    throw new Error('useLocation must be used within a LocationProvider')
  }
  return ctx
}
