/**
 * Query key factories for attendance administration and shifts. Both route
 * families take the tenant from the token, but keys stay company-scoped so a
 * company switch never serves another tenant's cache.
 */
export const attendanceKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "attendance-admin"] as const,
  daily: (companyUuid: string, params?: Record<string, unknown>) =>
    [...attendanceKeys.all(companyUuid), "daily", params] as const,
  summary: (companyUuid: string, date: string) =>
    [...attendanceKeys.all(companyUuid), "summary", date] as const,
  employeeDay: (companyUuid: string, employeeUuid: string, date: string) =>
    [
      ...attendanceKeys.all(companyUuid),
      "employee",
      employeeUuid,
      "day",
      date,
    ] as const,
  calendar: (companyUuid: string, employeeUuid: string, month: string) =>
    [
      ...attendanceKeys.all(companyUuid),
      "employee",
      employeeUuid,
      "calendar",
      month,
    ] as const,
  totals: (
    companyUuid: string,
    employeeUuid: string,
    from: string,
    to: string
  ) =>
    [
      ...attendanceKeys.all(companyUuid),
      "employee",
      employeeUuid,
      "totals",
      from,
      to,
    ] as const,
  report: (companyUuid: string, params?: Record<string, unknown>) =>
    [...attendanceKeys.all(companyUuid), "report", params] as const,
  corrections: (companyUuid: string, params?: Record<string, unknown>) =>
    [...attendanceKeys.all(companyUuid), "corrections", params] as const,
  correction: (companyUuid: string, correctionUuid: string) =>
    [...attendanceKeys.all(companyUuid), "correction", correctionUuid] as const,
  settings: (companyUuid: string) =>
    [...attendanceKeys.all(companyUuid), "settings"] as const,
} as const

export const attendanceShiftKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "attendance-shifts"] as const,
  lists: (companyUuid: string) =>
    [...attendanceShiftKeys.all(companyUuid), "list"] as const,
  list: (companyUuid: string) =>
    [...attendanceShiftKeys.lists(companyUuid), "all"] as const,
  assignments: (companyUuid: string, employeeUuid: string) =>
    [
      ...attendanceShiftKeys.all(companyUuid),
      "assignments",
      employeeUuid,
    ] as const,
} as const
