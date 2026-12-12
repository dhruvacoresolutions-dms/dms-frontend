"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { addCustomerDistributorMapping } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useAddCustomerDistributorMapping(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (distributorUuid: string) =>
      addCustomerDistributorMapping(companyUuid, customerUuid, distributorUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.distributorMappings(companyUuid, customerUuid),
      })
    },
  })
}
