import { supabase } from './supabase'
import { GeofenceService } from './geofence.service'
import { validateGPSFix } from '../utils/haversine'
import {
  MarkAttendanceParams, AttendanceResult, AttendanceError,
  ClassSession, AttendanceReport, Classroom
} from '../types'

/**
 * Maps server-side error codes to typed AttendanceError values.
 */
export function mapServerError(error: unknown): AttendanceError {
  const code = (error as { message?: string })?.message ?? ''
  if (code.includes('OUTSIDE_GEOFENCE')) return 'OUTSIDE_GEOFENCE'
  if (code.includes('ALREADY_MARKED')) return 'ALREADY_MARKED'
  if (code.includes('SESSION_CLOSED')) return 'SESSION_CLOSED'
  if (code.includes('NOT_ENROLLED')) return 'NOT_ENROLLED'
  if (code.includes('UNAUTHORIZED')) return 'NETWORK_ERROR'
  return 'UNKNOWN_ERROR'
}

export const AttendanceService = {
  /**
   * Full attendance submission pipeline:
   * biometric gate > GPS accuracy gate > client geofence pre-check > Edge Function
   *
   * @precondition  User is authenticated (valid Supabase session)
   * @postcondition On success, exactly one attendance_logs row exists for (sessionId, studentId)
   */
  async markAttendance(params: MarkAttendanceParams): Promise<AttendanceResult> {
    // 1. Biometric gate
    if (!params.biometricVerified) {
      return { success: false, error: 'BIOMETRIC_REQUIRED' }
    }

    // 2. GPS accuracy gate
    const fixValidation = validateGPSFix(params.coordinates)
    if (!fixValidation.valid) {
      if (fixValidation.reason === 'STALE_FIX') return { success: false, error: 'STALE_GPS_FIX' }
      return { success: false, error: 'LOW_GPS_ACCURACY' }
    }

    // 3. Client-side geofence pre-check (fast UX feedback)
    const session = await AttendanceService.getActiveSession(params.sessionId)
    if (!session) return { success: false, error: 'SESSION_CLOSED' }

    const { data: classroomData } = await supabase
      .from('classrooms')
      .select('*')
      .eq('id', session.classroomId)
      .single()

    if (classroomData) {
      const classroom: Classroom = {
        id: classroomData.id,
        name: classroomData.name,
        building: classroomData.building,
        latitude: classroomData.latitude,
        longitude: classroomData.longitude,
        radiusMeters: classroomData.radius_meters,
        instructorId: classroomData.instructor_id,
        createdAt: classroomData.created_at,
      }
      const clientCheck = GeofenceService.isInsideGeofence(params.coordinates, classroom)
      if (!clientCheck) return { success: false, error: 'OUTSIDE_GEOFENCE' }
    }

    // 4. Server-side authoritative submission
    const { data, error } = await supabase.functions.invoke('mark-attendance', {
      body: {
        sessionId: params.sessionId,
        latitude: params.coordinates.latitude,
        longitude: params.coordinates.longitude,
        accuracy: params.coordinates.accuracy,
        deviceId: params.deviceId,
        verificationMethod: 'biometric',
      },
    })

    if (error) return { success: false, error: mapServerError(error) }
    if (!data?.success) return { success: false, error: mapServerError(data?.error) }

    return { success: true, record: data.record }
  },

  async getActiveSession(sessionId: string): Promise<ClassSession | null> {
    const { data } = await supabase
      .from('class_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('status', 'open')
      .single()

    if (!data) return null

    return {
      id: data.id,
      classroomId: data.classroom_id,
      instructorId: data.instructor_id,
      courseCode: data.course_code,
      startedAt: data.started_at,
      endedAt: data.ended_at,
      status: data.status,
    }
  },

  async getReport(sessionId: string): Promise<AttendanceReport> {
    const session = await supabase.auth.getSession()
    const token = session.data.session?.access_token ?? ''

    const url = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/attendance-report?sessionId=${sessionId}`
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    const result = await response.json()
    if (!result.success) throw new Error(result.error ?? 'Failed to fetch report')
    return result.report as AttendanceReport
  },
}
