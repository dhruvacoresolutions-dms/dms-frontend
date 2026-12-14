"use client"

import { useQuery } from "@tanstack/react-query"
import { getSalesOrderCancelReasons } from "../api/sales-order.api"
import { salesOrderKeys } from "../api/sales-order-keys"

export function useSalesOrderCancelReasons(
  companyUuid: string,
  distributorUuid: string | null | undefined
) {
  return useQuery({
    queryKey: salesOrderKeys.cancelReasons(companyUuid, distributorUuid ?? ""),
    queryFn: () =>
      getSalesOrderCancelReasons(companyUuid, distributorUuid as string),
    enabled: !!companyUuid && !!distributorUuid,
  })
}
