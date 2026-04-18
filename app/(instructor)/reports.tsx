import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, Share,
} from 'react-native'
import Svg, { Path, Line, Circle } from 'react-native-svg'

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

const UNIT_TABS = ['CS210', 'CS201', 'CS215', 'MAT201']

const BAR_DATA = [
  { week: 'W1', pct: 72 },
  { week: 'W2', pct: 85 },
  { week: 'W3', pct: 78 },
  { week: 'W4', pct: 90 },
  { week: 'W5', pct: 68 },
  { week: 'W6', pct: 88 },
  { week: 'W7', pct: 82 },
]

const AT_RISK = [
  { init: 'FN', bg: '#FDF3E0', fg: WARNING, name: 'Felix Nguyen',   id: 'STU/2022/0103', absences: 8, pct: 60 },
  { init: 'IP', bg: '#F5E8E8', fg: DANGER,  name: 'Irina Petrov',   id: 'STU/2022/0218', absences: 9, pct: 57 },
  { init: 'JM', bg: '#FDF3E0', fg: WARNING, name: 'Jake Morrison',  id: 'STU/2022/0334', absences: 7, pct: 67 },
  { init: 'LF', bg: '#F5E8E8', fg: DANGER,  name: 'Luca Ferrari',   id: 'STU/2022/0412', absences: 7, pct: 67 },
]

function barColor(pct: number) {
  if (pct >= 80) return GREEN
  if (pct >= 75) return WARNING
  return DANGER
}

function ExportIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <Path d="M7 10l5 5 5-5" />
      <Line x1="12" y1="15" x2="12" y2="3" />
    </Svg>
  )
}

export default function ReportsScreen() {
  const [activeTab, setActiveTab] = useState('CS210')

  async function handleExport(type: string) {
    await Share.share({
      title: `AttendU Report - ${activeTab}`,
      message: `Attendance report for ${activeTab} - Semester 1 2025/2026`,
    })
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Header — same pattern as student */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Reports</Text>
          <Text style={styles.name}>Semester 1  2025/2026</Text>
        </View>

        {/* Unit tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabsContent}>
          {UNIT_TABS.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="button"
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Summary cards — 2x2 grid matching todayCard style */}
        <View style={styles.summaryGrid}>
          {[
            { label: 'Avg Attendance', val: '82%', sub: 'Database Systems', color: GREEN },
            { label: 'At Risk',        val: '4',   sub: 'below 75%',        color: DANGER },
            { label: 'Sessions Held',  val: '14',  sub: 'of 18 planned',    color: ACCENT },
            { label: 'Perfect Attend.', val: '9',  sub: 'students',         color: WARNING },
          ].map(card => (
            <View key={card.label} style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>{card.label.toUpperCase()}</Text>
              <Text style={[styles.summaryVal, { color: card.color }]}>{card.val}</Text>
              <Text style={styles.summarySub}>{card.sub}</Text>
            </View>
          ))}
        </View>

        {/* Weekly trend */}
        <View style={styles.trendCard}>
          <Text style={styles.sectionTitle}>WEEKLY TREND — LAST 7 SESSIONS</Text>
          <View style={styles.barChart}>
            {BAR_DATA.map(({ week, pct }) => (
              <View key={week} style={styles.barCol}>
                <Text style={styles.barPctLbl}>{pct}%</Text>
                <View style={[styles.barFill, { height: Math.round(pct * 0.55), backgroundColor: barColor(pct) }]} />
                <Text style={styles.barDay}>{week}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* At-risk students */}
        <Text style={styles.sectionTitle}>AT-RISK STUDENTS</Text>
        {AT_RISK.map(s => (
          <View key={s.id} style={styles.atRiskCard}>
            <View style={[styles.atRiskAvatar, { backgroundColor: s.bg }]}>
              <Text style={[styles.atRiskAvatarText, { color: s.fg }]}>{s.init}</Text>
            </View>
            <View style={styles.atRiskInfo}>
              <Text style={styles.atRiskName}>{s.name}</Text>
              <Text style={styles.atRiskDetail}>{s.id}  {s.absences} absences</Text>
            </View>
            <Text style={[styles.atRiskPct, { color: s.pct < 65 ? DANGER : WARNING }]}>{s.pct}%</Text>
          </View>
        ))}

        {/* Export buttons */}
        <View style={styles.exportRow}>
          <TouchableOpacity style={styles.exportBtn} onPress={() => handleExport('pdf')} accessibilityRole="button">
            <ExportIcon />
            <Text style={styles.exportBtnText}>Export PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exportBtn} onPress={() => handleExport('csv')} accessibilityRole="button">
            <ExportIcon />
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  // Header — matches student header
  header: { paddingHorizontal: 24, paddingTop: 52, paddingBottom: 24 },
  greeting: { fontSize: 13, color: MUTED, marginBottom: 2 },
  name: { fontSize: 26, fontWeight: '600', color: TEXT },

  // Unit tabs
  tabsScroll: { marginHorizontal: 24, marginBottom: 20 },
  tabsContent: { gap: 8, paddingVertical: 2 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE },
  tabActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  tabText: { fontSize: 12, fontWeight: '500', color: MUTED },
  tabTextActive: { color: '#fff' },

  // Summary grid
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 24, gap: 12, marginBottom: 20 },
  summaryCard: { width: '47%', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 16 },
  summaryLabel: { fontSize: 10, color: MUTED, letterSpacing: 1, marginBottom: 8 },
  summaryVal: { fontSize: 30, fontWeight: '700', lineHeight: 32, marginBottom: 4 },
  summarySub: { fontSize: 11, color: MUTED },

  // Trend chart card
  trendCard: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 20, marginHorizontal: 24, marginBottom: 24 },
  sectionTitle: { fontSize: 11, color: MUTED, letterSpacing: 1.5, paddingHorizontal: 24, marginBottom: 14 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4 },
  barDay: { fontSize: 9, color: MUTED, letterSpacing: 0.3 },
  barPctLbl: { fontSize: 9, color: MUTED },

  // At-risk cards — same as student unitCard
  atRiskCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderLeftWidth: 3, borderLeftColor: DANGER, borderRadius: 18, padding: 16, marginHorizontal: 24, marginBottom: 10, gap: 12 },
  atRiskAvatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  atRiskAvatarText: { fontSize: 13, fontWeight: '600' },
  atRiskInfo: { flex: 1 },
  atRiskName: { fontSize: 14, fontWeight: '500', color: TEXT },
  atRiskDetail: { fontSize: 12, color: MUTED, marginTop: 2 },
  atRiskPct: { fontSize: 16, fontWeight: '700', flexShrink: 0 },

  // Export buttons
  exportRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, marginTop: 8, marginBottom: 16 },
  exportBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE },
  exportBtnText: { fontSize: 13, fontWeight: '500', color: TEXT },
})
