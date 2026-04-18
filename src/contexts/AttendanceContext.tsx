import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'
import { supabase } from '../services/supabase'
import { ClassSession, AttendanceResult } from '../types'

// ─── Context value interface ────────────────────────────────────────────────

interface AttendanceContextValue {
  activeSession: ClassSession | null
  submitting: boolean
  lastResult: AttendanceResult | null
  setSubmitting: (value: boolean) => void
  setLastResult: (result: AttendanceResult | null) => void
}

// ─── Context creation ────────────────────────────────────────────────────────

const AttendanceContext = createContext<AttendanceContextValue | undefined>(undefined)

// ─── Helper: map raw DB row to ClassSession ──────────────────────────────────

function rowToSession(row: Record<string, unknown>): ClassSession {
  return {
    id: row.id as string,
    classroomId: row.classroom_id as string,
    instructorId: row.instructor_id as string,
    courseCode: row.course_code as string,
    startedAt: row.started_at as string,
    endedAt: (row.ended_at as string | null) ?? null,
    status: row.status as 'open' | 'closed',
  }
}

// ─── Provider ────────────────────────────────────────────────────────────────

interface AttendanceProviderProps {
  children: React.ReactNode
  classroomId: string | null
}

export function AttendanceProvider({ children, classroomId }: AttendanceProviderProps) {
  const [activeSession, setActiveSession] = useState<ClassSession | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [lastResult, setLastResult] = useState<AttendanceResult | null>(null)

  // Fetch the current open session for the classroom on mount / classroomId change
  useEffect(() => {
    if (!classroomId) {
      setActiveSession(null)
      return
    }

    // Initial fetch
    supabase
      .from('class_sessions')
      .select('*')
      .eq('classroom_id', classroomId)
      .eq('status', 'open')
      .maybeSingle()
      .then(({ data }) => {
        setActiveSession(data ? rowToSession(data as Record<string, unknown>) : null)
      })

    // Realtime subscription for INSERT and UPDATE events on class_sessions
    const channel = supabase
      .channel(`class_sessions:classroom_id=eq.${classroomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'class_sessions',
          filter: `classroom_id=eq.${classroomId}`,
        },
        (payload) => {
          const session = rowToSession(payload.new as Record<string, unknown>)
          if (session.status === 'open') {
            setActiveSession(session)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'class_sessions',
          filter: `classroom_id=eq.${classroomId}`,
        },
        (payload) => {
          const session = rowToSession(payload.new as Record<string, unknown>)
          if (session.status === 'closed') {
            // Session was closed - clear active session immediately
            setActiveSession((prev) =>
              prev?.id === session.id ? null : prev
            )
          } else {
            setActiveSession(session)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [classroomId])

  return (
    <AttendanceContext.Provider
      value={{ activeSession, submitting, lastResult, setSubmitting, setLastResult }}
    >
      {children}
    </AttendanceContext.Provider>
  )
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAttendance(): AttendanceContextValue {
  const ctx = useContext(AttendanceContext)
  if (!ctx) {
    throw new Error('useAttendance must be used within an AttendanceProvider')
  }
  return ctx
}
