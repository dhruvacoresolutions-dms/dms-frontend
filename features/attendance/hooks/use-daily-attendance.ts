"use client"

import { useQuery } from "@tanstack/react-query"
import { getDailyAttendance } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"
import type { DailyListParams } from "../api/attendance.types"

export function useDailyAttendance(
  companyUuid: string,
  params: DailyListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.daily(companyUuid, params),
    queryFn: () => getDailyAttendance(params),
    enabled: !!companyUuid && !!params.date && (options?.enabled ?? true),
  })
}
