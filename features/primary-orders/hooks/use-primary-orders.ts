"use client"

import { useQuery } from "@tanstack/react-query"
import { getPrimaryOrders } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { PrimaryOrderListParams } from "../api/primary-order.types"

export function usePrimaryOrders(
  companyUuid: string,
  params?: PrimaryOrderListParams
) {
  return useQuery({
    queryKey: primaryOrderKeys.list(companyUuid, params),
    queryFn: () => getPrimaryOrders(params),
    enabled: !!companyUuid,
  })
}
