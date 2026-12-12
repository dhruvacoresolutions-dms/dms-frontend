import { apiClient } from "@/lib/api-client"
import type { ApiSuccessResponse } from "@/lib/api-client"
import type { PageResponse } from "@/features/companies/api/company.types"
import type {
  AdminCorrection,
  AdminCorrectionDetail,
  AssignmentRequest,
  AttendanceSettings,
  AttendanceSettingsRequest,
  CorrectionListParams,
  CorrectionStatus,
  DailyListParams,
  DailySummary,
  DailyRow,
  EmployeeDay,
  EmployeeTotals,
  MonthCalendar,
  ReportParams,
  ReportRow,
  Shift,
  ShiftAssignment,
  ShiftRequest,
} from "./attendance.types"

/**
 * HR attendance administration. Reads accept either ATTENDANCE_ADMIN_VIEW or
 * ATTENDANCE_TEAM_VIEW — identity resolves which applies, so there is one set
 * of routes for both. Page size is capped at 100 by the backend.
 */
const attendanceUrl = "/api/v1/attendance-admin"
const shiftsUrl = "/api/v1/attendance-shifts"

const MAX_PAGE_SIZE = 100

function pageParams(page?: number, size?: number) {
  return {
    page: page ?? 0,
    size: Math.min(size ?? 20, MAX_PAGE_SIZE),
  }
}

/** Null/undefined params are dropped so the backend never sees blanks. */
function queryParams(
  params: Record<string, string | number | undefined | null>
) {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    out[key] = value
  }
  return out
}

// ── Daily attendance ─────────────────────────────────────────────────────────

export async function getDailySummary(date: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<DailySummary>>(
    `${attendanceUrl}/daily/summary`,
    { params: { date } }
  )
  return data.data
}

export async function getDailyAttendance(params: DailyListParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<DailyRow>>
  >(`${attendanceUrl}/daily`, {
    params: queryParams({
      date: params.date,
      name: params.name,
      employeeCode: params.employeeCode,
      designationUuid: params.designationUuid,
      departmentUuid: params.departmentUuid,
      reportingManagerUuid: params.reportingManagerUuid,
      territoryUuid: params.territoryUuid,
      geographyUuid: params.geographyUuid,
      beatUuid: params.beatUuid,
      status: params.status,
      ...pageParams(params.page, params.size),
    }),
  })
  return data.data
}

export async function getEmployeeAttendanceDay(
  employeeUuid: string,
  date: string
) {
  const { data } = await apiClient.get<ApiSuccessResponse<EmployeeDay>>(
    `${attendanceUrl}/employees/${employeeUuid}`,
    { params: { date } }
  )
  return data.data
}

export async function getEmployeeCalendar(
  employeeUuid: string,
  month: string
) {
  const { data } = await apiClient.get<ApiSuccessResponse<MonthCalendar>>(
    `${attendanceUrl}/employees/${employeeUuid}/calendar`,
    { params: { month } }
  )
  return data.data
}

export async function getEmployeeTotals(
  employeeUuid: string,
  from: string,
  to: string
) {
  const { data } = await apiClient.get<ApiSuccessResponse<EmployeeTotals>>(
    `${attendanceUrl}/employees/${employeeUuid}/totals`,
    { params: { from, to } }
  )
  return data.data
}

/** `type` is CHECK_IN or CHECK_OUT. Returns the raw image bytes. */
export async function getAttendanceSelfie(
  employeeUuid: string,
  attendanceUuid: string,
  type: "CHECK_IN" | "CHECK_OUT"
) {
  const { data } = await apiClient.get<Blob>(
    `${attendanceUrl}/employees/${employeeUuid}/attendance/${attendanceUuid}/selfies/${type}`,
    { responseType: "blob" }
  )
  return data
}

// ── Report ───────────────────────────────────────────────────────────────────

export async function getAttendanceReport(params: ReportParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<ReportRow>>
  >(`${attendanceUrl}/reports/employee-attendance`, {
    params: queryParams({
      from: params.from,
      to: params.to,
      name: params.name,
      employeeCode: params.employeeCode,
      designationUuid: params.designationUuid,
      departmentUuid: params.departmentUuid,
      reportingManagerUuid: params.reportingManagerUuid,
      territoryUuid: params.territoryUuid,
      geographyUuid: params.geographyUuid,
      beatUuid: params.beatUuid,
      ...pageParams(params.page, params.size),
    }),
  })
  return data.data
}

