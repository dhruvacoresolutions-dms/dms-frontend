"use client"

import { useQuery } from "@tanstack/react-query"
import { lookupDistributors } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function useDistributorOptions(companyUuid: string, q?: string) {
  return useQuery({
    queryKey: primaryOrderKeys.distributorOptions(companyUuid, q),
    queryFn: () => lookupDistributors(q),
    enabled: !!companyUuid,
  })
}
