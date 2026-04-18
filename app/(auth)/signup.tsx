import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView, StatusBar,
} from 'react-native'
import { useRouter } from 'expo-router'
import Svg, { Path, Circle, Polyline } from 'react-native-svg'
import { useAuth } from '../../src/contexts/AuthContext'

const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const MUTED2 = '#B0A99F'
const ACCENT = '#1A3A5C'
const RED = '#8B1A1A'
const GREEN = '#1A6641'

function BackIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="15 18 9 12 15 6" />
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

function CheckIcon() {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={GREEN} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <Path d="M22 4L12 14.01l-3-3" />
    </Svg>
  )
}

export default function SignUpScreen() {
  const { signUp } = useAuth()
  const router = useRouter()

  const [fullName, setFullName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<'student' | 'instructor'>('student')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSignUp() {
    setError(null)
    if (!fullName.trim()) { setError('Please enter your full name.'); return }
    if (!email.trim()) { setError('Please enter your email address.'); return }
    if (!password) { setError('Please enter a password.'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return }
    if (role === 'student' && !studentId.trim()) { setError('Please enter your Student ID.'); return }

    setSubmitting(true)
    try {
      await signUp(email.trim(), password, fullName.trim(), studentId.trim(), role)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <View style={styles.successContainer}>
        <StatusBar barStyle="dark-content" backgroundColor={BG} />
        <View style={styles.successIconWrap}>
          <CheckIcon />
        </View>
        <Text style={styles.successTitle}>Account Created</Text>
        <Text style={styles.successText}>
          Check your email to confirm your account, then sign in.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.replace('/(auth)/login')}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>Go to Sign In</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor={ACCENT} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Navy top — same as login */}
        <View style={styles.loginTop}>
          <View style={styles.loginRing} />
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button">
            <BackIcon />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Create Account</Text>
          <Text style={styles.loginTitle}>
            Attend<Text style={styles.loginTitleFade}>U</Text>
          </Text>
          <Text style={styles.loginSub}>Join your academic dashboard today</Text>
        </View>

        {/* Beige form */}
        <View style={styles.loginForm}>

          {/* Role selector */}
          <View style={styles.roleRow}>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'student' && styles.roleBtnActive]}
              onPress={() => setRole('student')}
              accessibilityRole="button"
            >
              <Text style={[styles.roleBtnText, role === 'student' && styles.roleBtnTextActive]}>Student</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'instructor' && styles.roleBtnActive]}
              onPress={() => setRole('instructor')}
              accessibilityRole="button"
            >
              <Text style={[styles.roleBtnText, role === 'instructor' && styles.roleBtnTextActive]}>Instructor</Text>
            </TouchableOpacity>
          </View>

          {/* Full Name */}
          <Text style={styles.formLabel}>FULL NAME</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Jane Smith"
            placeholderTextColor={MUTED2}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            editable={!submitting}
            accessibilityLabel="Full name"
          />

          {/* Student ID */}
          {role === 'student' && (
            <>
              <Text style={styles.formLabel}>STUDENT ID</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. STU/2022/001"
                placeholderTextColor={MUTED2}
                value={studentId}
                onChangeText={setStudentId}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!submitting}
                accessibilityLabel="Student ID"
              />
            </>
          )}

          {/* Email */}
          <Text style={styles.formLabel}>EMAIL ADDRESS</Text>
          <TextInput
            style={styles.formInput}
            placeholder="jane@university.edu"
            placeholderTextColor={MUTED2}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            editable={!submitting}
            accessibilityLabel="Email address"
          />

          {/* Password */}
          <Text style={styles.formLabel}>PASSWORD</Text>
          <View style={styles.eyeWrap}>
            <TextInput
              style={[styles.formInput, { paddingRight: 48 }]}
              placeholder="Min. 6 characters"
              placeholderTextColor={MUTED2}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
              editable={!submitting}
              accessibilityLabel="Password"
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(v => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <HideIcon /> : <ShowIcon />}
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <Text style={styles.formLabel}>CONFIRM PASSWORD</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Re-enter password"
            placeholderTextColor={MUTED2}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
            textContentType="newPassword"
            editable={!submitting}
            accessibilityLabel="Confirm password"
          />

          {/* Error */}
          {!!error && (
            <Text style={styles.errorText} accessibilityRole="alert">{error}</Text>
          )}

          {/* Submit */}
          <TouchableOpacity
            style={[styles.primaryBtn, submitting && styles.btnDisabled]}
            onPress={handleSignUp}
            disabled={submitting}
            accessibilityRole="button"
          >
            {submitting
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.primaryBtnText}>Create Account</Text>
            }
          </TouchableOpacity>

          {/* Sign in link */}
          <View style={styles.signupRow}>
            <Text style={styles.signupPrompt}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')} accessibilityRole="button">
              <Text style={styles.signupLink}>Sign In</Text>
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
    paddingTop: 56,
    paddingBottom: 32,
    position: 'relative',
    overflow: 'hidden',
    minHeight: 240,
    justifyContent: 'flex-end',
  },
  loginRing: {
    position: 'absolute', right: -60, top: -60,
    width: 280, height: 280, borderRadius: 140,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: { position: 'absolute', top: 56, left: 32, padding: 4 },
  eyebrow: { fontSize: 10, letterSpacing: 3, color: 'rgba(255,255,255,0.4)', marginBottom: 12 },
  loginTitle: { fontSize: 36, fontWeight: '700', color: '#fff', lineHeight: 40, marginBottom: 8 },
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

  errorText: { color: RED, fontSize: 13, marginBottom: 12, marginTop: -8 },

  primaryBtn: { backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 16, alignItems: 'center', marginBottom: 20 },
  btnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600', letterSpacing: 0.2 },

  signupRow: { flexDirection: 'row', justifyContent: 'center' },
  signupPrompt: { fontSize: 13, color: MUTED },
  signupLink: { fontSize: 13, fontWeight: '600', color: ACCENT },

  successContainer: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', padding: 32 },
  successIconWrap: { width: 88, height: 88, borderRadius: 24, backgroundColor: '#E8F5EE', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { fontSize: 24, fontWeight: '700', color: TEXT, marginBottom: 12, textAlign: 'center' },
  successText: { fontSize: 14, color: MUTED, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
})
