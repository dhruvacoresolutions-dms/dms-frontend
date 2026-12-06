"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { rejectCorrection } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useRejectCorrection(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      correctionUuid,
      reason,
    }: {
      correctionUuid: string
      reason: string
    }) => rejectCorrection(correctionUuid, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: attendanceKeys.all(companyUuid),
      })
    },
  })
}
