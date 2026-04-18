import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { Session } from '@supabase/supabase-js'
import { supabase, clearAuthStorage } from '../services/supabase'
import { AppUser } from '../types'

// ─── Context value interface ────────────────────────────────────────────────

interface AuthContextValue {
  session: Session | null
  user: AppUser | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string, studentId: string, role: 'student' | 'instructor') => Promise<void>
  signOut: () => Promise<void>
  loading: boolean
}

// ─── Context creation ────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// ─── Helper: fetch profile from `profiles` table ────────────────────────────

async function fetchProfile(userId: string, email: string): Promise<AppUser | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, student_id, role, device_id, created_at')
    .eq('id', userId)
    .single()

  if (error || !data) {
    // Profile row may not exist yet (e.g. trigger delay after signup).
    // Return a minimal user so the app doesn't get stuck on the login screen.
    return null
  }

  return {
    id: data.id,
    email,
    fullName: data.full_name,
    studentId: data.student_id ?? null,
    role: data.role as 'student' | 'instructor',
    deviceId: data.device_id ?? '',
    createdAt: data.created_at,
  }
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)

  // Sync user profile whenever the session changes
  const syncUser = useCallback(async (newSession: Session | null) => {
    if (!newSession) {
      setUser(null)
      return
    }
    const profile = await fetchProfile(
      newSession.user.id,
      newSession.user.email ?? ''
    )
    setUser(profile)
  }, [])

  useEffect(() => {
    // 1. Restore persisted session on mount
    supabase.auth.getSession().then(async ({ data: { session: initialSession }, error }) => {
      if (error) {
        // Corrupted or expired session — wipe it so the user can sign in fresh
        await clearAuthStorage()
        setSession(null)
        setUser(null)
        setLoading(false)
        return
      }
      setSession(initialSession)
      syncUser(initialSession).finally(() => setLoading(false))
    })

    // 2. Subscribe to auth state changes (sign-in, sign-out, token refresh, expiry)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
        // Session becomes null when token expires > user must re-authenticate
        syncUser(newSession)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [syncUser])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signUp = useCallback(async (
    email: string,
    password: string,
    fullName: string,
    studentId: string,
    role: 'student' | 'instructor'
  ) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          student_id: studentId || null,
          role,
        },
      },
    })
    if (error) throw error

    // If Supabase returns a session immediately (email confirmation disabled),
    // manually upsert the profile row in case the DB trigger hasn't fired yet.
    if (data.session && data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        student_id: studentId || null,
        role,
        email: data.user.email,
      }, { onConflict: 'id' })
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut()
    } catch {
      // Even if the server call fails, clear local state
    } finally {
      // Always wipe local storage so the next sign-in starts clean
      await clearAuthStorage()
      setSession(null)
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ session, user, signIn, signUp, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
