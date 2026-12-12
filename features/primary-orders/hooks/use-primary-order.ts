"use client"

import { useQuery } from "@tanstack/react-query"
import { getPrimaryOrder } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function usePrimaryOrder(
  companyUuid: string,
  orderUuid: string | null | undefined
) {
  return useQuery({
    queryKey: primaryOrderKeys.detail(companyUuid, orderUuid ?? ""),
    queryFn: () => getPrimaryOrder(orderUuid as string),
    enabled: !!companyUuid && !!orderUuid,
  })
}
