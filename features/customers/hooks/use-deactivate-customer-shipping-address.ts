"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deactivateCustomerShippingAddress } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useDeactivateCustomerShippingAddress(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (addressUuid: string) =>
      deactivateCustomerShippingAddress(companyUuid, customerUuid, addressUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.shippingAddresses(companyUuid, customerUuid),
      })
    },
  })
}
