# System Events Reference

This document describes every event, state transition, and Realtime channel payload in the GPS-Based Student Attendance App.

---

## 1. System Events Table

| Event Name | Trigger | Payload | Consumers |
|---|---|---|---|
| `SESSION_OPENED` | Instructor calls `create-session` Edge Function | `{ sessionId, classroomId, courseCode, startedAt, status: 'open' }` | `AttendanceContext` (Realtime INSERT), student attendance screen |
| `SESSION_CLOSED` | Instructor calls `close-session` Edge Function | `{ sessionId, classroomId, status: 'closed', endedAt }` | `AttendanceContext` (Realtime UPDATE), student attendance screen (disables button) |
| `ATTENDANCE_MARKED` | `mark-attendance` Edge Function inserts a row | `{ attendanceLogId, sessionId, studentId, markedAt, serverVerified: true }` | Instructor live session view |
| `BIOMETRIC_TRIGGERED` | Student taps "Mark Attendance" | `{ reason: string }` | `BiometricService.authenticate()` |
| `BIOMETRIC_SUCCESS` | OS biometric/PIN returns `success: true` | `{ success: true }` | `AttendanceService` — proceeds to GPS check |
| `BIOMETRIC_FAILURE` | OS prompt returns `success: false` | `{ success: false }` | `AttendanceService` — returns `BIOMETRIC_REQUIRED` |
| `BIOMETRIC_CANCELLED` | User dismisses OS prompt | `{ success: false }` | `AttendanceService` — returns `BIOMETRIC_REQUIRED` |
| `GPS_FIX_ACQUIRED` | `expo-location` returns a position | `{ latitude, longitude, accuracy, timestamp }` | `GeofenceService`, `LocationContext` |
| `GPS_FIX_REJECTED_LOW_ACCURACY` | `accuracy > 50 m` | `{ accuracy, threshold: 50 }` | `validateGPSFix()` — returns `LOW_ACCURACY` |
| `GPS_FIX_REJECTED_STALE` | Fix timestamp older than 30 s | `{ age_ms, threshold_ms: 30000 }` | `validateGPSFix()` — returns `STALE_FIX` |
| `CLIENT_GEOFENCE_PASS` | `isInsideGeofence()` returns `true` | `{ distance_m, accuracy_m, radius_m }` | `AttendanceService` — proceeds to server |
| `CLIENT_GEOFENCE_FAIL` | `isInsideGeofence()` returns `false` | `{ distance_m, accuracy_m, radius_m }` | `AttendanceService` — returns `OUTSIDE_GEOFENCE` |
| `SERVER_GEOFENCE_FAIL` | Edge Function geofence check fails | `{ distance_m, accuracy_m, radius_m }` | `mark-attendance` — returns HTTP 403 |
| `ATTENDANCE_DUPLICATE` | DB UNIQUE constraint violation `23505` | `{ sessionId, studentId }` | `mark-attendance` — returns HTTP 409 `ALREADY_MARKED` |
| `AUTH_SIGN_IN` | User submits valid credentials | `{ userId, email, role }` | `AuthContext` — sets session, routes to dashboard |
| `AUTH_SIGN_OUT` | User taps sign out | `{}` | `AuthContext` — clears session, routes to login |
| `AUTH_SESSION_EXPIRED` | `onAuthStateChange` fires with `null` | `{}` | `AuthContext` — clears user, redirects to login |
| `REPORT_REQUESTED` | Instructor opens report screen | `{ sessionId }` | `attendance-report` Edge Function |
| `REPORT_GENERATED` | Edge Function returns computed stats | `{ presentCount, absentCount, attendanceRate, records[] }` | Instructor report screen |

---

## 2. Realtime Channel Payloads

The app subscribes to Supabase Realtime `postgres_changes` events filtered per classroom:

```
channel: class_sessions:classroom_id=eq.<classroomId>
```

### 2.1 `class_sessions` INSERT — Session Opened

```json
{
  "schema": "public",
  "table": "class_sessions",
  "eventType": "INSERT",
  "new": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "classroom_id": "f0e1d2c3-b4a5-6789-0123-456789abcdef",
    "instructor_id": "11223344-5566-7788-99aa-bbccddeeff00",
    "course_code": "CS101",
    "started_at": "2026-04-17T09:00:00.000Z",
    "ended_at": null,
    "status": "open"
  },
  "old": {}
}
```

