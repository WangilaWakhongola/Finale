import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const EARTH_RADIUS_METERS = 6_371_000

function errorResponse(status: number, code: string, message: string): Response {
  return new Response(
    JSON.stringify({ success: false, error: code, message }),
    { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
}

/**
 * Haversine formula — same implementation as the client-side haversine.ts.
 * @precondition  -90 ≤ lat1, lat2 ≤ 90 and -180 ≤ lng1, lng2 ≤ 180
 * @postcondition Returns distance in metres ≥ 0
 */
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const φ1 = (lat1 * Math.PI) / 180
  const φ2 = (lat2 * Math.PI) / 180
  const Δφ = ((lat2 - lat1) * Math.PI) / 180
  const Δλ = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  // 1. Verify JWT
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return errorResponse(401, 'UNAUTHORIZED', 'Missing Authorization header')

  const { data: { user }, error: authError } = await supabase.auth.getUser(jwt)
  if (authError || !user) return errorResponse(401, 'UNAUTHORIZED', 'Invalid or expired token')

  // 2. Parse body
  let body: Record<string, unknown>
  try { body = await req.json() } catch {
    return errorResponse(400, 'BAD_REQUEST', 'Invalid JSON body')
  }

  const { sessionId, latitude, longitude, accuracy, deviceId, verificationMethod } = body as {
    sessionId?: string; latitude?: number; longitude?: number
    accuracy?: number; deviceId?: string; verificationMethod?: string
  }

  if (!sessionId || latitude == null || longitude == null || accuracy == null || !deviceId || !verificationMethod) {
    return errorResponse(400, 'BAD_REQUEST', 'Missing required fields: sessionId, latitude, longitude, accuracy, deviceId, verificationMethod')
  }

  // 3. Load open session with classroom geofence
  const { data: session, error: sessionError } = await supabase
    .from('class_sessions')
    .select('*, classrooms(*)')
    .eq('id', sessionId)
    .eq('status', 'open')
    .single()

  if (sessionError || !session) return errorResponse(409, 'SESSION_CLOSED', 'Session is closed or does not exist')

  // 4. Server-side geofence check (authoritative)
  const fence = session.classrooms as { latitude: number; longitude: number; radius_meters: number }
  const distance = haversineDistance(latitude, longitude, fence.latitude, fence.longitude)
  if (distance + accuracy > fence.radius_meters) {
    return errorResponse(403, 'OUTSIDE_GEOFENCE', 'Student location is outside the classroom geofence')
  }

  // 5. Verify enrollment
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id')
    .eq('student_id', user.id)
    .eq('classroom_id', session.classroom_id)
    .single()

  if (!enrollment) return errorResponse(403, 'NOT_ENROLLED', 'Student is not enrolled in this classroom')

  // 6. Insert — UNIQUE(session_id, student_id) prevents duplicates
  const { data: record, error: insertError } = await supabase
    .from('attendance_logs')
    .insert({
      session_id: sessionId,
      student_id: user.id,
      latitude, longitude, accuracy,
      device_id: deviceId,
      verification_method: verificationMethod,
      server_verified: true,
    })
    .select()
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      return errorResponse(409, 'ALREADY_MARKED', 'Attendance already recorded for this session')
    }
    return errorResponse(500, 'DB_ERROR', 'Failed to insert attendance record')
  }

  return new Response(
    JSON.stringify({ success: true, record }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
