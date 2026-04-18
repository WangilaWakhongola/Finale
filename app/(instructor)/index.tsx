import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, Modal,
} from 'react-native'
import { useRouter } from 'expo-router'
import Svg, { Path, Polyline, Circle, Line } from 'react-native-svg'
import { useAuth } from '../../src/contexts/AuthContext'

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
const WARNING = '#7A4A00'

type SessionType = 'live' | 'upcoming' | 'ended'

interface SessionCard {
  code: string
  year: string
  name: string
  time: string
  room: string
  enrolled: number
  signed: number
  type: SessionType
}

const SESSIONS: SessionCard[] = [
  { code: 'CS210', year: 'Year 2', name: 'Database Systems',            time: '09:00 - 11:00',            room: 'Block B, Rm 204', enrolled: 28, signed: 22, type: 'live' },
  { code: 'CS201', year: 'Year 2', name: 'Data Structures & Algorithms', time: '07:00 - 09:00',            room: 'Block A, Rm 101', enrolled: 32, signed: 30, type: 'live' },
  { code: 'CS215', year: 'Year 2', name: 'Operating Systems',            time: '11:00 - 13:00',            room: 'Block C, Rm 310', enrolled: 30, signed: 0,  type: 'upcoming' },
  { code: 'MAT201', year: 'Year 2', name: 'Discrete Mathematics',        time: 'Yesterday  14:00 - 16:00', room: 'Block D, Rm 409', enrolled: 30, signed: 20, type: 'ended' },
]

const STATUS_CONFIG: Record<SessionType, { borderColor: string; badgeBg: string; badgeText: string; label: string }> = {
  live:     { borderColor: GREEN,   badgeBg: '#E8F5EE', badgeText: GREEN,   label: 'Live' },
  upcoming: { borderColor: ACCENT,  badgeBg: '#E8EFF6', badgeText: ACCENT,  label: 'Upcoming' },
  ended:    { borderColor: BORDER2, badgeBg: SURFACE2,  badgeText: MUTED,   label: 'Ended' },
}

function SessionIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <Circle cx="9" cy="7" r="4" />
      <Path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Svg>
  )
}

