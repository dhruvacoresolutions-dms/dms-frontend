"use client"

import { useQuery } from "@tanstack/react-query"
import { getDailySummary } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useDailySummary(companyUuid: string, date: string) {
  return useQuery({
    queryKey: attendanceKeys.summary(companyUuid, date),
    queryFn: () => getDailySummary(date),
    enabled: !!companyUuid && !!date,
  })
}
