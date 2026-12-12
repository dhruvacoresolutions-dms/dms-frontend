"use client"

import { useQuery } from "@tanstack/react-query"
import { getLeaveTypes } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useLeaveTypes(companyUuid: string, status?: string) {
  return useQuery({
    queryKey: leaveKeys.types(companyUuid, status),
    queryFn: () => getLeaveTypes(status),
    enabled: !!companyUuid,
  })
}
