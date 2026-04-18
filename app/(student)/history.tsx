import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ListRenderItemInfo,
} from 'react-native'
import { supabase } from '../../src/services/supabase'
import { useAuth } from '../../src/contexts/AuthContext'

const BRAND = '#0f3460'
const TEAL = '#0d9488'

interface HistoryRecord {
  id: string
  sessionId: string
  markedAt: string
  courseCode: string
  verificationMethod: string
}

export default function AttendanceHistoryScreen() {
  const { user } = useAuth()
  const [records, setRecords] = useState<HistoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHistory = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)

    try {
      // Step 1: fetch attendance logs for this student only
      const { data: logs, error: logsError } = await supabase
        .from('attendance_logs')
        .select('id, session_id, marked_at, verification_method')
        .eq('student_id', user.id)
        .eq('server_verified', true)
        .order('marked_at', { ascending: false })

      if (logsError) throw logsError
      if (!logs || logs.length === 0) { setRecords([]); return }

      // Step 2: fetch session course codes separately to avoid RLS join issues
      const sessionIds = [...new Set(logs.map((l: Record<string, unknown>) => l.session_id as string))]
      const { data: sessions } = await supabase
        .from('class_sessions')
        .select('id, course_code')
        .in('id', sessionIds)

      const sessionMap: Record<string, string> = {}
      ;(sessions ?? []).forEach((s: Record<string, unknown>) => {
        sessionMap[s.id as string] = s.course_code as string
      })

      const mapped: HistoryRecord[] = logs.map((row: Record<string, unknown>) => ({
        id: row.id as string,
        sessionId: row.session_id as string,
        markedAt: row.marked_at as string,
        courseCode: sessionMap[row.session_id as string] ?? 'Unknown Unit',
        verificationMethod: row.verification_method as string,
      }))

      setRecords(mapped)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
      year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  }

  function getVerificationIcon(method: string) {
    if (method === 'biometric') return 'Biometric'
    if (method === 'pin') return 'PIN'
    return 'Password'
  }

  function renderItem({ item, index }: ListRenderItemInfo<HistoryRecord>) {
    return (
      <View style={styles.card}>
        <View style={styles.cardLeft}>
          <View style={styles.indexBadge}>
            <Text style={styles.indexText}>{index + 1}</Text>
          </View>
        </View>
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.courseCode}>{item.courseCode}</Text>
            <View style={styles.presentBadge}>
              <Text style={styles.presentText}>" PRESENT</Text>
            </View>
          </View>
          <Text style={styles.date}> {formatDate(item.markedAt)}</Text>
          <Text style={styles.method}>
            {getVerificationIcon(item.verificationMethod)} Verified via {item.verificationMethod}
          </Text>
        </View>
      </View>
    )
  }

  // "" Loading """"""""""""""""""""""""""""""""""""""""""""""""""""""""""""""
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={BRAND} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Attendance History</Text>
          <Text style={styles.headerSub}>AttendU  {user?.studentId ?? ''}</Text>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={BRAND} />
          <Text style={styles.loadingText}>Loading your records</Text>
        </View>
      </View>
    )
  }

  // "" Error """"""""""""""""""""""""""""""""""""""""""""""""""""""""""""""""
  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor={BRAND} />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Attendance History</Text>
          <Text style={styles.headerSub}>AttendU  {user?.studentId ?? ''}</Text>
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorEmoji}></Text>
          <Text style={styles.errorTitle}>Could not load records</Text>
          <Text style={styles.errorMsg}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchHistory}>
            <Text style={styles.retryText}> Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  // "" Content """"""""""""""""""""""""""""""""""""""""""""""""""""""""""""""
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND} />

      <FlatList
        data={records}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={records.length === 0 ? styles.emptyContainer : styles.listContainer}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Attendance History</Text>
            <Text style={styles.headerSub}>AttendU  {user?.studentId ?? ''}</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNum}>{records.length}</Text>
                <Text style={styles.summaryLbl}>Total Present</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNum}>
                  {new Set(records.map(r => r.courseCode)).size}
                </Text>
                <Text style={styles.summaryLbl}>Units</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNum}>
                  {records.length > 0
                    ? new Date(records[records.length - 1].markedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : '--'}
                </Text>
                <Text style={styles.summaryLbl}>First Record</Text>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyEmoji}>"</Text>
            <Text style={styles.emptyTitle}>No records yet</Text>
            <Text style={styles.emptyText}>
              Your attendance records will appear here once you check in to a class.
            </Text>
          </View>
        }
        accessibilityLabel="Attendance history list"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  loadingContainer: { flex: 1, backgroundColor: '#f0f4ff' },

  header: {
    backgroundColor: BRAND,
    paddingTop: 52,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 20 },

  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryNum: { fontSize: 22, fontWeight: '900', color: '#fff' },
  summaryLbl: { fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  summaryDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },

  listContainer: { padding: 16 },
  emptyContainer: { flex: 1, padding: 16 },

  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardLeft: {
    width: 48,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: BRAND, alignItems: 'center', justifyContent: 'center',
  },
  indexText: { fontSize: 12, fontWeight: '800', color: '#fff' },
  cardBody: { flex: 1, padding: 14 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  courseCode: { fontSize: 16, fontWeight: '800', color: '#0a0a0a' },
  presentBadge: { backgroundColor: '#d1fae5', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  presentText: { fontSize: 10, fontWeight: '800', color: '#065f46', letterSpacing: 0.5 },
  date: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  method: { fontSize: 12, color: '#9ca3af', textTransform: 'capitalize' },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  loadingText: { color: '#6b7280', marginTop: 12, fontSize: 14 },
  errorEmoji: { fontSize: 48, marginBottom: 16 },
  errorTitle: { fontSize: 18, fontWeight: '700', color: '#0a0a0a', marginBottom: 8 },
  errorMsg: { fontSize: 13, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  retryBtn: { backgroundColor: BRAND, borderRadius: 50, paddingVertical: 12, paddingHorizontal: 28 },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  emptyWrap: { alignItems: 'center', paddingVertical: 48 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0a0a0a', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 22 },
})

