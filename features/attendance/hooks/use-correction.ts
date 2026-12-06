"use client"

import { useQuery } from "@tanstack/react-query"
import { getCorrection } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useCorrection(
  companyUuid: string,
  correctionUuid?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.correction(companyUuid, correctionUuid ?? ""),
    queryFn: () => getCorrection(correctionUuid as string),
    enabled: !!companyUuid && !!correctionUuid && (options?.enabled ?? true),
  })
}
