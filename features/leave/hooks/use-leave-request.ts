"use client"

import { useQuery } from "@tanstack/react-query"
import { getLeaveRequest } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useLeaveRequest(
  companyUuid: string,
  requestUuid: string | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: leaveKeys.request(companyUuid, requestUuid ?? ""),
    queryFn: () => getLeaveRequest(requestUuid as string),
    enabled: !!companyUuid && !!requestUuid && (options?.enabled ?? true),
  })
}
