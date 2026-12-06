"use client"

import { useQuery } from "@tanstack/react-query"
import { getAttendanceSettings } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useAttendanceSettings(companyUuid: string) {
  return useQuery({
    queryKey: attendanceKeys.settings(companyUuid),
    queryFn: () => getAttendanceSettings(),
    enabled: !!companyUuid,
  })
}