**Consumer action**: `AttendanceContext` calls `setActiveSession(rowToSession(payload.new))` — attendance button becomes enabled.

---

### 2.2 `class_sessions` UPDATE — Session Closed

```json
{
  "schema": "public",
  "table": "class_sessions",
  "eventType": "UPDATE",
  "new": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "closed",
    "ended_at": "2026-04-17T10:00:00.000Z"
  },
  "old": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "open",
    "ended_at": null
  }
}
```

**Consumer action**: `AttendanceContext` detects `status === 'closed'` and calls `setActiveSession(null)` — attendance button disabled immediately for all students.

---

### 2.3 `attendance_logs` INSERT — Attendance Marked

Channel: `attendance_logs:session_id=eq.<sessionId>`

```json
{
  "schema": "public",
  "table": "attendance_logs",
  "eventType": "INSERT",
  "new": {
    "id": "deadbeef-0000-1111-2222-333344445555",
    "session_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "student_id": "aabbccdd-eeff-0011-2233-445566778899",
    "marked_at": "2026-04-17T09:15:32.000Z",
    "latitude": 3.1390,
    "longitude": 101.6869,
    "accuracy": 12.5,
    "device_id": "sha256:a3f8c2...",
    "verification_method": "biometric",
    "server_verified": true
  },
  "old": {}
}
```

**Consumer action**: Instructor live session view increments attendance count and appends student to present list.

---

## 3. Attendance Submission State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle : App loaded

    Idle --> BiometricPrompt : Student taps "Mark Attendance"

    BiometricPrompt --> GPSCheck : BIOMETRIC_SUCCESS
    BiometricPrompt --> Error_BiometricRequired : BIOMETRIC_FAILURE or BIOMETRIC_CANCELLED

    GPSCheck --> ClientGeofenceCheck : GPS_FIX_ACQUIRED (accuracy ≤ 50m, age ≤ 30s)
    GPSCheck --> Error_LowGPSAccuracy : GPS_FIX_REJECTED_LOW_ACCURACY
    GPSCheck --> Error_StaleGPSFix : GPS_FIX_REJECTED_STALE

    ClientGeofenceCheck --> ServerSubmission : CLIENT_GEOFENCE_PASS
    ClientGeofenceCheck --> Error_OutsideGeofence : CLIENT_GEOFENCE_FAIL

    ServerSubmission --> Success : HTTP 200 (server_verified=true)
    ServerSubmission --> Error_SessionClosed : HTTP 409 SESSION_CLOSED
    ServerSubmission --> Error_OutsideGeofence : HTTP 403 OUTSIDE_GEOFENCE
    ServerSubmission --> Error_AlreadyMarked : HTTP 409 ALREADY_MARKED
    ServerSubmission --> Error_NotEnrolled : HTTP 403 NOT_ENROLLED
    ServerSubmission --> Error_NetworkError : Network timeout / HTTP 5xx

    Success --> Idle : User acknowledges
    Error_BiometricRequired --> Idle : User retries
    Error_LowGPSAccuracy --> Idle : User moves outdoors and retries
    Error_StaleGPSFix --> Idle : App refreshes GPS fix
    Error_OutsideGeofence --> Idle : User moves closer and retries
    Error_SessionClosed --> Idle : Instructor opens new session
    Error_AlreadyMarked --> Idle : No action needed (idempotent)
    Error_NotEnrolled --> Idle : Contact instructor
    Error_NetworkError --> Idle : Retry when connected
