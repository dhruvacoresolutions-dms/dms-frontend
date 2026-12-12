"use client"

import { useQuery } from "@tanstack/react-query"
import { getLeaveType } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useLeaveType(
  companyUuid: string,
  typeUuid: string | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: leaveKeys.type(companyUuid, typeUuid ?? ""),
    queryFn: () => getLeaveType(typeUuid as string),
    enabled: !!companyUuid && !!typeUuid && (options?.enabled ?? true),
  })
}
