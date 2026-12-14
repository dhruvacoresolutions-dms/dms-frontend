"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createSalesOrder } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"
import type { CreateSalesOrderRequest } from "../api/sales-order.types"

export function useCreateSalesOrder(
  companyUuid: string,
  distributorUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSalesOrderRequest) =>
      createSalesOrder(companyUuid, distributorUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: salesOrderKeys.lists(companyUuid, distributorUuid),
      })
    },
  })
}
