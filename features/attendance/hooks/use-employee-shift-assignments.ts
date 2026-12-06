"use client"

import { useQuery } from "@tanstack/react-query"
import { getShiftAssignments } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"

export function useEmployeeShiftAssignments(
  companyUuid: string,
  employeeUuid?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceShiftKeys.assignments(companyUuid, employeeUuid ?? ""),
    queryFn: () => getShiftAssignments(employeeUuid as string),
    enabled: !!companyUuid && !!employeeUuid && (options?.enabled ?? true),
  })
}
