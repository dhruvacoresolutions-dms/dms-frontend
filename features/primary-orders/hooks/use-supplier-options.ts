"use client"

import { useQuery } from "@tanstack/react-query"
import { lookupSuppliers } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function useSupplierOptions(
  companyUuid: string,
  distributorUuid: string | null | undefined
) {
  return useQuery({
    queryKey: primaryOrderKeys.supplierOptions(
      companyUuid,
      distributorUuid ?? ""
    ),
    queryFn: () => lookupSuppliers(distributorUuid as string),
    enabled: !!companyUuid && !!distributorUuid,
  })
}
