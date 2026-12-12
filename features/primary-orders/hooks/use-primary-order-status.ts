"use client"

import { useQuery } from "@tanstack/react-query"
import { getPrimaryOrderStatus } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function usePrimaryOrderStatus(
  companyUuid: string,
  orderUuid: string | null | undefined
) {
  return useQuery({
    queryKey: primaryOrderKeys.status(companyUuid, orderUuid ?? ""),
    queryFn: () => getPrimaryOrderStatus(orderUuid as string),
    enabled: !!companyUuid && !!orderUuid,
  })
}
