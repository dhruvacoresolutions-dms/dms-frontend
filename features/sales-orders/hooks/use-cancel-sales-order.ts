"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cancelSalesOrder } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"
import type { CancelSalesOrderRequest } from "../api/sales-order.types"

export function useCancelSalesOrder(
  companyUuid: string,
  distributorUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: CancelSalesOrderRequest
    }) => cancelSalesOrder(companyUuid, distributorUuid, orderUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: salesOrderKeys.all(companyUuid),
      })
    },
  })
}
