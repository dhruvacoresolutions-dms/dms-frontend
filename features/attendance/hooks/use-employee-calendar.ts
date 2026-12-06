"use client"

import { useQuery } from "@tanstack/react-query"
import { getEmployeeCalendar } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useEmployeeCalendar(
  companyUuid: string,
  employeeUuid?: string | null,
  month?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.calendar(
      companyUuid,
      employeeUuid ?? "",
      month ?? ""
    ),
    queryFn: () => getEmployeeCalendar(employeeUuid as string, month as string),
    enabled:
      !!companyUuid && !!employeeUuid && !!month && (options?.enabled ?? true),
  })
}
