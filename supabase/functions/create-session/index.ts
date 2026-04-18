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

  // 2. Parse body
  let body: Record<string, unknown>
  try { body = await req.json() } catch {
    return errorResponse(400, 'BAD_REQUEST', 'Invalid JSON body')
  }

  const { classroomId, courseCode } = body as { classroomId?: string; courseCode?: string }
  if (!classroomId || !courseCode) {
    return errorResponse(400, 'BAD_REQUEST', 'Missing required fields: classroomId, courseCode')
  }

  // 3. Verify requesting user is the instructor of the classroom
  const { data: classroom } = await supabase
    .from('classrooms')
    .select('id, instructor_id')
    .eq('id', classroomId)
    .single()

  if (!classroom) return errorResponse(404, 'NOT_FOUND', 'Classroom not found')
  if (classroom.instructor_id !== user.id) {
    return errorResponse(403, 'FORBIDDEN', 'Only the classroom instructor can create sessions')
  }

  // 4. Check for existing open session
  const { data: existingSession } = await supabase
    .from('class_sessions')
    .select('id')
    .eq('classroom_id', classroomId)
    .eq('status', 'open')
    .single()

  if (existingSession) {
    return errorResponse(409, 'DUPLICATE_SESSION', 'An open session already exists for this classroom')
  }

  // 5. Insert new session
  const { data: session, error: insertError } = await supabase
    .from('class_sessions')
    .insert({ classroom_id: classroomId, instructor_id: user.id, course_code: courseCode, status: 'open' })
    .select()
    .single()

  if (insertError || !session) return errorResponse(500, 'DB_ERROR', 'Failed to create session')

  return new Response(
    JSON.stringify({ success: true, session }),
    { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
