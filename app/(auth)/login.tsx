import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
  StatusBar, Modal,
} from 'react-native'
import { useRouter } from 'expo-router'
import Svg, { Path, Circle, Polyline } from 'react-native-svg'
import { useAuth } from '../../src/contexts/AuthContext'
import { BiometricService } from '../../src/services/biometric.service'
import { supabase } from '../../src/services/supabase'

const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const MUTED2 = '#B0A99F'
const ACCENT = '#1A3A5C'
const RED = '#8B1A1A'

function FingerprintIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
      <Path d="M12 8v4l3 3" />
    </Svg>
  )
}

function ShowIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={MUTED2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <Circle cx="12" cy="12" r="3" />
    </Svg>
  )
}

function HideIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={MUTED2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <Path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <Path d="M1 1l22 22" />
    </Svg>
  )
}

function SignInLoader({ visible }: { visible: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={loaderStyles.overlay}>
        <View style={loaderStyles.card}>
          <ActivityIndicator size="large" color={ACCENT} style={{ marginBottom: 16 }} />
          <Text style={loaderStyles.title}>Signing you in</Text>
          <Text style={loaderStyles.sub}>Verifying credentials securely</Text>
        </View>
      </View>
    </Modal>
  )
}

const loaderStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(26,58,92,0.85)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: SURFACE, borderRadius: 20, padding: 32, alignItems: 'center', width: 240 },
  title: { fontSize: 16, fontWeight: '600', color: ACCENT, marginBottom: 4 },
  sub: { fontSize: 12, color: MUTED, textAlign: 'center' },
})

/**
 * Look up the email address for a given student_id / staff_id from the
 * profiles table, then sign in with that email + password.
 * Falls back to treating the input as a direct email if no profile is found.
 */
async function resolveEmailAndSignIn(
  signIn: (email: string, password: string) => Promise<void>,
  idOrEmail: string,
  password: string
): Promise<void> {
  const trimmed = idOrEmail.trim()

  // If it looks like an email already, use it directly
  if (trimmed.includes('@')) {
    await signIn(trimmed.toLowerCase(), password)
    return
  }

  // Otherwise look up the profile by student_id
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('student_id', trimmed.toUpperCase())
    .maybeSingle()

  if (error || !data) {
    throw new Error('No account found for that ID. Check your Student/Staff ID or use your email.')
  }

  // Get the email from auth.users via a Supabase RPC or from the session
  // We use the auth admin API indirectly: sign in with the user's UUID isn't
  // possible, so we store email in profiles too. Let's fetch it.
  const { data: profileWithEmail, error: emailError } = await supabase
    .from('profiles')
    .select('email')
    .eq('student_id', trimmed.toUpperCase())
    .maybeSingle()

  if (emailError || !profileWithEmail?.email) {
    throw new Error('Could not find email for this ID. Please sign in with your email address.')
  }

  await signIn(profileWithEmail.email.toLowerCase(), password)
}

