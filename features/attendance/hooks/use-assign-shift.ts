"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { assignShift } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"
import type { AssignmentRequest } from "../api/attendance.types"

export function useAssignShift(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AssignmentRequest) => assignShift(input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.assignments(
          companyUuid,
          variables.employeeUuid
        ),
      })
    },
  })
}
