import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar,
  TextInput, Modal, Switch,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Svg, { Polyline, Path, Circle } from 'react-native-svg'

// Design tokens — same as student side
const BG = '#F5F2ED'
const SURFACE = '#FFFFFF'
const SURFACE2 = '#F0EDE8'
const SURFACE3 = '#E8E4DE'
const BORDER = 'rgba(0,0,0,0.08)'
const BORDER2 = 'rgba(0,0,0,0.13)'
const TEXT = '#1A1714'
const MUTED = '#7A7268'
const MUTED2 = '#B0A99F'
const ACCENT = '#1A3A5C'
const DANGER = '#8B1A1A'
const GREEN = '#1A6641'
const WARNING = '#7A4A00'

const GREEN_BG = '#E8F5EE'
const RED_BG = '#F5E8E8'
const AMBER_BG = '#FDF3E0'

type Status = 'P' | 'A' | 'L' | null

interface Student {
  id: string
  name: string
  init: string
  bg: string
  fg: string
  gps: boolean
  status: Status
  note: string
}

const INITIAL_STUDENTS: Student[] = [
  { id: 'STU/2022/0101', name: 'Aisha Okonkwo',  init: 'AO', bg: GREEN_BG,  fg: GREEN,   gps: true,  status: null, note: '' },
  { id: 'STU/2022/0103', name: 'Felix Nguyen',   init: 'FN', bg: AMBER_BG,  fg: WARNING, gps: true,  status: null, note: '' },
  { id: 'STU/2022/0109', name: 'Ben Hartwell',   init: 'BH', bg: '#E8EFF6', fg: ACCENT,  gps: true,  status: null, note: '' },
  { id: 'STU/2022/0112', name: 'Carmen Reyes',   init: 'CR', bg: '#F5E8EE', fg: '#6A1A3A', gps: false, status: null, note: '' },
  { id: 'STU/2022/0118', name: 'David Kim',      init: 'DK', bg: '#EEF0F5', fg: '#2A3A5C', gps: true,  status: null, note: '' },
  { id: 'STU/2022/0122', name: 'Elif Sahin',     init: 'ES', bg: AMBER_BG,  fg: WARNING, gps: true,  status: null, note: '' },
  { id: 'STU/2022/0131', name: 'Grace Liu',      init: 'GL', bg: GREEN_BG,  fg: GREEN,   gps: true,  status: null, note: '' },
  { id: 'STU/2022/0139', name: 'Hassan Ali',     init: 'HA', bg: '#E8EFF6', fg: ACCENT,  gps: false, status: null, note: '' },
  { id: 'STU/2022/0145', name: 'Irina Petrov',   init: 'IP', bg: RED_BG,    fg: DANGER,  gps: true,  status: null, note: '' },
  { id: 'STU/2022/0152', name: 'Jake Morrison',  init: 'JM', bg: AMBER_BG,  fg: WARNING, gps: true,  status: null, note: '' },
  { id: 'STU/2022/0160', name: 'Keiko Tanaka',   init: 'KT', bg: '#F5E8EE', fg: '#6A1A3A', gps: true, status: null, note: '' },
  { id: 'STU/2022/0167', name: 'Luca Ferrari',   init: 'LF', bg: GREEN_BG,  fg: GREEN,   gps: false, status: null, note: '' },
]

function BackIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="15 18 9 12 15 6" />
    </Svg>
  )
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()

  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'P' | 'A' | 'L'>('all')
  const [geoLock, setGeoLock] = useState(true)
  const [noteModal, setNoteModal] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [toast, setToast] = useState('')

  function setStatus(idx: number, val: Status) {
    setStudents(prev => prev.map((s, i) => i === idx ? { ...s, status: s.status === val ? null : val } : s))
  }

  function markAll(val: Status) {
    setStudents(prev => prev.map(s => ({ ...s, status: val })))
  }

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const present = students.filter(s => s.status === 'P').length
  const absent  = students.filter(s => s.status === 'A').length
  const late    = students.filter(s => s.status === 'L').length

  const filtered = students.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.id.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || s.status === filter
    return matchSearch && matchFilter
  })

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Toast */}
      {!!toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[1, 2, 3]} contentContainerStyle={{ paddingBottom: 120 }}>

        {/* Session header — same BG, no colored bar */}
        <View style={styles.sessionHeader}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button">
            <BackIcon />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.sessionMeta}>
            <Text style={styles.unitCode}>{id}  Year 2</Text>
            <Text style={styles.unitName}>Database Systems</Text>
            <Text style={styles.unitTime}>09:00 - 11:00  Block B, Rm 204</Text>
          </View>

          <View style={styles.badgeRow}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>Live</Text>
            </View>
            <View style={styles.gpsBadge}>
              <Text style={styles.gpsBadgeText}>GPS Active  50m</Text>
            </View>
          </View>
        </View>

        {/* Stats row — same todayCard style */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: GREEN }]}>{present}</Text>
            <Text style={styles.statLbl}>PRESENT</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: DANGER }]}>{absent}</Text>
            <Text style={styles.statLbl}>ABSENT</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statVal, { color: WARNING }]}>{late}</Text>
            <Text style={styles.statLbl}>LATE</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{students.length}</Text>
            <Text style={styles.statLbl}>TOTAL</Text>
          </View>
        </View>

        {/* Geo toggle */}
        <View style={styles.geoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.geoLabel}>GPS Geofence Lock</Text>
            <Text style={styles.geoSub}>Only allow sign-in within 50m of room</Text>
          </View>
          <Switch
            value={geoLock}
            onValueChange={v => { setGeoLock(v); showToast(v ? 'Geofence lock enabled' : 'Geofence lock disabled') }}
            trackColor={{ false: SURFACE3, true: GREEN }}
            thumbColor="#fff"
          />
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search students..."
            placeholderTextColor={MUTED2}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chipsContent}>
          {(['all', 'P', 'A', 'L'] as const).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, filter === f && styles.chipActive]}
              onPress={() => setFilter(f)}
              accessibilityRole="button"
            >
              <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
                {f === 'all' ? 'All' : f === 'P' ? 'Present' : f === 'A' ? 'Absent' : 'Late'}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.chip} onPress={() => markAll('P')} accessibilityRole="button">
            <Text style={styles.chipText}>Mark All Present</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Student list — same unitCard style */}
        <View style={styles.studentList}>
          {filtered.map((s) => {
            const realIdx = students.indexOf(s)
            const borderColor = s.status === 'P' ? GREEN : s.status === 'A' ? DANGER : s.status === 'L' ? WARNING : 'transparent'
            return (
              <View
                key={s.id}
                style={[
                  styles.studentCard,
                  { borderLeftWidth: s.status ? 3 : 1, borderLeftColor: s.status ? borderColor : BORDER },
                ]}
              >
                <View style={[styles.studentAvatar, { backgroundColor: s.bg }]}>
                  <Text style={[styles.studentAvatarText, { color: s.fg }]}>{s.init}</Text>
                </View>
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{s.name}</Text>
                  <Text style={styles.studentId}>{s.id}</Text>
                  <Text style={[styles.gpsStatus, s.gps ? styles.gpsOk : styles.gpsNo]}>
                    {s.gps ? 'GPS verified' : 'Outside geofence'}
                  </Text>
                  {!!s.note && <Text style={styles.noteTag}>Note attached</Text>}
                </View>
                <View style={styles.statusBtns}>
                  {(['P', 'L', 'A'] as const).map(v => (
                    <TouchableOpacity
                      key={v}
                      style={[
                        styles.sbtn,
                        s.status === v && v === 'P' && styles.sbtnP,
                        s.status === v && v === 'A' && styles.sbtnA,
                        s.status === v && v === 'L' && styles.sbtnL,
                      ]}
                      onPress={() => setStatus(realIdx, v)}
                      accessibilityRole="button"
                    >
                      <Text style={[
                        styles.sbtnText,
                        s.status === v && v === 'P' && { color: GREEN },
                        s.status === v && v === 'A' && { color: DANGER },
                        s.status === v && v === 'L' && { color: WARNING },
                      ]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )
          })}
        </View>
      </ScrollView>

      {/* Bottom actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.btnOutline} onPress={() => setNoteModal(true)} accessibilityRole="button">
          <Text style={styles.btnOutlineText}>+ Note</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.btnSolid}
          onPress={() => { showToast('Session saved successfully'); setTimeout(() => router.back(), 1200) }}
          accessibilityRole="button"
        >
          <Text style={styles.btnSolidText}>Close & Save Session</Text>
        </TouchableOpacity>
      </View>

      {/* Note modal — same sheet style as student GPS modal */}
      <Modal visible={noteModal} transparent animationType="slide" onRequestClose={() => setNoteModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Add Note</Text>
            <TextInput
              style={styles.sheetTextarea}
              placeholder="E.g. Student requested excuse, came late due to lab..."
              placeholderTextColor={MUTED2}
              value={noteText}
              onChangeText={setNoteText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <View style={styles.sheetBtns}>
              <TouchableOpacity style={styles.sheetCancel} onPress={() => setNoteModal(false)} accessibilityRole="button">
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetSave} onPress={() => { setNoteModal(false); showToast('Note saved') }} accessibilityRole="button">
                <Text style={styles.sheetSaveText}>Save Note</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  toast: { position: 'absolute', top: 24, alignSelf: 'center', backgroundColor: ACCENT, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 100, zIndex: 999 },
  toastText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  // Session header — plain BG, same as student header
  sessionHeader: { paddingHorizontal: 24, paddingTop: 52, paddingBottom: 20 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
  backText: { fontSize: 13, color: MUTED },
  sessionMeta: { marginBottom: 14 },
  unitCode: { fontSize: 11, letterSpacing: 1.5, color: MUTED, marginBottom: 4 },
  unitName: { fontSize: 24, fontWeight: '600', color: TEXT, marginBottom: 4 },
  unitTime: { fontSize: 13, color: MUTED },
  badgeRow: { flexDirection: 'row', gap: 8 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: GREEN_BG, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GREEN },
  liveBadgeText: { fontSize: 12, color: GREEN, fontWeight: '600' },
  gpsBadge: { backgroundColor: '#E8EFF6', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  gpsBadgeText: { fontSize: 12, color: ACCENT, fontWeight: '500' },

  // Stats card — todayCard style
  statsCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 16, marginHorizontal: 24, marginBottom: 16 },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 32, backgroundColor: BORDER },
  statVal: { fontSize: 20, fontWeight: '600', color: TEXT, lineHeight: 22 },
  statLbl: { fontSize: 9, color: MUTED, letterSpacing: 0.5, marginTop: 3 },

  // Geo toggle
  geoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, padding: 16, paddingHorizontal: 18, marginHorizontal: 24, marginBottom: 16 },
  geoLabel: { fontSize: 14, fontWeight: '500', color: TEXT, marginBottom: 2 },
  geoSub: { fontSize: 12, color: MUTED },

  // Search
  searchWrap: { backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER2, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, marginHorizontal: 24, marginBottom: 12 },
  searchInput: { fontSize: 14, color: TEXT },

  // Filter chips
  chipsScroll: { marginHorizontal: 24, marginBottom: 16 },
  chipsContent: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE },
  chipActive: { backgroundColor: ACCENT, borderColor: ACCENT },
  chipText: { fontSize: 12, color: MUTED, fontWeight: '500' },
  chipTextActive: { color: '#fff' },

  // Student cards — unitCard style
  studentList: { paddingHorizontal: 24, gap: 10 },
  studentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 14, gap: 12 },
  studentAvatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  studentAvatarText: { fontSize: 13, fontWeight: '600' },
  studentInfo: { flex: 1, minWidth: 0 },
  studentName: { fontSize: 14, fontWeight: '500', color: TEXT },
  studentId: { fontSize: 11, color: MUTED, marginTop: 1 },
  gpsStatus: { fontSize: 11, marginTop: 2 },
  gpsOk: { color: GREEN },
  gpsNo: { color: DANGER },
  noteTag: { fontSize: 10, color: WARNING, marginTop: 2 },
  statusBtns: { flexDirection: 'row', gap: 4, flexShrink: 0 },
  sbtn: { width: 32, height: 28, borderRadius: 8, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE2, alignItems: 'center', justifyContent: 'center' },
  sbtnP: { backgroundColor: GREEN_BG, borderColor: 'rgba(26,102,65,0.25)' },
  sbtnA: { backgroundColor: RED_BG,   borderColor: 'rgba(139,26,26,0.25)' },
  sbtnL: { backgroundColor: AMBER_BG, borderColor: 'rgba(122,74,0,0.25)' },
  sbtnText: { fontSize: 11, fontWeight: '600', color: MUTED },

  // Bottom actions
  actions: { position: 'absolute', bottom: 68, left: 0, right: 0, flexDirection: 'row', gap: 10, padding: 14, paddingHorizontal: 24, backgroundColor: BG, borderTopWidth: 1, borderTopColor: BORDER },
  btnOutline: { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE, alignItems: 'center' },
  btnOutlineText: { fontSize: 13, fontWeight: '500', color: TEXT },
  btnSolid: { flex: 2, padding: 14, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center' },
  btnSolidText: { fontSize: 13, fontWeight: '600', color: '#fff' },

  // Note modal — same as student GPS modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: SURFACE, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 48 },
  sheetHandle: { width: 40, height: 4, backgroundColor: BORDER2, borderRadius: 2, alignSelf: 'center', marginBottom: 24 },
  sheetTitle: { fontSize: 22, fontWeight: '600', color: TEXT, marginBottom: 16 },
  sheetTextarea: { backgroundColor: SURFACE2, borderWidth: 1, borderColor: BORDER2, borderRadius: 14, fontSize: 14, color: TEXT, padding: 14, height: 110, marginBottom: 16 },
  sheetBtns: { flexDirection: 'row', gap: 10 },
  sheetCancel: { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: BORDER2, backgroundColor: SURFACE, alignItems: 'center' },
  sheetCancelText: { fontSize: 14, color: MUTED },
  sheetSave: { flex: 2, padding: 14, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center' },
  sheetSaveText: { fontSize: 14, fontWeight: '600', color: '#fff' },
})
