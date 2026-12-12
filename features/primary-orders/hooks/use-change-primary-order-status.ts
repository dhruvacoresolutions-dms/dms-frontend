"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { changePrimaryOrderStatus } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { StatusChangeRequest } from "../api/primary-order.types"

export function useChangePrimaryOrderStatus(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: StatusChangeRequest
    }) => changePrimaryOrderStatus(orderUuid, input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.detail(companyUuid, variables.orderUuid),
      })
    },
  })
}
