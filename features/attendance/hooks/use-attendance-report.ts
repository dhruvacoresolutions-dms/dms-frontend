"use client"

import { useQuery } from "@tanstack/react-query"
import { getAttendanceReport } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"
import type { ReportParams } from "../api/attendance.types"

export function useAttendanceReport(
  companyUuid: string,
  params: ReportParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.report(companyUuid, params),
    queryFn: () => getAttendanceReport(params),
    enabled:
      !!companyUuid &&
      !!params.from &&
      !!params.to &&
      (options?.enabled ?? true),
  })
}
