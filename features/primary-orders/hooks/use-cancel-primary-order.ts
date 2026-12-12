"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cancelPrimaryOrder } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { CancelPrimaryOrderRequest } from "../api/primary-order.types"

export function useCancelPrimaryOrder(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: CancelPrimaryOrderRequest
    }) => cancelPrimaryOrder(orderUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
    },
  })
}