export default function InstructorHome() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [menuVisible, setMenuVisible] = useState(false)

  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'AM'
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const liveSessions = SESSIONS.filter(s => s.type === 'live')
  const upcomingSessions = SESSIONS.filter(s => s.type === 'upcoming')
  const endedSessions = SESSIONS.filter(s => s.type === 'ended')
  const atRisk = 5

  function renderSession(s: SessionCard, idx: number) {
    const cfg = STATUS_CONFIG[s.type]
    const pct = s.enrolled > 0 ? (s.signed / s.enrolled) * 100 : 0
    const barColor = s.type === 'ended' ? WARNING : s.type === 'live' ? GREEN : ACCENT

    return (
      <TouchableOpacity
        key={idx}
        style={[
          styles.unitCard,
          { borderLeftWidth: 3, borderLeftColor: cfg.borderColor },
          s.type === 'ended' && styles.unitEnded,
        ]}
        onPress={() => s.type !== 'ended' && router.push(`/(instructor)/session/${s.code}`)}
        activeOpacity={s.type === 'ended' ? 1 : 0.7}
        accessibilityRole="button"
      >
        <View style={styles.unitIconWrap}>
          <SessionIcon />
        </View>

        <View style={styles.unitInfo}>
          <Text style={styles.unitCode}>{s.code}  {s.year}</Text>
          <Text style={styles.unitName} numberOfLines={1}>{s.name}</Text>
          <Text style={styles.unitTime}>{s.time}  {s.room}</Text>

          {s.type !== 'upcoming' && (
            <View style={styles.progressRow}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: barColor }]} />
              </View>
              <Text style={styles.progressText}>
                {s.type === 'upcoming' ? '' : `${s.signed}/${s.enrolled}`}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.badge, { backgroundColor: cfg.badgeBg }]}>
          <Text style={[styles.badgeText, { color: cfg.badgeText }]}>{cfg.label}</Text>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header — same layout as student */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.name}>Dr. {user?.fullName?.split(' ').slice(-1)[0] ?? 'Mensah'}</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => setMenuVisible(true)} accessibilityRole="button">
            <Text style={styles.avatarText}>{initials}</Text>
          </TouchableOpacity>
        </View>

        {/* Today card — same as student todayCard */}
        <View style={styles.todayCard}>
          <Text style={styles.todayLabel}>TODAY'S OVERVIEW</Text>
          <Text style={styles.todayDate}>{today}</Text>
          <Text style={styles.todayMeta}>
            {user?.studentId ?? 'Lecturer'}  Semester 1  2025/2026
          </Text>
          {/* Quick stats inline */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statVal}>{SESSIONS.length}</Text>
              <Text style={styles.statLbl}>UNITS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: GREEN }]}>{liveSessions.length}</Text>
              <Text style={styles.statLbl}>LIVE NOW</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statVal, { color: DANGER }]}>{atRisk}</Text>
              <Text style={styles.statLbl}>AT RISK</Text>
            </View>
          </View>
        </View>

        {/* Live sessions */}
        {liveSessions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>LIVE NOW</Text>
            {liveSessions.map((s, i) => renderSession(s, i))}
          </>
        )}

        {/* Upcoming */}
        {upcomingSessions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>UPCOMING</Text>
            {upcomingSessions.map((s, i) => renderSession(s, i + 100))}
          </>
        )}

        {/* Ended */}
        {endedSessions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>ENDED TODAY</Text>
            {endedSessions.map((s, i) => renderSession(s, i + 200))}
          </>
        )}

      </ScrollView>

      {/* Menu modal — same as student */}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuSheet}>
            <View style={styles.menuHandle} />
            <View style={styles.menuHeader}>
              <Text style={styles.menuName}>{user?.fullName ?? 'Instructor'}</Text>
              <Text style={styles.menuId}>Lecturer  AttendU</Text>
            </View>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); router.push('/(instructor)/profile') }} accessibilityRole="button">
              <Text style={styles.menuItemText}>Profile & Settings</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); signOut() }} accessibilityRole="button">
              <Text style={[styles.menuItemText, { color: DANGER }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  // Header — matches student exactly
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingTop: 52, paddingBottom: 24 },
  greeting: { fontSize: 13, color: MUTED, marginBottom: 2 },
  name: { fontSize: 26, fontWeight: '600', color: TEXT },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  // Today card — matches student todayCard
  todayCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 20, marginHorizontal: 24, marginBottom: 24 },
  todayLabel: { fontSize: 11, color: MUTED, letterSpacing: 1.5, marginBottom: 10 },
  todayDate: { fontSize: 20, fontWeight: '600', color: TEXT, marginBottom: 4 },
  todayMeta: { fontSize: 13, color: MUTED, marginBottom: 16 },

  statsRow: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 32, backgroundColor: BORDER },
  statVal: { fontSize: 22, fontWeight: '600', color: TEXT, lineHeight: 24 },
  statLbl: { fontSize: 9, color: MUTED, letterSpacing: 0.5, marginTop: 3 },

  sectionTitle: { fontSize: 11, color: MUTED, letterSpacing: 1.5, paddingHorizontal: 24, marginBottom: 14 },

  // Unit cards — matches student unitCard
  unitCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 18, marginHorizontal: 24, marginBottom: 12, gap: 14 },
  unitEnded: { opacity: 0.65 },
  unitIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  unitInfo: { flex: 1, minWidth: 0 },
  unitCode: { fontSize: 12, color: MUTED, letterSpacing: 0.5, marginBottom: 2 },
  unitName: { fontSize: 15, fontWeight: '500', color: TEXT },
  unitTime: { fontSize: 12, color: MUTED, marginTop: 2 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  progressTrack: { flex: 1, height: 3, backgroundColor: SURFACE2, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  progressText: { fontSize: 11, color: MUTED, flexShrink: 0 },

  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, flexShrink: 0 },
  badgeText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },

  // Menu modal — matches student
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
