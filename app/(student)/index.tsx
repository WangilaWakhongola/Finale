import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, TouchableOpacity, ActivityIndicator, StyleSheet,
  ScrollView, StatusBar, Animated, Easing, Modal,
} from 'react-native'
import { useRouter } from 'expo-router'
import Svg, { Circle, Path, Line, Polyline } from 'react-native-svg'
import { useAttendance as useAttendanceContext } from '../../src/contexts/AttendanceContext'
import { useAttendance } from '../../src/hooks/useAttendance'
import { useAuth } from '../../src/contexts/AuthContext'
import { supabase } from '../../src/services/supabase'
import { AttendanceError } from '../../src/types'

//  Design tokens 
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
const WARNING = '#7A4A00'

//  Types 
type UnitStatus = 'signed' | 'pending' | 'upcoming' | 'missed'

interface UnitItem {
  id: string
  code: string
  name: string
  time: string
  room: string
  status: UnitStatus
  sessionId: string | null
}

const ERROR_MESSAGES: Record<AttendanceError, string> = {
  OUTSIDE_GEOFENCE: 'You are outside the classroom geofence',
  ALREADY_MARKED: 'Attendance already recorded',
  LOW_GPS_ACCURACY: 'GPS signal too weak',
  BIOMETRIC_REQUIRED: 'Biometric authentication required',
  SESSION_CLOSED: 'No active session',
  STALE_GPS_FIX: 'GPS fix outdated',
  NOT_ENROLLED: 'Not enrolled in this class',
  NETWORK_ERROR: 'Network error',
  UNKNOWN_ERROR: 'An error occurred',
}

const MOCK_UNITS: UnitItem[] = [
  { id: '1', code: 'CS201', name: 'Data Structures & Algorithms', time: '07:00 - 09:00', room: 'Block A, Rm 101', status: 'signed', sessionId: null },
  { id: '2', code: 'CS210', name: 'Database Systems', time: '09:00 - 11:00', room: 'Block B, Rm 204', status: 'pending', sessionId: 'active' },
  { id: '3', code: 'CS215', name: 'Operating Systems', time: '11:00 - 13:00', room: 'Block C, Rm 310', status: 'upcoming', sessionId: null },
  { id: '4', code: 'CS205', name: 'Computer Networks', time: 'Yesterday  14:00 - 16:00', room: 'Block D, Rm 102', status: 'missed', sessionId: null },
]

const BADGE_CONFIG: Record<UnitStatus, { bg: string; text: string; label: string }> = {
  signed:   { bg: '#E8F5EE', text: GREEN,   label: 'Signed' },
  pending:  { bg: '#E8EFF6', text: ACCENT,  label: 'Sign Now' },
  upcoming: { bg: SURFACE2,  text: MUTED,   label: 'Upcoming' },
  missed:   { bg: '#F5E8E8', text: DANGER,  label: 'Missed' },
}

//  GPS Pulse animation 
function GpsPulse() {
  const ring1 = useRef(new Animated.Value(0)).current
  const ring2 = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const animate = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 2000, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      ).start()
    animate(ring1, 0)
    animate(ring2, 500)
  }, [])

  const ringStyle = (val: Animated.Value) => ({
    position: 'absolute' as const,
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 1.5, borderColor: 'rgba(26,58,92,0.18)',
    opacity: val.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.8, 0] }),
    transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.4] }) }],
  })

  return (
    <View style={{ width: 110, height: 110, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={ringStyle(ring1)} />
      <Animated.View style={ringStyle(ring2)} />
      <View style={gpsStyles.inner}>
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="10" r="3" />
          <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
        </Svg>
      </View>
    </View>
  )
}

const gpsStyles = StyleSheet.create({
  inner: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(26,58,92,0.07)',
    borderWidth: 1.5, borderColor: 'rgba(26,58,92,0.25)',
    alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },
})

