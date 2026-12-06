"use client"

import { useQuery } from "@tanstack/react-query"
import { getEmployeeTotals } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useEmployeeTotals(
  companyUuid: string,
  employeeUuid?: string | null,
  from?: string | null,
  to?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.totals(
      companyUuid,
      employeeUuid ?? "",
      from ?? "",
      to ?? ""
    ),
    queryFn: () =>
      getEmployeeTotals(employeeUuid as string, from as string, to as string),
    enabled:
      !!companyUuid &&
      !!employeeUuid &&
      !!from &&
      !!to &&
      (options?.enabled ?? true),
  })
}
