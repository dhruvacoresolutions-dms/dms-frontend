"use client"

import { useQuery } from "@tanstack/react-query"
import { getCustomerShippingAddresses } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"
import type { CustomerShippingAddressStatus } from "../api/customer.types"

export function useCustomerShippingAddresses(
  companyUuid: string,
  customerUuid: string | null | undefined,
  status?: CustomerShippingAddressStatus
) {
  return useQuery({
    queryKey: customerKeys.shippingAddresses(
      companyUuid,
      customerUuid ?? "",
      status
    ),
    queryFn: () =>
      getCustomerShippingAddresses(companyUuid, customerUuid as string, status),
    enabled: !!companyUuid && !!customerUuid,
  })
}
