"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deactivateShift } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"

export function useDeactivateShift(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (shiftUuid: string) => deactivateShift(shiftUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.lists(companyUuid),
      })
    },
  })
}