export default function LoginScreen() {
  const { signIn, loading } = useAuth()
  const router = useRouter()

  const [role, setRole] = useState<'student' | 'lecturer'>('student')
  const [idOrEmail, setIdOrEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [biometricLoading, setBiometricLoading] = useState(false)

  function formatError(err: unknown): string {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.toLowerCase().includes('email not confirmed'))
      return 'Please confirm your email first. Check your inbox.'
    if (msg.toLowerCase().includes('invalid login') || msg.toLowerCase().includes('invalid credentials'))
      return 'Incorrect ID or password. Please try again.'
    if (msg.toLowerCase().includes('no account found'))
      return msg
    return msg || 'Sign in failed. Please try again.'
  }

  async function handleSignIn() {
    if (!idOrEmail.trim() || !password) {
      setError('Please enter your Student/Staff ID (or email) and password.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await resolveEmailAndSignIn(signIn, idOrEmail, password)
    } catch (err) {
      setError(formatError(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleBiometric() {
    setBiometricLoading(true)
    setError(null)
    try {
      const available = await BiometricService.isAvailable()
      if (!available) { setError('Biometric not available on this device.'); return }
      const success = await BiometricService.authenticate('Sign in to AttendU')
      if (!success) { setError('Biometric authentication failed.'); return }
      if (!idOrEmail.trim() || !password) { setError('Enter your ID and password first.'); return }
      await resolveEmailAndSignIn(signIn, idOrEmail, password)
    } catch (err) {
      setError(formatError(err))
    } finally {
      setBiometricLoading(false)
    }
  }

  const isLoading = loading || submitting

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor={ACCENT} />
      <SignInLoader visible={submitting || biometricLoading} />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Navy top half */}
        <View style={styles.loginTop}>
          <View style={styles.loginRing} />
          <Text style={styles.eyebrow}>Welcome Back</Text>
          <Text style={styles.loginTitle}>
            Attend<Text style={styles.loginTitleFade}>U</Text>
          </Text>
          <Text style={styles.loginSub}>
            Sign in with your Student ID or email
          </Text>
        </View>

        {/* Beige bottom form */}
        <View style={styles.loginForm}>

          {/* Role toggle — visual only, actual role comes from DB profile */}
          <View style={styles.roleRow}>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'student' && styles.roleBtnActive]}
              onPress={() => { setRole('student'); setError(null) }}
              accessibilityRole="button"
            >
              <Text style={[styles.roleBtnText, role === 'student' && styles.roleBtnTextActive]}>Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'lecturer' && styles.roleBtnActive]}
              onPress={() => { setRole('lecturer'); setError(null) }}
              accessibilityRole="button"
            >
              <Text style={[styles.roleBtnText, role === 'lecturer' && styles.roleBtnTextActive]}>Lecturer</Text>
            </TouchableOpacity>
          </View>

          {/* Student/Staff ID or email */}
          <Text style={styles.formLabel}>
            {role === 'lecturer' ? 'STAFF ID OR EMAIL' : 'STUDENT ID OR EMAIL'}
          </Text>
          <TextInput
            style={styles.formInput}
            placeholder={role === 'lecturer' ? 'e.g. STF/2019/042' : 'e.g. STU/2022/001'}
            placeholderTextColor={MUTED2}
            value={idOrEmail}
            onChangeText={t => { setIdOrEmail(t); setError(null) }}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!isLoading}
            accessibilityLabel={role === 'lecturer' ? 'Staff ID or email' : 'Student ID or email'}
          />

          {/* Password */}
          <Text style={styles.formLabel}>PASSWORD</Text>
          <View style={styles.eyeWrap}>
            <TextInput
              style={[styles.formInput, { paddingRight: 48 }]}
              placeholder="Enter password"
              placeholderTextColor={MUTED2}
              value={password}
              onChangeText={t => { setPassword(t); setError(null) }}
              secureTextEntry={!showPwd}
              textContentType="password"
              editable={!isLoading}
              accessibilityLabel="Password"
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPwd(v => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPwd ? 'Hide password' : 'Show password'}
            >
              {showPwd ? <HideIcon /> : <ShowIcon />}
            </TouchableOpacity>
          </View>

          {/* Error */}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText} accessibilityRole="alert">{error}</Text>
            </View>
          )}

          {/* Sign In button */}
          <TouchableOpacity
            style={[styles.btnPrimary, isLoading && styles.btnDisabled]}
            onPress={handleSignIn}
            disabled={isLoading}
            accessibilityRole="button"
          >
            {isLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.btnPrimaryText}>Sign In</Text>
            }
          </TouchableOpacity>

          {/* Forgot */}
          <View style={styles.forgotRow}>
            <Text style={styles.forgotText}>Forgot password? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} accessibilityRole="button">
              <Text style={styles.forgotLink}>Reset here</Text>
            </TouchableOpacity>
          </View>

          {/* Biometric */}
          <TouchableOpacity
            style={[styles.bioBtn, (biometricLoading || isLoading) && styles.btnDisabled]}
            onPress={handleBiometric}
            disabled={biometricLoading || isLoading}
            accessibilityRole="button"
          >
            <FingerprintIcon />
            <Text style={styles.bioBtnText}>Sign in with Fingerprint / Face ID</Text>
          </TouchableOpacity>

          {/* Sign up */}
          <View style={styles.signupRow}>
            <Text style={styles.signupPrompt}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/signup')} accessibilityRole="button">
              <Text style={styles.signupLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ACCENT },
  scroll: { flexGrow: 1 },

  loginTop: {
    backgroundColor: ACCENT,
    paddingHorizontal: 32,
    paddingTop: 72,
    paddingBottom: 32,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 260,
    justifyContent: 'flex-end',
  },
  loginRing: {
    position: 'absolute', right: -60, top: -60,
    width: 280, height: 280, borderRadius: 140,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  eyebrow: { fontSize: 10, letterSpacing: 3, color: 'rgba(255,255,255,0.4)', marginBottom: 12 },
  loginTitle: { fontSize: 40, fontWeight: '700', color: '#fff', lineHeight: 44, marginBottom: 8 },
  loginTitleFade: { color: 'rgba(255,255,255,0.45)' },
  loginSub: { fontSize: 14, color: 'rgba(255,255,255,0.45)', lineHeight: 22 },

  loginForm: {
    backgroundColor: BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: 48,
  },

  roleRow: { flexDirection: 'row', backgroundColor: SURFACE2, borderRadius: 10, padding: 4, marginBottom: 24 },
  roleBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  roleBtnActive: { backgroundColor: SURFACE, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  roleBtnText: { fontSize: 14, fontWeight: '500', color: MUTED },
  roleBtnTextActive: { color: ACCENT, fontWeight: '600' },

  formLabel: { fontSize: 11, letterSpacing: 1.5, color: MUTED, marginBottom: 8 },
  formInput: {
    backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2,
    borderRadius: 10, color: TEXT, fontSize: 15, padding: 14, marginBottom: 18,
  },
  eyeWrap: { position: 'relative' },
  eyeBtn: { position: 'absolute', right: 14, top: 16 },

  errorBox: {
    backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12, marginBottom: 14,
    borderWidth: 1, borderColor: 'rgba(139,26,26,0.2)',
  },
  errorText: { color: RED, fontSize: 13 },

  btnPrimary: { backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 16, alignItems: 'center', marginBottom: 14 },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: '#fff', fontSize: 15, fontWeight: '600', letterSpacing: 0.2 },

  forgotRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
  forgotText: { fontSize: 13, color: MUTED },
  forgotLink: { fontSize: 13, color: ACCENT, fontWeight: '600' },

  bioBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE,
    borderRadius: 10, paddingVertical: 14, marginBottom: 24,
  },
  bioBtnText: { fontSize: 14, color: TEXT },

  signupRow: { flexDirection: 'row', justifyContent: 'center' },
  signupPrompt: { fontSize: 13, color: MUTED },
  signupLink: { fontSize: 13, fontWeight: '600', color: ACCENT },
})
