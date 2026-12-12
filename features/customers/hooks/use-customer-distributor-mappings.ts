"use client"

import { useQuery } from "@tanstack/react-query"
import { getCustomerDistributorMappings } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useCustomerDistributorMappings(
  companyUuid: string,
  customerUuid: string | null | undefined
) {
  return useQuery({
    queryKey: customerKeys.distributorMappings(companyUuid, customerUuid ?? ""),
    queryFn: () =>
      getCustomerDistributorMappings(companyUuid, customerUuid as string),
    enabled: !!companyUuid && !!customerUuid,
  })
}
