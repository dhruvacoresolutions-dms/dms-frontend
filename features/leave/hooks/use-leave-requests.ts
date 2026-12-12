"use client"

import { useQuery } from "@tanstack/react-query"
import { getLeaveRequests } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"
import type { LeaveRequestListParams } from "../api/leave.types"

export function useLeaveRequests(
  companyUuid: string,
  params?: LeaveRequestListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: leaveKeys.requests(companyUuid, params),
    queryFn: () => getLeaveRequests(params),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
