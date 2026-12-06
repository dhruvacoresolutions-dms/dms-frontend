"use client"

import { useQuery } from "@tanstack/react-query"
import { getShifts } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"

export function useShifts(companyUuid: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: attendanceShiftKeys.list(companyUuid),
    queryFn: () => getShifts(),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
