"use client"

import { useQuery } from "@tanstack/react-query"
import { getCorrections } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"
import type { CorrectionListParams } from "../api/attendance.types"

export function useCorrections(
  companyUuid: string,
  params?: CorrectionListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: attendanceKeys.corrections(companyUuid, params),
    queryFn: () => getCorrections(params),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
