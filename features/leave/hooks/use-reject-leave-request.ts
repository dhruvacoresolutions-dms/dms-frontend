"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { rejectLeaveRequest } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useRejectLeaveRequest(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requestUuid,
      comment,
    }: {
      requestUuid: string
      comment: string
    }) => rejectLeaveRequest(requestUuid, comment),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
