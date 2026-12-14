"use client"

import { useQuery } from "@tanstack/react-query"
import { getSalesOrders } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"
import type { SalesOrderListParams } from "../api/sales-order.types"

export function useSalesOrders(
  companyUuid: string,
  distributorUuid: string | null | undefined,
  params?: SalesOrderListParams
) {
  return useQuery({
    queryKey: salesOrderKeys.list(companyUuid, distributorUuid ?? "", params),
    queryFn: () =>
      getSalesOrders(companyUuid, distributorUuid as string, params),
    enabled: !!companyUuid && !!distributorUuid,
  })
}
