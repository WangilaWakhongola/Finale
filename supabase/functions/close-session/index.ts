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

  const { sessionId } = body as { sessionId?: string }
  if (!sessionId) return errorResponse(400, 'BAD_REQUEST', 'Missing required field: sessionId')

  // 3. Load session and verify instructor ownership
  const { data: session } = await supabase
    .from('class_sessions')
    .select('id, instructor_id, status')
    .eq('id', sessionId)
    .single()

  if (!session) return errorResponse(404, 'NOT_FOUND', 'Session not found')
  if (session.instructor_id !== user.id) {
    return errorResponse(403, 'FORBIDDEN', 'Only the session instructor can close this session')
  }

  // 4. Update status='closed' and set ended_at=now()
  const { data: updatedSession, error: updateError } = await supabase
    .from('class_sessions')
    .update({ status: 'closed', ended_at: new Date().toISOString() })
    .eq('id', sessionId)
    .select()
    .single()

  if (updateError || !updatedSession) return errorResponse(500, 'DB_ERROR', 'Failed to close session')

  return new Response(
    JSON.stringify({ success: true, session: updatedSession }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
