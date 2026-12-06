"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { endShiftAssignment } from "../api/attendance.api"
import { attendanceShiftKeys } from "../api/attendance-keys"

export function useEndShiftAssignment(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      assignmentId,
      effectiveTo,
    }: {
      assignmentId: string
      effectiveTo: string
    }) => endShiftAssignment(assignmentId, effectiveTo),
    onSuccess: () => {
      // The assignment list is keyed per employee and we do not know it here,
      // so refresh every assignment query for the company.
      void queryClient.invalidateQueries({
        queryKey: attendanceShiftKeys.all(companyUuid),
      })
    },
  })
}
