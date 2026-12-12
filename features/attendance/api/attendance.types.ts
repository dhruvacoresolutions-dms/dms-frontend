/**
 * Derived attendance day status. `LEAVE` is reserved — there is no leave
 * module yet, so the backend never returns it.
 */
export type DayStatus =
  | "PRESENT"
  | "LATE"
  | "HALF_DAY"
  | "MISSING_PUNCH"
  | "ABSENT"
  | "WEEKLY_OFF"
  | "HOLIDAY"
  | "PENDING"
  | "LEAVE"

export type GeographyRef = {
  geographyUuid: string
  code: string
  name: string
  type: string
} | null

/** The employee's beat: the primary geography node when it is a BEAT. */
export type BeatRef = {
  beatUuid: string
  code: string
  name: string
} | null

/** Employee as identity resolves it for every attendance request. */
export type EmployeeRef = {
  employeeUuid: string
  employeeCode: string
  name: string
  status: string
  designationUuid?: string | null
  designation?: string | null
  departmentUuid?: string | null
  department?: string | null
  reportingManagerUuid?: string | null
  reportingManager?: string | null
  territoryUuid?: string | null
  territory?: string | null
  geography?: GeographyRef
  /** Null unless the primary geography node is a BEAT. */
  beat?: BeatRef
}

export type ShiftRef = {
  shiftUuid: string
  name: string
  /** `HH:mm:ss` */
  startTime: string
  /** `HH:mm:ss` */
  endTime: string
} | null

export type AttendanceLocation = {
  latitude: number
  longitude: number
  accuracyMeters: number
  capturedAt: string
} | null

/** One employee on one business date. */
export type DailyRow = {
  employee: EmployeeRef
  shift: ShiftRef
  date: string
  attendanceUuid?: string | null
  checkInAt?: string | null
  checkOutAt?: string | null
  workedMinutes?: number | null
  workingHours?: number | null
  lateByMinutes?: number | null
  isLate: boolean
  dayStatus: DayStatus
  dayStatusLabel: string
  countsAsAbsent: boolean
}

/**
 * Cards for one date. present = PRESENT + LATE + HALF_DAY; absent = ABSENT +
 * MISSING_PUNCH; notMarked is PENDING; onLeave is always 0.
 */
export type DailySummary = {
  date: string
  totalEmployees: number
  present: number
  absent: number
  late: number
  halfDay: number
  onLeave: number
  missingPunch: number
  notMarked: number
  holiday: number
  weeklyOff: number
  pendingCorrections: number
}

export type DayDetail = {
  date: string
  dayStatus: DayStatus
  dayStatusLabel: string
  countsAsAbsent: boolean
  isLate: boolean
  lateByMinutes?: number | null
  workedMinutes?: number | null
  workingHours?: number | null
  holiday: boolean
  weeklyOff: boolean
  shift: ShiftRef
  attendanceUuid?: string | null
  checkInAt?: string | null
  checkOutAt?: string | null
  checkInLocation?: AttendanceLocation
  checkOutLocation?: AttendanceLocation
  checkInSelfieAvailable: boolean
  checkOutSelfieAvailable: boolean
  checkInSelfieUrl?: string | null
  checkOutSelfieUrl?: string | null
}

export type EmployeeDay = {
  employee: EmployeeRef
  attendance: DayDetail
}

export type CalendarDay = {
  date: string
  dayStatus: DayStatus
  dayStatusLabel: string
  countsAsAbsent: boolean
  isLate: boolean
  workedMinutes?: number | null
  checkInAt?: string | null
  checkOutAt?: string | null
}

export type PeriodTotals = {
  from: string
  to: string
  present: number
  absent: number
  late: number
  halfDay: number
  missingPunch: number
  approvedLeaves: number
  totalWorkedMinutes: number
  totalWorkingHours?: number | null
  pendingCorrections: number
}

export type MonthCalendar = {
  employee: EmployeeRef
  /** `YYYY-MM` */
  month: string
  days: CalendarDay[]
  totals: PeriodTotals
}

export type EmployeeTotals = {
  employee: EmployeeRef
  totals: PeriodTotals
}

export type ReportRow = {
  employee: EmployeeRef
  presentDays: number
  absentDays: number
  lateCount: number
  halfDays: number
  missingPunchCount: number
  totalWorkedMinutes: number
  totalWorkingHours?: number | null
}

export type CorrectionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "REVOKED"

export type Correction = {
  uuid: string
  employeeUuid: string
  businessDate: string
  requestedCheckInAt?: string | null
  requestedCheckOutAt?: string | null
  reason?: string | null
  status: CorrectionStatus
  attendanceUuid?: string | null
  decidedBy?: string | null
  decidedAt?: string | null
  decisionReason?: string | null
  /** Latest review (approve / reject / revoke); nulls while PENDING. */
  reviewedByEmployeeUuid?: string | null
  reviewedByName?: string | null
  reviewedAt?: string | null
  reviewComment?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

/** Unwrapped correction plus the employee it belongs to (null when unknown). */
export type AdminCorrection = Correction & {
  employee?: EmployeeRef | null
}

export type AuditEvent = {
  action: string
  actor?: string | null
  actorType?: string | null
  at?: string | null
  summary?: string | null
  before?: unknown
  after?: unknown
}

export type AdminCorrectionDetail = AdminCorrection & {
  audit?: AuditEvent[]
}

export type AttendanceSettings = {
  selfieRequired: boolean
  gpsRequired: boolean
  updatedBy?: string | null
  updatedAt?: string | null
}

export type AttendanceSettingsRequest = {
  selfieRequired: boolean
  gpsRequired: boolean
}

// ── Shifts (`/api/v1/attendance-shifts`) ─────────────────────────────────────

export type Shift = {
  uuid: string
  name: string
  /** `HH:mm:ss` */
  startTime: string
  /** `HH:mm:ss` */
  endTime: string
  gracePeriodMinutes: number
  fullDayHours: number
  halfDayHours: number
  active: boolean
  createdAt?: string
  updatedAt?: string
}

export type ShiftRequest = {
  name: string
  startTime: string
  endTime: string
  gracePeriodMinutes: number
  fullDayHours: number
  halfDayHours: number
}

export type ShiftAssignment = {
  uuid: string
  employeeUuid: string
  shiftUuid: string
  shiftName: string
  /** `YYYY-MM-DD`, inclusive */
  effectiveFrom: string
  /** `YYYY-MM-DD`, inclusive; null means open-ended */
  effectiveTo?: string | null
  assignedBy?: string | null
  createdAt?: string
}

export type AssignmentRequest = {
  employeeUuid: string
  shiftUuid: string
  effectiveFrom: string
  effectiveTo?: string | null
}

// ── Query params ─────────────────────────────────────────────────────────────

export type EmployeeFilterParams = {
  name?: string
  employeeCode?: string
  designationUuid?: string
  departmentUuid?: string
  reportingManagerUuid?: string
  /** Exact territory node. */
  territoryUuid?: string
  /** Node and everything below it. */
  geographyUuid?: string
  /** Exact BEAT node. */
  beatUuid?: string
}

export type DailyListParams = EmployeeFilterParams & {
  /** `YYYY-MM-DD`, required by the backend. */
  date?: string
  status?: DayStatus
  page?: number
  size?: number
}

/** Report and totals are capped at 93 inclusive days. */
export type ReportParams = EmployeeFilterParams & {
  from?: string
  to?: string
  page?: number
  size?: number
}

export type CorrectionListParams = {
  status?: CorrectionStatus
  employeeUuid?: string
  from?: string
  to?: string
  page?: number
  size?: number
}
