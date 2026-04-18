import 'react-native-url-polyfill/auto'
import { createClient } from '@supabase/supabase-js'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. ' +
    'Ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set in .env'
  )
}

/**
 * Storage adapter:
 * - Web: localStorage (synchronous, wrapped to match async interface)
 * - Native: expo-secure-store (hardware-backed)
 *
 * Both adapters are fully async-compatible so Supabase never gets
 * a stale/undefined value back from getItem.
 */
const StorageAdapter = Platform.OS === 'web'
  ? {
      getItem: async (key: string): Promise<string | null> => {
        try { return localStorage.getItem(key) } catch { return null }
      },
      setItem: async (key: string, value: string): Promise<void> => {
        try { localStorage.setItem(key, value) } catch { /* ignore */ }
      },
      removeItem: async (key: string): Promise<void> => {
        try { localStorage.removeItem(key) } catch { /* ignore */ }
      },
    }
  : {
      getItem: (key: string) => SecureStore.getItemAsync(key),
      setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
      removeItem: (key: string) => SecureStore.deleteItemAsync(key),
    }

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: StorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

/**
 * Clears ALL Supabase auth keys from storage.
 * Call this after supabase.auth.signOut() to ensure no stale tokens remain.
 */
export async function clearAuthStorage(): Promise<void> {
  const prefix = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`
  const keys = [
    prefix,
    `${prefix}-code-verifier`,
    'supabase.auth.token',
    'supabase.auth.refreshToken',
  ]

  if (Platform.OS === 'web') {
    keys.forEach(k => { try { localStorage.removeItem(k) } catch { /* ignore */ } })
    // Also sweep any other sb- keys that may have been written
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith('sb-') || k.startsWith('supabase.auth'))
        .forEach(k => localStorage.removeItem(k))
    } catch { /* ignore */ }
  } else {
    await Promise.allSettled(keys.map(k => SecureStore.deleteItemAsync(k)))
  }
}
