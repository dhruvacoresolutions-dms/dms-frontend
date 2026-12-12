"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { resolveChangeRequest } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { ResolveChangeRequestInput } from "../api/primary-order.types"

export function useResolveChangeRequest(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      changeRequestUuid,
      input,
    }: {
      changeRequestUuid: string
      input: ResolveChangeRequestInput
    }) => resolveChangeRequest(changeRequestUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
    },
  })
}
