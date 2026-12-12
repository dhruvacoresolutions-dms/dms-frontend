"use client"

import { useQuery } from "@tanstack/react-query"
import { lookupProducts } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function useProductOptions(
  companyUuid: string,
  params: {
    distributorUuid?: string | null
    supplierUuid?: string | null
    q?: string
    page?: number
    size?: number
  }
) {
  const enabled =
    !!companyUuid && !!params.distributorUuid && !!params.supplierUuid
  return useQuery({
    queryKey: primaryOrderKeys.productOptions(companyUuid, params),
    queryFn: () =>
      lookupProducts(
        params.distributorUuid as string,
        params.supplierUuid as string,
        {
          q: params.q,
          page: params.page,
          size: params.size,
        }
      ),
    enabled,
  })
}
