import { useLocation as useLocationContext } from '../contexts/LocationContext'
import { Coordinates } from '../types'

// ─── Hook return type ────────────────────────────────────────────────────────

interface UseLocationReturn {
  coords: Coordinates | null
  permissionGranted: boolean
  requestPermission: () => Promise<boolean>
  refreshPosition: () => Promise<void>
}

// ─── Hook ────────────────────────────────────────────────────────────────────

/**
 * Convenience hook that re-exports location state and actions from LocationContext.
 * Components should use this hook rather than consuming LocationContext directly.
 */
export function useLocation(): UseLocationReturn {
  const { coords, permissionGranted, requestPermission, refreshPosition } =
    useLocationContext()

  return { coords, permissionGranted, requestPermission, refreshPosition }
}
