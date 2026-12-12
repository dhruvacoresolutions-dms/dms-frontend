"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deactivateLeaveType } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useDeactivateLeaveType(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (typeUuid: string) => deactivateLeaveType(typeUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
