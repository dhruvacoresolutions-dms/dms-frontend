"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { setDefaultCustomerShippingAddress } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useSetDefaultCustomerShippingAddress(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (addressUuid: string) =>
      setDefaultCustomerShippingAddress(companyUuid, customerUuid, addressUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.shippingAddresses(companyUuid, customerUuid),
      })
    },
  })
}
