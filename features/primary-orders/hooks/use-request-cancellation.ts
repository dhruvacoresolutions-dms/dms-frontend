"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { requestCancellation } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { CancellationRequestInput } from "../api/primary-order.types"

export function useRequestCancellation(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: CancellationRequestInput
    }) => requestCancellation(orderUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
    },
  })
}
