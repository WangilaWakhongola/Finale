import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

function errorResponse(status: number, code: string, message: string): Response {
  return new Response(
    JSON.stringify({ success: false, error: code, message }),
    { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  // 1. Verify JWT
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return errorResponse(401, 'UNAUTHORIZED', 'Missing Authorization header')

  const { data: { user }, error: authError } = await supabase.auth.getUser(jwt)
  if (authError || !user) return errorResponse(401, 'UNAUTHORIZED', 'Invalid or expired token')

  // 2. Parse query param
  const url = new URL(req.url)
  const sessionId = url.searchParams.get('sessionId')
  if (!sessionId) return errorResponse(400, 'BAD_REQUEST', 'Missing required query parameter: sessionId')

  // 3. Load session with classroom; verify instructor ownership
  const { data: session } = await supabase
    .from('class_sessions')
    .select('*, classrooms(*)')
    .eq('id', sessionId)
    .single()

  if (!session) return errorResponse(404, 'NOT_FOUND', 'Session not found')

  const classroom = session.classrooms as { id: string; instructor_id: string }
  if (classroom.instructor_id !== user.id) {
    return errorResponse(403, 'FORBIDDEN', 'Only the classroom instructor can view this report')
  }

  // 4. Count total enrolled students
  const { count: totalEnrolled } = await supabase
    .from('enrollments')
    .select('id', { count: 'exact', head: true })
    .eq('classroom_id', classroom.id)

  const enrolledCount = totalEnrolled ?? 0

  // 5. Fetch server-verified attendance records
  const { data: records, error: logsError } = await supabase
    .from('attendance_logs')
    .select('*')
    .eq('session_id', sessionId)
    .eq('server_verified', true)

  if (logsError) return errorResponse(500, 'DB_ERROR', 'Failed to fetch attendance records')

  const attendanceRecords = records ?? []

  // 6. Compute stats — invariant: presentCount + absentCount === totalEnrolled
  const presentCount = attendanceRecords.length
  const absentCount = enrolledCount - presentCount
  const attendanceRate = enrolledCount > 0 ? presentCount / enrolledCount : 0

  const report = {
    sessionId,
    courseCode: session.course_code as string,
    startedAt: session.started_at as string,
    endedAt: (session.ended_at as string | null) ?? null,
    totalEnrolled: enrolledCount,
    presentCount,
    absentCount,
    attendanceRate,
    records: attendanceRecords.map((r: Record<string, unknown>) => ({
      id: r.id,
      sessionId: r.session_id,
      studentId: r.student_id,
      markedAt: r.marked_at,
      latitude: r.latitude,
      longitude: r.longitude,
      accuracy: r.accuracy,
      deviceId: r.device_id,
      verificationMethod: r.verification_method,
      serverVerified: r.server_verified,
    })),
  }

  return new Response(
    JSON.stringify({ success: true, report }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
