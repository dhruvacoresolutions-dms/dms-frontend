"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createLeaveType } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"
import type { LeaveTypeRequest } from "../api/leave.types"

export function useCreateLeaveType(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LeaveTypeRequest) => createLeaveType(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
