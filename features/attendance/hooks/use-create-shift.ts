"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createShift } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"
import type { ShiftRequest } from "../api/attendance.types"

export function useCreateShift(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ShiftRequest) => createShift(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.lists(companyUuid),
      })
    },
  })
}
