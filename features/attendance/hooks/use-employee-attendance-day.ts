"use client"

import { useQuery } from "@tanstack/react-query"
import { getEmployeeAttendanceDay } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useEmployeeAttendanceDay(
  companyUuid: string,
  employeeUuid?: string | null,
  date?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.employeeDay(
      companyUuid,
      employeeUuid ?? "",
      date ?? ""
    ),
    queryFn: () => getEmployeeAttendanceDay(employeeUuid as string, date as string),
    enabled:
      !!companyUuid && !!employeeUuid && !!date && (options?.enabled ?? true),
  })
}
