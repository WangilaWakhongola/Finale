import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native'
import Svg, { Path, Circle } from 'react-native-svg'
import { useAuth } from '../../src/contexts/AuthContext'
import { useRouter } from 'expo-router'

// Design tokens — same as student side
const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const BORDER = 'rgba(0,0,0,0.08)'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const ACCENT = '#1A3A5C'
const DANGER = '#8B1A1A'
const GREEN = '#1A6641'

export default function InstructorProfile() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'AM'

  const infoRows = [
    { label: 'Department', value: 'Computer Science & Engineering' },
    { label: 'Staff ID',   value: user?.studentId ?? 'STF/2019/042' },
    { label: 'Email',      value: user?.email ?? 'a.mensah@campus.edu' },
    { label: 'Units Teaching', value: '4 this semester' },
  ]

  const settingsRows = [
    { label: 'Change Password',     value: 'Security',              onPress: () => router.push('/(auth)/forgot-password') },
    { label: 'Notifications',       value: 'Email + Push Enabled',  onPress: () => {} },
    { label: 'GPS Radius Default',  value: '50 metres',             onPress: () => {} },
    { label: 'Selfie Verification', value: 'Enabled (optional)',    onPress: () => {} },
  ]

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header — same pattern as student */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Profile</Text>
          <Text style={styles.name}>Dr. {user?.fullName?.split(' ').slice(-1)[0] ?? 'Mensah'}</Text>
        </View>

        {/* Avatar card — same todayCard style */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fullName}>{user?.fullName ?? 'Dr. Abena Mensah'}</Text>
            <Text style={styles.roleText}>Lecturer  Computer Science</Text>
            <View style={styles.activeBadge}>
              <View style={styles.activeDot} />
              <Text style={styles.activeBadgeText}>Active</Text>
            </View>
          </View>
        </View>

        {/* Info section */}
        <Text style={styles.sectionTitle}>INFORMATION</Text>
        <View style={styles.section}>
          {infoRows.map((row, i) => (
            <View key={row.label} style={[styles.row, i < infoRows.length - 1 && styles.rowBorder]}>
              <View style={styles.rowIconWrap}>
                <View style={styles.rowIconDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Text style={styles.rowValue}>{row.value}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Settings section */}
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>SETTINGS</Text>
        <View style={styles.section}>
          {settingsRows.map((row, i) => (
            <TouchableOpacity
              key={row.label}
              style={[styles.row, i < settingsRows.length - 1 && styles.rowBorder]}
              onPress={row.onPress}
              accessibilityRole="button"
            >
              <View style={styles.rowIconWrap}>
                <View style={styles.rowIconDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Text style={styles.rowValue}>{row.value}</Text>
              </View>
              <Text style={styles.rowArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sign out — same style as student */}
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut} accessibilityRole="button">
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  // Header — matches student
  header: { paddingHorizontal: 24, paddingTop: 52, paddingBottom: 24 },
  greeting: { fontSize: 13, color: MUTED, marginBottom: 2 },
  name: { fontSize: 26, fontWeight: '600', color: TEXT },

  // Avatar card — todayCard style
  avatarCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 20, marginHorizontal: 24, marginBottom: 24, gap: 16 },
  avatarCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { fontSize: 20, fontWeight: '700', color: '#fff' },
  fullName: { fontSize: 16, fontWeight: '600', color: TEXT, marginBottom: 2 },
  roleText: { fontSize: 13, color: MUTED, marginBottom: 8 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#E8F5EE', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GREEN },
  activeBadgeText: { fontSize: 11, fontWeight: '600', color: GREEN },

  sectionTitle: { fontSize: 11, color: MUTED, letterSpacing: 1.5, paddingHorizontal: 24, marginBottom: 12 },

  // Info / settings rows — same card style
  section: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, marginHorizontal: 24, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingHorizontal: 18, gap: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: BORDER },
  rowIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  rowIconDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: MUTED },
  rowLabel: { fontSize: 12, color: MUTED, marginBottom: 2 },
  rowValue: { fontSize: 14, fontWeight: '500', color: TEXT },
  rowArrow: { fontSize: 20, color: MUTED, marginLeft: 'auto' as any },

  // Sign out
  signOutBtn: { marginHorizontal: 24, marginTop: 20, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(139,26,26,0.2)', backgroundColor: 'rgba(139,26,26,0.05)', alignItems: 'center' },
  signOutText: { fontSize: 14, fontWeight: '500', color: DANGER },
})
