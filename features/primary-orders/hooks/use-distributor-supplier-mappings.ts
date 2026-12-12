"use client"

import { useQuery } from "@tanstack/react-query"
import { getSupplierMappings } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function useDistributorSupplierMappings(
  companyUuid: string,
  distributorUuid: string | null | undefined
) {
  return useQuery({
    queryKey: primaryOrderKeys.supplierMappings(
      companyUuid,
      distributorUuid ?? ""
    ),
    queryFn: () => getSupplierMappings(companyUuid, distributorUuid as string),
    enabled: !!companyUuid && !!distributorUuid,
  })
}