```

### State Descriptions

| State | Description |
|---|---|
| `Idle` | Default state. Button enabled (session open) or disabled (session closed). |
| `BiometricPrompt` | OS biometric/PIN dialog shown. No network calls made yet. |
| `GPSCheck` | Acquiring high-accuracy GPS fix. Accuracy and staleness validated. |
| `ClientGeofenceCheck` | Haversine distance computed client-side. Fast UX pre-check only. |
| `ServerSubmission` | HTTP POST to `mark-attendance`. Server independently re-validates all conditions. |
| `Success` | Record inserted with `server_verified = true`. Confirmation shown. |
| `Error_*` | Terminal error states. Each maps to a user-facing message and recovery path. |

---

## 4. Session Lifecycle Diagram

```mermaid
sequenceDiagram
    actor I as Instructor
    actor S as Students
    participant App as Mobile App
    participant EF as Edge Functions
    participant DB as PostgreSQL
    participant RT as Supabase Realtime

    Note over I,RT: Phase 1 — Open session
    I->>App: Tap "Open Session"
    App->>EF: POST /create-session {classroomId, courseCode}
    EF->>DB: INSERT class_sessions (status='open')
    DB-->>RT: Broadcast INSERT
    RT-->>App: payload.new (status='open')
    App-->>S: Attendance button ENABLED

    Note over I,RT: Phase 2 — Students mark attendance
    loop Each enrolled student
        S->>App: Tap "Mark Attendance"
        App->>App: Biometric → GPS → Client geofence
        App->>EF: POST /mark-attendance
        EF->>DB: Server geofence + enrollment check → INSERT
        DB-->>RT: Broadcast INSERT on attendance_logs
        RT-->>App: Live count updated
        App-->>S: "Attendance recorded ✓"
    end

    Note over I,RT: Phase 3 — Close session
    I->>App: Tap "Close Session"
    App->>EF: POST /close-session {sessionId}
    EF->>DB: UPDATE status='closed', ended_at=now()
    DB-->>RT: Broadcast UPDATE
    RT-->>App: payload.new (status='closed')
    App-->>S: Attendance button DISABLED

    Note over I,RT: Phase 4 — Report
    I->>App: Open report
    App->>EF: GET /attendance-report?sessionId=...
    EF->>DB: SELECT logs + COUNT enrollments
    EF-->>App: {presentCount, absentCount, attendanceRate, records[]}
    App-->>I: Report + CSV export
```

---

## 5. Auth State Transitions

```mermaid
stateDiagram-v2
    [*] --> CheckingSession : App starts

    CheckingSession --> Unauthenticated : No persisted session
    CheckingSession --> Authenticated_Student : Valid session + role='student'
    CheckingSession --> Authenticated_Instructor : Valid session + role='instructor'

    Unauthenticated --> Authenticated_Student : signIn() + role='student'
    Unauthenticated --> Authenticated_Instructor : signIn() + role='instructor'
    Unauthenticated --> Unauthenticated : signIn() fails

    Authenticated_Student --> Unauthenticated : signOut()
    Authenticated_Instructor --> Unauthenticated : signOut()
    Authenticated_Student --> SessionExpired : JWT expires
    Authenticated_Instructor --> SessionExpired : JWT expires
    SessionExpired --> Unauthenticated : Redirect to login
```

---

## 6. Biometric Gate

The biometric gate is the **first step** in every attendance submission. No network call is made until it succeeds.

```
Student taps "Mark Attendance"
        │
        ▼
BiometricService.isAvailable()
        ├─ false ──► Attendance blocked (no biometric/PIN enrolled)
        └─ true  ──► BiometricService.authenticate("Confirm identity to mark attendance")
                            ├─ success: true  ──► Proceed to GPS check
                            ├─ success: false ──► Return BIOMETRIC_REQUIRED
                            └─ cancelled      ──► Return BIOMETRIC_REQUIRED
```

**Key guarantees**:
- Biometric data is **never transmitted** to the server — OS performs match on-device
- `disableDeviceFallback: false` ensures PIN/passcode is always available as fallback
- `biometricVerified` flag exists only in memory for the duration of one submission

---

## 7. Geofence Rejection

### Client-Side (UX pre-check)

```
GPS fix acquired
        │
        ▼
isInsideGeofence(coords, classroom)
  Checks: (haversineDistance + accuracy) ≤ radiusMeters
        ├─ true  ──► Proceed to server
        └─ false ──► Return OUTSIDE_GEOFENCE (no network call)
```

### Server-Side (authoritative)

```
POST /mark-attendance received
        │
        ▼
Load classroom geofence from DB
        │
        ▼
haversineDistance(submitted_coords, fence_centre)
  Checks: (distance + accuracy) > radius_meters
        ├─ within fence ──► Continue → INSERT
        └─ outside fence ─► HTTP 403 OUTSIDE_GEOFENCE (no record inserted)
```

| Check | Authoritative? | Purpose |
|---|---|---|
| Client-side | No — tampered client can bypass | Fast UX feedback, avoids network round-trip |
| Server-side | **Yes** — cannot be bypassed | Final guard; uses DB-stored geofence coordinates |
