"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateShift } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"
import type { ShiftRequest } from "../api/attendance.types"

export function useUpdateShift(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      shiftUuid,
      input,
    }: {
      shiftUuid: string
      input: ShiftRequest
    }) => updateShift(shiftUuid, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.lists(companyUuid),
      })
      queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.assignments(companyUuid, ""),
      })
    },
  })
}
