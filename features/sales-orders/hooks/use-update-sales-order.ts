"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateSalesOrder } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"
import type { EditSalesOrderRequest } from "../api/sales-order.types"

export function useUpdateSalesOrder(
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
      input: EditSalesOrderRequest
    }) => updateSalesOrder(companyUuid, distributorUuid, orderUuid, input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: salesOrderKeys.all(companyUuid),
      })
      void queryClient.invalidateQueries({
        queryKey: salesOrderKeys.detail(
          companyUuid,
          distributorUuid,
          variables.orderUuid
        ),
      })
    },
  })
}
