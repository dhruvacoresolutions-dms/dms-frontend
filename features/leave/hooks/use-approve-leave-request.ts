"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { approveLeaveRequest } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useApproveLeaveRequest(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requestUuid,
      comment,
    }: {
      requestUuid: string
      comment?: string
    }) => approveLeaveRequest(requestUuid, comment),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
