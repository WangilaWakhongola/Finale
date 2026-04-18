import React, { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, Share } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

//  Same palette as instructor side 
const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const BORDER = 'rgba(0,0,0,0.08)'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const MUTED2 = '#B0A99F'
const ACCENT = '#1A3A5C'
const GREEN = '#1A6641'
const GREEN_BG = '#E8F5EE'
const RED = '#8B1A1A'
const RED_BG = '#F5E8E8'
const AMBER = '#7A4A00'
const AMBER_BG = '#FDF3E0'

const UNIT_TABS = ['CS201', 'CS210', 'CS215', 'CS205', 'MAT201', 'CS220']

const BAR_DATA = [
  { week: 'W1', pct: 100 },
  { week: 'W2', pct: 100 },
  { week: 'W3', pct: 75 },
  { week: 'W4', pct: 100 },
  { week: 'W5', pct: 50 },
  { week: 'W6', pct: 0 },
  { week: 'W7', pct: 100 },
]

const UNITS = [
  { name: 'Data Structures & Algo', code: 'CS201', pct: 92, color: GREEN },
  { name: 'Database Systems',       code: 'CS210', pct: 85, color: GREEN },
  { name: 'Operating Systems',      code: 'CS215', pct: 78, color: AMBER },
  { name: 'Computer Networks',      code: 'CS205', pct: 68, color: RED },
  { name: 'Discrete Mathematics',   code: 'MAT201', pct: 60, color: RED },
  { name: 'Software Engineering',   code: 'CS220', pct: 80, color: ACCENT },
]

function barColor(pct: number) {
  if (pct >= 80) return GREEN
  if (pct >= 75) return AMBER
  return RED
}

// SVG ring - 75%
const R = 68
const CIRC = 2 * Math.PI * R
const OFFSET = CIRC * (1 - 0.75)

