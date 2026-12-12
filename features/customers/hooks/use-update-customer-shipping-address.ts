"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateCustomerShippingAddress } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"
import type { CustomerShippingAddressRequest } from "../api/customer.types"

export function useUpdateCustomerShippingAddress(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      addressUuid,
      input,
    }: {
      addressUuid: string
      input: CustomerShippingAddressRequest
    }) =>
      updateCustomerShippingAddress(
        companyUuid,
        customerUuid,
        addressUuid,
        input
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.shippingAddresses(companyUuid, customerUuid),
      })
    },
  })
}
