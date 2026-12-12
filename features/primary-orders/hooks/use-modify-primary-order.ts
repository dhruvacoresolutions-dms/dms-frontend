"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { modifyPrimaryOrder } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { ModifyPrimaryOrderRequest } from "../api/primary-order.types"

export function useModifyPrimaryOrder(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: ModifyPrimaryOrderRequest
    }) => modifyPrimaryOrder(orderUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
    },
  })
}