export async function exportAttendanceReport(params: ReportParams) {
  const { data } = await apiClient.get<Blob>(
    `${attendanceUrl}/reports/employee-attendance/export`,
    {
      params: queryParams({
        from: params.from,
        to: params.to,
        name: params.name,
        employeeCode: params.employeeCode,
        designationUuid: params.designationUuid,
        departmentUuid: params.departmentUuid,
        reportingManagerUuid: params.reportingManagerUuid,
        territoryUuid: params.territoryUuid,
        geographyUuid: params.geographyUuid,
        beatUuid: params.beatUuid,
      }),
      responseType: "blob",
      timeout: 60_000,
    }
  )
  return data
}

// ── Corrections ──────────────────────────────────────────────────────────────

export async function getCorrections(params?: CorrectionListParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<AdminCorrection>>
  >(`${attendanceUrl}/corrections`, {
    params: queryParams({
      status: params?.status,
      employeeUuid: params?.employeeUuid,
      from: params?.from,
      to: params?.to,
      ...pageParams(params?.page, params?.size),
    }),
  })
  return data.data
}

export async function getCorrection(correctionUuid: string) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<AdminCorrectionDetail>
  >(`${attendanceUrl}/corrections/${correctionUuid}`)
  return data.data
}

/** Approve takes no body. */
export async function approveCorrection(correctionUuid: string) {
  const { data } = await apiClient.post<ApiSuccessResponse<unknown>>(
    `${attendanceUrl}/corrections/${correctionUuid}/approve`
  )
  return data.data
}

export async function rejectCorrection(
  correctionUuid: string,
  reason: string
) {
  const { data } = await apiClient.post<ApiSuccessResponse<unknown>>(
    `${attendanceUrl}/corrections/${correctionUuid}/reject`,
    { reason }
  )
  return data.data
}

/** Withdraws an approval or rejection and undoes its attendance change. */
export async function revokeCorrection(
  correctionUuid: string,
  reason: string
) {
  const { data } = await apiClient.post<ApiSuccessResponse<unknown>>(
    `${attendanceUrl}/corrections/${correctionUuid}/revoke`,
    { reason }
  )
  return data.data
}

// ── Settings ─────────────────────────────────────────────────────────────────

export async function getAttendanceSettings() {
  const { data } = await apiClient.get<ApiSuccessResponse<AttendanceSettings>>(
    `${attendanceUrl}/settings`
  )
  return data.data
}

export async function updateAttendanceSettings(
  input: AttendanceSettingsRequest
) {
  const { data } = await apiClient.put<
    ApiSuccessResponse<AttendanceSettings>
  >(`${attendanceUrl}/settings`, input)
  return data.data
}

// ── Shifts ───────────────────────────────────────────────────────────────────

export async function getShifts() {
  const { data } = await apiClient.get<ApiSuccessResponse<Shift[]>>(shiftsUrl)
  return data.data
}

export async function createShift(input: ShiftRequest) {
  const { data } = await apiClient.post<ApiSuccessResponse<Shift>>(
    shiftsUrl,
    input
  )
  return data.data
}

export async function updateShift(shiftUuid: string, input: ShiftRequest) {
  const { data } = await apiClient.put<ApiSuccessResponse<Shift>>(
    `${shiftsUrl}/${shiftUuid}`,
    input
  )
  return data.data
}

/** Deactivates the shift; a current/future assignment answers 409. */
export async function deactivateShift(shiftUuid: string) {
  const { data } = await apiClient.delete<ApiSuccessResponse<unknown>>(
    `${shiftsUrl}/${shiftUuid}`
  )
  return data.data
}

export async function getShiftAssignments(employeeUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<ShiftAssignment[]>>(
    `${shiftsUrl}/assignments`,
    { params: { employeeUuid } }
  )
  return data.data
}

export async function assignShift(input: AssignmentRequest) {
  const { data } = await apiClient.post<ApiSuccessResponse<ShiftAssignment>>(
    `${shiftsUrl}/assignments`,
    input
  )
  return data.data
}

/** Sets the inclusive last day of an assignment. */
export async function endShiftAssignment(
  assignmentId: string,
  effectiveTo: string
) {
  const { data } = await apiClient.put<ApiSuccessResponse<ShiftAssignment>>(
    `${shiftsUrl}/assignments/${assignmentId}`,
    { effectiveTo }
  )
  return data.data
}

export type { CorrectionStatus }
