"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deleteLeaveType } from "../api/leave.api"
import { leaveKeys } from "../api/leave-keys"

export function useDeleteLeaveType(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (typeUuid: string) => deleteLeaveType(typeUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: leaveKeys.all(companyUuid),
      })
    },
  })
}
