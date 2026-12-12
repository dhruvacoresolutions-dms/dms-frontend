"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { adjustLeaveBalance } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"
import type { LeaveAdjustmentRequest } from "../api/leave.types"

export function useAdjustLeaveBalance(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LeaveAdjustmentRequest) => adjustLeaveBalance(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
