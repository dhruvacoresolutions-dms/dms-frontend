"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateLeaveType } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"
import type { LeaveTypeRequest } from "../api/leave.types"

export function useUpdateLeaveType(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      typeUuid,
      input,
    }: {
      typeUuid: string
      input: LeaveTypeRequest
    }) => updateLeaveType(typeUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
