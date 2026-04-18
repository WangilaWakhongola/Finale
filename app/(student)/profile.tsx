import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native'
import { useAuth } from '../../src/contexts/AuthContext'
import { useRouter } from 'expo-router'

//  Same palette as instructor side 
const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const BORDER = 'rgba(0,0,0,0.08)'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const ACCENT = '#1A3A5C'
const RED = '#8B1A1A'

export default function StudentProfile() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'ST'

  const infoRows = [
    { key: 'Programme', val: 'BSc. Computer Science' },
    { key: 'Academic Year', val: 'Year 2, Semester 1' },
    { key: 'Faculty', val: 'Science & Technology' },
    { key: 'Email', val: user?.email ?? 'student@campus.edu' },
  ]

  const settingsRows = [
    { key: 'Security', val: 'Change Password', onPress: () => router.push('/(auth)/forgot-password') },
    { key: 'Notifications', val: 'Push Alerts Enabled', onPress: () => {} },
    { key: 'Biometrics', val: 'Fingerprint Registered', onPress: () => {} },
  ]

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={ACCENT} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header - same style as instructor */}
        <View style={styles.header}>
          <View style={styles.headerRing} />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.name}>{user?.fullName ?? 'Student'}</Text>
          <Text style={styles.title}>{user?.studentId ?? ''}  Computer Science</Text>
        </View>

        {/* Info section */}
        <View style={styles.section}>
          {infoRows.map((row, i) => (
            <View key={row.key} style={[styles.row, i < infoRows.length - 1 && styles.rowBorder]}>
              <View style={styles.rowIcon} />
              <View>
                <Text style={styles.rowKey}>{row.key}</Text>
                <Text style={styles.rowVal}>{row.val}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Settings section */}
        <View style={[styles.section, { marginTop: 12 }]}>
          {settingsRows.map((row, i) => (
            <TouchableOpacity key={row.key} style={[styles.row, i < settingsRows.length - 1 && styles.rowBorder]} onPress={row.onPress} accessibilityRole="button">
              <View style={styles.rowIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowKey}>{row.key}</Text>
                <Text style={styles.rowVal}>{row.val}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sign out */}
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut} accessibilityRole="button">
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  header: { backgroundColor: ACCENT, paddingTop: 52, paddingBottom: 32, alignItems: 'center', position: 'relative', overflow: 'hidden' },
  headerRing: { position: 'absolute', width: 260, height: 260, borderRadius: 130, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', top: -80, left: -60 },
  avatar: { width: 72, height: 72, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 14, zIndex: 1 },
  avatarText: { fontSize: 24, fontWeight: '700', color: '#fff' },
  name: { fontSize: 22, fontWeight: '600', color: '#fff', marginBottom: 4, zIndex: 1 },
  title: { fontSize: 13, color: 'rgba(255,255,255,0.5)', zIndex: 1 },

  section: { backgroundColor: SURFACE, borderTopWidth: 1, borderBottomWidth: 1, borderColor: BORDER, marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, paddingHorizontal: 22 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: BORDER },
  rowIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center', marginRight: 14, flexShrink: 0 },
  rowIconText: { fontSize: 15, color: MUTED },
  rowKey: { fontSize: 12, color: MUTED, marginBottom: 2 },
  rowVal: { fontSize: 14, fontWeight: '500', color: TEXT },
  arrow: { marginLeft: 'auto', color: MUTED, fontSize: 18 },

  logoutBtn: { marginHorizontal: 22, marginTop: 16, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(139,26,26,0.2)', backgroundColor: 'rgba(139,26,26,0.05)', alignItems: 'center' },
  logoutText: { fontSize: 14, fontWeight: '500', color: RED },
})
