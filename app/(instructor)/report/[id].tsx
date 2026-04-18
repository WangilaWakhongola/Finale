import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Share,
  StatusBar,
  ListRenderItemInfo,
  ScrollView,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { AttendanceService } from '../../../src/services/attendance.service'
import { AttendanceReport, AttendanceRecord } from '../../../src/types'

const BRAND = '#0f3460'
const TEAL = '#0d9488'

function generateCSV(report: AttendanceReport): string {
  const header = 'Student ID,Marked At,Verification Method,Server Verified'
  const rows = report.records.map(r =>
    [r.studentId, r.markedAt, r.verificationMethod, r.serverVerified ? 'Yes' : 'No'].join(',')
  )
  return [header, ...rows].join('\n')
}

export default function AttendanceReportScreen() {
  const { id: sessionId } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()

  const [report, setReport] = useState<AttendanceReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    async function fetchReport() {
      setLoading(true)
      setError(null)
      try {
        const data = await AttendanceService.getReport(sessionId as string)
        setReport(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load report')
      } finally {
        setLoading(false)
      }
    }
    fetchReport()
  }, [sessionId])

  async function handleExport() {
    if (!report) return
    setExporting(true)
    try {
      await Share.share({
        title: `Attendance Report - ${report.courseCode}`,
        message: generateCSV(report),
      })
    } catch { /* cancelled */ } finally {
      setExporting(false)
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  function getVerificationIcon(method: string) {
    if (method === 'biometric') return ''
    if (method === 'pin') return ''
    return ''
  }

  function renderRecord({ item, index }: ListRenderItemInfo<AttendanceRecord>) {
    return (
      <View style={styles.recordRow}>
        <View style={styles.recordRank}>
          <Text style={styles.rankNum}>{index + 1}</Text>
        </View>
        <View style={styles.recordAvatar}>
          <Text style={styles.avatarText}>
            {String(index + 1).padStart(2, '0')}
          </Text>
        </View>
        <View style={styles.recordInfo}>
          <Text style={styles.recordId} numberOfLines={1}>{item.studentId}</Text>
          <Text style={styles.recordMeta}>
            {getVerificationIcon(item.verificationMethod)} {item.verificationMethod}  {formatTime(item.markedAt)}
          </Text>
        </View>
        <View style={styles.verifiedBadge}>
          <Text style={styles.verifiedText}>{item.serverVerified ? '' : '?'}</Text>
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={BRAND} />
        <Text style={styles.loadingText}>Generating report...</Text>
      </View>
    )
  }

  if (error || !report) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorEmoji}></Text>
        <Text style={styles.errorTitle}>Report Unavailable</Text>
        <Text style={styles.errorText}>{error ?? 'Could not load the report.'}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const rate = Math.round(report.attendanceRate * 100)
  const rateColor = rate >= 80 ? TEAL : rate >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}></Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerLabel}>ATTENDANCE REPORT</Text>
          <Text style={styles.headerCourse}>{report.courseCode}</Text>
        </View>
        <TouchableOpacity
          style={[styles.exportBtn, exporting && styles.btnDisabled]}
          onPress={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.exportBtnText}> CSV</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>

        {/*  Rate Hero  */}
        <View style={styles.rateHero}>
          <View style={[styles.rateCircle, { borderColor: rateColor }]}>
            <Text style={[styles.rateNum, { color: rateColor }]}>{rate}%</Text>
            <Text style={styles.rateLabel}>Attendance</Text>
          </View>
          <View style={styles.rateMeta}>
            <Text style={styles.rateDate}>{formatDate(report.startedAt)}</Text>
            {report.endedAt && (
              <Text style={styles.rateDate}>Ended {formatDate(report.endedAt)}</Text>
            )}
          </View>
        </View>

        {/*  Stats cards  */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderTopColor: TEAL }]}>
            <Text style={styles.statEmoji}></Text>
            <Text style={[styles.statNum, { color: TEAL }]}>{report.presentCount}</Text>
            <Text style={styles.statLbl}>Present</Text>
          </View>
          <View style={[styles.statCard, { borderTopColor: '#ef4444' }]}>
            <Text style={styles.statEmoji}></Text>
            <Text style={[styles.statNum, { color: '#ef4444' }]}>{report.absentCount}</Text>
            <Text style={styles.statLbl}>Absent</Text>
          </View>
          <View style={[styles.statCard, { borderTopColor: BRAND }]}>
            <Text style={styles.statEmoji}></Text>
            <Text style={[styles.statNum, { color: BRAND }]}>{report.totalEnrolled}</Text>
            <Text style={styles.statLbl}>Enrolled</Text>
          </View>
        </View>

        {/*  Progress bar  */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Attendance Rate</Text>
            <Text style={[styles.progressValue, { color: rateColor }]}>{rate}%</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${rate}%` as any, backgroundColor: rateColor }]} />
          </View>
          <View style={styles.progressFooter}>
            <Text style={styles.progressFooterText}>0%</Text>
            <Text style={styles.progressFooterText}>50%</Text>
            <Text style={styles.progressFooterText}>100%</Text>
          </View>
        </View>

        {/*  Present students  */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Present Students ({report.presentCount})</Text>
          {report.records.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}></Text>
              <Text style={styles.emptyText}>No attendance records for this session.</Text>
            </View>
          ) : (
            report.records.map((item, index) => (
              <View key={item.id} style={styles.recordRow}>
                <View style={styles.recordRank}>
                  <Text style={styles.rankNum}>{index + 1}</Text>
                </View>
                <View style={styles.recordAvatar}>
                  <Text style={styles.avatarText}>{String(index + 1).padStart(2, '0')}</Text>
                </View>
                <View style={styles.recordInfo}>
                  <Text style={styles.recordId} numberOfLines={1}>{item.studentId}</Text>
                  <Text style={styles.recordMeta}>
                    {getVerificationIcon(item.verificationMethod)} {item.verificationMethod}  {formatTime(item.markedAt)}
                  </Text>
                </View>
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>{item.serverVerified ? '' : '?'}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/*  Absent note  */}
        {report.absentCount > 0 && (
          <View style={styles.absentCard}>
            <Text style={styles.absentEmoji}></Text>
            <View>
              <Text style={styles.absentTitle}>
                {report.absentCount} student{report.absentCount !== 1 ? 's' : ''} absent
              </Text>
              <Text style={styles.absentText}>
                These students did not mark attendance for this session.
              </Text>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  loadingContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f0f4ff', padding: 32,
  },
  loadingText: { color: '#6b7280', marginTop: 12, fontSize: 14 },
  errorEmoji: { fontSize: 48, marginBottom: 16 },
  errorTitle: { fontSize: 20, fontWeight: '700', color: '#0a0a0a', marginBottom: 8 },
  errorText: { color: '#6b7280', fontSize: 14, textAlign: 'center', marginBottom: 24 },
  backButton: {
    backgroundColor: BRAND, borderRadius: 50,
    paddingVertical: 12, paddingHorizontal: 24,
  },
  backButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  header: {
    backgroundColor: BRAND, paddingTop: 52, paddingBottom: 20,
    paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center',
  },
  backBtn: { padding: 4, marginRight: 12 },
  backIcon: { fontSize: 22, color: '#fff', fontWeight: '700' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.6)', letterSpacing: 2 },
  headerCourse: { fontSize: 20, fontWeight: '800', color: '#fff', marginTop: 2 },
  exportBtn: {
    backgroundColor: TEAL, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  exportBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  btnDisabled: { opacity: 0.6 },

  rateHero: {
    backgroundColor: '#fff', margin: 20, borderRadius: 20, padding: 24,
    alignItems: 'center', flexDirection: 'row', gap: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
  },
  rateCircle: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 6, alignItems: 'center', justifyContent: 'center',
  },
  rateNum: { fontSize: 26, fontWeight: '900' },
  rateLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  rateMeta: { flex: 1 },
  rateDate: { fontSize: 13, color: '#6b7280', marginBottom: 4 },

  statsRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20,
  },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16,
    alignItems: 'center', borderTopWidth: 3,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  statEmoji: { fontSize: 20, marginBottom: 6 },
  statNum: { fontSize: 24, fontWeight: '900', marginBottom: 2 },
  statLbl: { fontSize: 11, color: '#6b7280', fontWeight: '600' },

  progressSection: {
    backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 16,
    padding: 20, marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressLabel: { fontSize: 14, fontWeight: '700', color: '#374151' },
  progressValue: { fontSize: 14, fontWeight: '800' },
  progressBg: { height: 10, backgroundColor: '#f3f4f6', borderRadius: 5, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: '100%', borderRadius: 5 },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  progressFooterText: { fontSize: 11, color: '#9ca3af' },

  section: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0a0a0a', marginBottom: 14 },

  recordRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 14, padding: 12,
    marginBottom: 8, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04,
    shadowRadius: 6, elevation: 1,
  },
  recordRank: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', marginRight: 8,
  },
  rankNum: { fontSize: 11, fontWeight: '700', color: '#6b7280' },
  recordAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: BRAND, alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  avatarText: { fontSize: 12, fontWeight: '800', color: '#fff' },
  recordInfo: { flex: 1 },
  recordId: { fontSize: 13, fontWeight: '700', color: '#0a0a0a' },
  recordMeta: { fontSize: 11, color: '#6b7280', marginTop: 2, textTransform: 'capitalize' },
  verifiedBadge: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center',
  },
  verifiedText: { fontSize: 13, color: '#065f46', fontWeight: '800' },

  absentCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: '#fef2f2', marginHorizontal: 20, marginTop: 8,
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#fecaca',
  },
  absentEmoji: { fontSize: 24 },
  absentTitle: { fontSize: 14, fontWeight: '700', color: '#991b1b', marginBottom: 4 },
  absentText: { fontSize: 13, color: '#b91c1c', lineHeight: 18 },

  emptyWrap: { alignItems: 'center', paddingVertical: 32 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
})
