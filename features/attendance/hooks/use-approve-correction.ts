"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { approveCorrection } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useApproveCorrection(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (correctionUuid: string) => approveCorrection(correctionUuid),
    onSuccess: () => {
      // Decisions move the pending-corrections counters on the daily summary
      // and period totals as well as the queue itself.
      void queryClient.invalidateQueries({
        queryKey: attendanceKeys.all(companyUuid),
      })
    },
  })
}