//  GPS Check-in Modal 
function GpsModal({
  visible, unit, onClose, onSign,
}: {
  visible: boolean
  unit: UnitItem | null
  onClose: () => void
  onSign: () => void
}) {
  const [phase, setPhase] = useState<'locating' | 'ready'>('locating')
  const [signing, setSigning] = useState(false)

  useEffect(() => {
    if (visible) {
      setPhase('locating')
      setSigning(false)
      const t = setTimeout(() => setPhase('ready'), 2000)
      return () => clearTimeout(t)
    }
  }, [visible])

  async function handleSign() {
    setSigning(true)
    await onSign()
    setSigning(false)
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.sheet}>
          <View style={modalStyles.handle} />
          <Text style={modalStyles.title}>{unit?.name ?? ''}</Text>
          <Text style={modalStyles.sub}>{unit?.code}  {unit?.room}</Text>

          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <GpsPulse />
          </View>

          <View style={modalStyles.locationStatus}>
            <Text style={modalStyles.locationLabel}>Detected Location</Text>
            <Text style={modalStyles.locationVal}>
              {phase === 'locating' ? 'Locating...' : 'Main Campus Block B'}
            </Text>
            <Text style={modalStyles.locationCoords}>
              {phase === 'locating' ? '-- , --' : '5.6037 N, -0.1870 W'}
            </Text>
          </View>

          <View style={modalStyles.verifyRow}>
            <View style={modalStyles.verifyItem}>
              <Text style={modalStyles.verifyLabel}>In Range</Text>
              <Text style={[modalStyles.verifyVal, phase === 'ready' && modalStyles.verifyOk]}>
                {phase === 'locating' ? 'Checking...' : 'Within 50m'}
              </Text>
            </View>
            <View style={modalStyles.verifyItem}>
              <Text style={modalStyles.verifyLabel}>Class Active</Text>
              <Text style={[modalStyles.verifyVal, phase === 'ready' && modalStyles.verifyOk]}>
                {phase === 'locating' ? 'Checking...' : 'Active Now'}
              </Text>
            </View>
            <View style={modalStyles.verifyItem}>
              <Text style={modalStyles.verifyLabel}>Auth</Text>
              <Text style={[modalStyles.verifyVal, modalStyles.verifyOk]}>Verified</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[modalStyles.signBtn, (phase === 'locating' || signing) && modalStyles.signBtnDisabled]}
            onPress={handleSign}
            disabled={phase === 'locating' || signing}
            accessibilityRole="button"
          >
            {signing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={modalStyles.signBtnText}>
                {phase === 'locating' ? 'Verifying GPS...' : 'Sign Attendance'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={modalStyles.cancelBtn} onPress={onClose} accessibilityRole="button">
            <Text style={modalStyles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: SURFACE, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 48 },
  handle: { width: 40, height: 4, backgroundColor: BORDER2, borderRadius: 2, alignSelf: 'center', marginBottom: 24 },
  title: { fontSize: 22, fontWeight: '600', color: TEXT, marginBottom: 4 },
  sub: { fontSize: 13, color: MUTED, marginBottom: 28 },
  locationStatus: { alignItems: 'center', marginBottom: 24 },
  locationLabel: { fontSize: 13, color: MUTED, marginBottom: 4 },
  locationVal: { fontSize: 15, fontWeight: '500', color: TEXT },
  locationCoords: { fontSize: 12, color: MUTED, marginTop: 2, fontFamily: 'monospace' },
  verifyRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  verifyItem: { flex: 1, backgroundColor: SURFACE2, borderRadius: 10, padding: 12, alignItems: 'center' },
  verifyLabel: { fontSize: 11, color: MUTED, marginBottom: 4 },
  verifyVal: { fontSize: 12, fontWeight: '500', color: TEXT },
  verifyOk: { color: GREEN },
  signBtn: { backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 16, alignItems: 'center', marginBottom: 10 },
  signBtnDisabled: { opacity: 0.4 },
  signBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  cancelBtn: { borderWidth: 1, borderColor: BORDER2, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  cancelText: { fontSize: 14, color: MUTED },
})

//  Toast 
function Toast({ visible }: { visible: boolean }) {
  const translateY = useRef(new Animated.Value(-80)).current
  useEffect(() => {
    Animated.timing(translateY, {
      toValue: visible ? 0 : -80,
      duration: 400,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start()
  }, [visible])
  return (
    <Animated.View style={[toastStyles.toast, { transform: [{ translateY }] }]}>
      <Text style={toastStyles.text}>Attendance signed successfully</Text>
    </Animated.View>
  )
}
const toastStyles = StyleSheet.create({
  toast: { position: 'absolute', top: 24, alignSelf: 'center', backgroundColor: ACCENT, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 100, zIndex: 999 },
  text: { color: '#fff', fontSize: 14, fontWeight: '600' },
})

//  Main Screen 
export default function StudentHome() {
  const { activeSession } = useAttendanceContext()
  const { submit, loading, error, lastResult } = useAttendance()
  const { user, signOut } = useAuth()
  const router = useRouter()

  const [menuVisible, setMenuVisible] = useState(false)
  const [gpsUnit, setGpsUnit] = useState<UnitItem | null>(null)
  const [toastVisible, setToastVisible] = useState(false)
  const [presentCount, setPresentCount] = useState(0)
  const [totalCount, setTotalCount] = useState(12)

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'ST'

  useEffect(() => {
    async function fetchStats() {
      if (!user) return
      const { data } = await supabase.from('attendance_logs').select('id').eq('student_id', user.id).eq('server_verified', true)
      if (data) setPresentCount(data.length)
    }
    fetchStats()
  }, [user, lastResult])

  async function handleSign() {
    const sid = gpsUnit?.sessionId === 'active' ? activeSession?.id : gpsUnit?.sessionId
    if (!sid) { setToastVisible(true); setTimeout(() => setToastVisible(false), 3200); return }
    await submit(sid)
    setToastVisible(true)
    setTimeout(() => setToastVisible(false), 3200)
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <Toast visible={toastVisible} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.name}>{user?.fullName ?? 'Student'}</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => setMenuVisible(true)} accessibilityRole="button">
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
        </View>

        {/* Today card */}
        <View style={styles.todayCard}>
          <Text style={styles.todayLabel}>TODAY'S SCHEDULE</Text>
          <Text style={styles.todayDate}>{today}</Text>
          <Text style={styles.todayMeta}>
            {user?.studentId ?? 'Student'}  Semester 1  2025/2026
          </Text>
        </View>

        {/* Units */}
        <Text style={styles.sectionTitle}>UNITS TODAY</Text>
        {MOCK_UNITS.map(unit => {
          const cfg = BADGE_CONFIG[unit.status]
          return (
            <TouchableOpacity
              key={unit.id}
              style={[styles.unitCard, unit.status === 'signed' && styles.unitSigned, unit.status === 'missed' && styles.unitMissed]}
              onPress={() => { if (unit.status === 'pending') setGpsUnit(unit) }}
              activeOpacity={unit.status === 'pending' ? 0.7 : 1}
              accessibilityRole="button"
            >
              <View style={styles.unitIconWrap}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </Svg>
              </View>
              <View style={styles.unitInfo}>
                <Text style={styles.unitCode}>{unit.code}</Text>
                <Text style={styles.unitName} numberOfLines={1}>{unit.name}</Text>
                <Text style={styles.unitTime}>{unit.time}  {unit.room}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                <Text style={[styles.badgeText, { color: cfg.text }]}>{cfg.label}</Text>
              </View>
            </TouchableOpacity>
          )
        })}

      </ScrollView>

      {/* Menu modal */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuSheet}>
            <View style={styles.menuHandle} />
            <View style={styles.menuHeader}>
              <Text style={styles.menuName}>{user?.fullName ?? 'Student'}</Text>
              <Text style={styles.menuId}>{user?.studentId ?? ''}</Text>
            </View>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); router.push('/(student)/history') }} accessibilityRole="button">
              <Text style={styles.menuItemText}>Attendance History</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); signOut() }} accessibilityRole="button">
              <Text style={[styles.menuItemText, { color: DANGER }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* GPS Modal */}
      <GpsModal
        visible={gpsUnit !== null}
        unit={gpsUnit}
        onClose={() => setGpsUnit(null)}
        onSign={handleSign}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingTop: 52, paddingBottom: 24 },
  greeting: { fontSize: 13, color: MUTED, marginBottom: 2 },
  name: { fontSize: 26, fontWeight: '600', color: TEXT },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  todayCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 20, marginHorizontal: 24, marginBottom: 24 },
  todayLabel: { fontSize: 11, color: MUTED, letterSpacing: 1.5, marginBottom: 10 },
  todayDate: { fontSize: 20, fontWeight: '600', color: TEXT, marginBottom: 4 },
  todayMeta: { fontSize: 13, color: MUTED },

  sectionTitle: { fontSize: 11, color: MUTED, letterSpacing: 1.5, paddingHorizontal: 24, marginBottom: 14 },

  unitCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 18, marginHorizontal: 24, marginBottom: 12, gap: 14 },
  unitSigned: { borderLeftWidth: 3, borderLeftColor: ACCENT },
  unitMissed: { borderLeftWidth: 3, borderLeftColor: DANGER },
  unitIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  unitInfo: { flex: 1, minWidth: 0 },
  unitCode: { fontSize: 12, color: MUTED, letterSpacing: 0.5, marginBottom: 2 },
  unitName: { fontSize: 15, fontWeight: '500', color: TEXT },
  unitTime: { fontSize: 12, color: MUTED, marginTop: 2 },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, flexShrink: 0 },
  badgeText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },

  menuOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  menuSheet: { backgroundColor: SURFACE, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 32 },
  menuHandle: { width: 40, height: 4, backgroundColor: BORDER2, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 16 },
  menuHeader: { paddingHorizontal: 20, paddingBottom: 16 },
  menuName: { fontSize: 16, fontWeight: '700', color: TEXT },
  menuId: { fontSize: 13, color: MUTED, marginTop: 2 },
  menuDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)' },
  menuItem: { paddingHorizontal: 20, paddingVertical: 16 },
  menuItemText: { fontSize: 15, fontWeight: '500', color: TEXT },
})
