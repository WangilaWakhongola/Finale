import { useState, useCallback } from 'react'
import { supabase } from '../services/supabase'
import { ClassSession } from '../types'

// ─── Hook return type ────────────────────────────────────────────────────────

interface UseSessionReturn {
  activeSession: ClassSession | null
  createSession: (classroomId: string, courseCode: string) => Promise<ClassSession>
  closeSession: (sessionId: string) => Promise<void>
  loading: boolean
  error: string | null
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useSession(): UseSessionReturn {
  const [activeSession, setActiveSession] = useState<ClassSession | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createSession = useCallback(
    async (classroomId: string, courseCode: string): Promise<ClassSession> => {
      setLoading(true)
      setError(null)

      try {
        const { data, error: fnError } = await supabase.functions.invoke(
          'create-session',
          { body: { classroomId, courseCode } }
        )

        if (fnError) throw fnError
        if (!data?.session) throw new Error(data?.error ?? 'Failed to create session')

        const session: ClassSession = {
          id: data.session.id,
          classroomId: data.session.classroom_id,
          instructorId: data.session.instructor_id,
          courseCode: data.session.course_code,
          startedAt: data.session.started_at,
          endedAt: data.session.ended_at ?? null,
          status: data.session.status,
        }

        setActiveSession(session)
        return session
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const closeSession = useCallback(async (sessionId: string): Promise<void> => {
    setLoading(true)
    setError(null)

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        'close-session',
        { body: { sessionId } }
      )

      if (fnError) throw fnError
      if (!data?.success) throw new Error(data?.error ?? 'Failed to close session')

      setActiveSession(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { activeSession, createSession, closeSession, loading, error }
}
