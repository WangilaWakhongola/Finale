import { Session } from '@supabase/supabase-js'

export interface AppUser {
  id: string
  email: string
  fullName: string
  studentId: string | null
  role: 'student' | 'instructor'
  deviceId: string
  createdAt: string
}

export interface Classroom {
  id: string
  name: string
  building: string | null
  latitude: number
  longitude: number
  radiusMeters: number
  instructorId: string
  createdAt: string
}

export interface ClassSession {
  id: string
  classroomId: string
  instructorId: string
  courseCode: string
  startedAt: string
  endedAt: string | null
  status: 'open' | 'closed'
}

export interface AttendanceRecord {
  id: string
  sessionId: string
  studentId: string
  markedAt: string
  latitude: number
  longitude: number
  accuracy: number
  deviceId: string
  verificationMethod: 'biometric' | 'pin' | 'password'
  serverVerified: boolean
}

export interface AttendanceReport {
  sessionId: string
  courseCode: string
  startedAt: string
  endedAt: string
  totalEnrolled: number
  presentCount: number
  absentCount: number
  attendanceRate: number
  records: AttendanceRecord[]
}

export type Coordinates = {
  latitude: number
  longitude: number
  accuracy: number
  timestamp?: number
}

export type Geofence = {
  latitude: number
  longitude: number
  radiusMeters: number
}

export type MarkAttendanceParams = {
  sessionId: string
  coordinates: Coordinates
  deviceId: string
  biometricVerified: boolean
}

export type AttendanceResult =
  | { success: true; record: AttendanceRecord }
  | { success: false; error: AttendanceError }

export type AttendanceError =
  | 'OUTSIDE_GEOFENCE'
  | 'ALREADY_MARKED'
  | 'SESSION_CLOSED'
  | 'BIOMETRIC_REQUIRED'
  | 'LOW_GPS_ACCURACY'
  | 'STALE_GPS_FIX'
  | 'NOT_ENROLLED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

export type ValidationResult =
  | { valid: true }
  | { valid: false; reason: 'LOW_ACCURACY' | 'STALE_FIX' | 'INVALID_COORDS' }

export type AppState = {
  auth: {
    session: Session | null
    user: AppUser | null
    loading: boolean
  }
  attendance: {
    activeSession: ClassSession | null
    submitting: boolean
    lastResult: AttendanceResult | null
  }
  location: {
    coords: Coordinates | null
    permissionGranted: boolean
    watching: boolean
  }
}
