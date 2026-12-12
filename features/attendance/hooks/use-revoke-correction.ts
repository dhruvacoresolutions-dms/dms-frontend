"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { revokeCorrection } from "../api/attendance.api"
import { attendanceKeys } from "../api/attendance-keys"

export function useRevokeCorrection(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      correctionUuid,
      reason,
    }: {
      correctionUuid: string
      reason: string
    }) => revokeCorrection(correctionUuid, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: attendanceKeys.all(companyUuid),
      })
    },
  })
}