export default function AnalyticsScreen() {
  const [activeTab, setActiveTab] = useState('CS201')

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={SURFACE} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Top bar */}
        <View style={styles.topbar}>
          <Text style={styles.title}>Analytics</Text>
          <Text style={styles.sub}>Semester 1 - 2025/2026</Text>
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

        {/* Attendance ring */}
        <View style={styles.ringWrap}>
          <Svg width={160} height={160} viewBox="0 0 160 160" style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={80} cy={80} r={R} fill="none" stroke="#E8E4DE" strokeWidth={10} />
            <Circle cx={80} cy={80} r={R} fill="none" stroke={GREEN} strokeWidth={10}
              strokeDasharray={CIRC} strokeDashoffset={OFFSET} strokeLinecap="round" />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.ringPct}>75%</Text>
            <Text style={styles.ringLbl}>Overall</Text>
          </View>
        </View>

        {/* Summary grid */}
        <View style={styles.summaryGrid}>
          {[
            { label: 'Classes Attended', val: '42', sub: 'out of 56 total', color: GREEN },
            { label: 'Absences', val: '14', sub: 'need 75% to pass', color: RED },
            { label: 'Units Enrolled', val: '6', sub: 'this semester', color: ACCENT },
            { label: 'At Risk', val: '2', sub: 'units below threshold', color: AMBER },
          ].map(card => (
            <View key={card.label} style={styles.repCard}>
              <Text style={styles.repCardLabel}>{card.label.toUpperCase()}</Text>
              <Text style={[styles.repCardVal, { color: card.color }]}>{card.val}</Text>
              <Text style={styles.repCardSub}>{card.sub}</Text>
            </View>
          ))}
        </View>

        {/* Weekly trend */}
        <View style={styles.trendSection}>
          <Text style={styles.trendLabel}>WEEKLY ATTENDANCE TREND</Text>
          <View style={styles.barChart}>
            {BAR_DATA.map(({ week, pct }) => (
              <View key={week} style={styles.barCol}>
                <Text style={styles.barPctLbl}>{pct}%</Text>
                <View style={[styles.barFill, { height: Math.max(Math.round(pct * 0.6), 2), backgroundColor: barColor(pct) }]} />
                <Text style={styles.barDay}>{week}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Per unit breakdown */}
        <View style={styles.unitSection}>
          <Text style={styles.sectionLabel}>PER UNIT BREAKDOWN</Text>
          {UNITS.map(u => (
            <View key={u.code} style={styles.unitRow}>
              <View style={styles.unitInfo}>
                <Text style={styles.unitName}>{u.name}</Text>
                <Text style={styles.unitCode}>{u.code}</Text>
              </View>
              <View style={styles.barWrap}>
                <View style={styles.barBg}>
                  <View style={[styles.barFillH, { width: `${u.pct}%` as any, backgroundColor: u.color }]} />
                </View>
                <Text style={[styles.barPct, { color: u.color }]}>{u.pct}%</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Export */}
        <View style={styles.exportRow}>
          <TouchableOpacity style={styles.expBtn} onPress={() => Share.share({ title: 'AttendU Report', message: 'Attendance report - Semester 1 2025/2026' })} accessibilityRole="button">
            <Text style={styles.expBtnText}>Export PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.expBtn} accessibilityRole="button">
            <Text style={styles.expBtnText}>Export CSV</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  topbar: { backgroundColor: SURFACE, borderBottomWidth: 1, borderBottomColor: BORDER, padding: 22, paddingTop: 52 },
  title: { fontSize: 26, fontWeight: '600', color: TEXT, marginBottom: 2 },
  sub: { fontSize: 13, color: MUTED },

  tabsScroll: { backgroundColor: SURFACE, borderBottomWidth: 1, borderBottomColor: BORDER },
  tabsContent: { paddingHorizontal: 22, paddingVertical: 14, gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE },
  tabActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  tabText: { fontSize: 12, fontWeight: '500', color: MUTED },
  tabTextActive: { color: '#fff' },

  ringWrap: { alignItems: 'center', paddingVertical: 24, position: 'relative' },
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  ringPct: { fontSize: 32, fontWeight: '600', color: TEXT },
  ringLbl: { fontSize: 12, color: MUTED },

  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 18, gap: 10, marginBottom: 8 },
  repCard: { width: '47%', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 16, padding: 16 },
  repCardLabel: { fontSize: 10, color: MUTED, letterSpacing: 1, marginBottom: 8 },
  repCardVal: { fontSize: 30, fontWeight: '700', lineHeight: 32, marginBottom: 4 },
  repCardSub: { fontSize: 11, color: MUTED },

  trendSection: { paddingHorizontal: 22, paddingBottom: 16 },
  trendLabel: { fontSize: 10, letterSpacing: 2, color: MUTED, marginBottom: 14 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4 },
  barDay: { fontSize: 9, color: MUTED2, letterSpacing: 0.3 },
  barPctLbl: { fontSize: 9, color: MUTED },

  unitSection: { paddingHorizontal: 22, paddingBottom: 8 },
  sectionLabel: { fontSize: 10, letterSpacing: 2, color: MUTED, marginBottom: 12 },
  unitRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 10, padding: 14, marginBottom: 8, gap: 14 },
  unitInfo: { flex: 1 },
  unitName: { fontSize: 14, fontWeight: '500', color: TEXT },
  unitCode: { fontSize: 12, color: MUTED, marginTop: 1 },
  barWrap: { width: 80 },
  barBg: { height: 4, backgroundColor: SURFACE2, borderRadius: 2, overflow: 'hidden' },
  barFillH: { height: '100%', borderRadius: 2 },
  barPct: { fontSize: 12, marginTop: 4, textAlign: 'right' },

  exportRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 22, paddingBottom: 16 },
  expBtn: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE, alignItems: 'center' },
  expBtnText: { fontSize: 12, fontWeight: '500', color: TEXT },
})
