"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createCustomerShippingAddress } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"
import type { CustomerShippingAddressRequest } from "../api/customer.types"

export function useCreateCustomerShippingAddress(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerShippingAddressRequest) =>
      createCustomerShippingAddress(companyUuid, customerUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.shippingAddresses(companyUuid, customerUuid),
      })
    },
  })
}
