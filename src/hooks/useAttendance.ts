import { useState, useCallback } from 'react'
import { AttendanceService } from '../services/attendance.service'
import { BiometricService } from '../services/biometric.service'
import { getDeviceId } from '../utils/deviceId'
import { useLocation } from '../contexts/LocationContext'
import { useAttendance as useAttendanceContext } from '../contexts/AttendanceContext'
import { AttendanceError, AttendanceResult } from '../types'

// ─── Hook return type ────────────────────────────────────────────────────────

interface UseAttendanceReturn {
  submit: (sessionId: string) => Promise<void>
  loading: boolean
  error: AttendanceError | null
  lastResult: AttendanceResult | null
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAttendance(): UseAttendanceReturn {
  const { coords } = useLocation()
  const { setSubmitting, setLastResult, lastResult } = useAttendanceContext()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<AttendanceError | null>(null)

  const submit = useCallback(
    async (sessionId: string): Promise<void> => {
      setLoading(true)
      setSubmitting(true)
      setError(null)

      try {
        // 1. Biometric authentication
        const biometricVerified = await BiometricService.authenticate(
          'Authenticate to mark your attendance'
        )

        // 2. Get stable device ID
        const deviceId = await getDeviceId()

        // 3. Ensure we have a GPS fix
        if (!coords) {
          setError('LOW_GPS_ACCURACY')
          setLastResult({ success: false, error: 'LOW_GPS_ACCURACY' })
          return
        }

        // 4. Call AttendanceService with all required params
        const result = await AttendanceService.markAttendance({
          sessionId,
          coordinates: coords,
          deviceId,
          biometricVerified,
        })

        setLastResult(result)

        if (!result.success) {
          setError(result.error)
        } else {
          setError(null)
        }
      } catch {
        const unknownError: AttendanceError = 'UNKNOWN_ERROR'
        setError(unknownError)
        setLastResult({ success: false, error: unknownError })
      } finally {
        setLoading(false)
        setSubmitting(false)
      }
    },
    [coords, setSubmitting, setLastResult]
  )

  return { submit, loading, error, lastResult }
}
