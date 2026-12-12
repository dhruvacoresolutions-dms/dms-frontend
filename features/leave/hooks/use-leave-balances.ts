"use client"

import { useQuery } from "@tanstack/react-query"
import { getLeaveBalances } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"
import type { LeaveBalancesParams } from "../api/leave.types"

export function useLeaveBalances(
  companyUuid: string,
  params?: LeaveBalancesParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: leaveKeys.balances(companyUuid, params),
    queryFn: () => getLeaveBalances(params),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
