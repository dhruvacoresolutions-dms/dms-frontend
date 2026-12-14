"use client"

import { useQuery } from "@tanstack/react-query"
import { getSalesOrder } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"

export function useSalesOrder(
  companyUuid: string,
  distributorUuid: string | null | undefined,
  orderUuid: string | null | undefined
) {
  return useQuery({
    queryKey: salesOrderKeys.detail(
      companyUuid,
      distributorUuid ?? "",
      orderUuid ?? ""
    ),
    queryFn: () =>
      getSalesOrder(
        companyUuid,
        distributorUuid as string,
        orderUuid as string
      ),
    enabled: !!companyUuid && !!distributorUuid && !!orderUuid,
  })
}
