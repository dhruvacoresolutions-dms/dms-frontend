"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { removeCustomerDistributorMapping } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useRemoveCustomerDistributorMapping(
  companyUuid: string,
  customerUuid: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (distributorUuid: string) =>
      removeCustomerDistributorMapping(
        companyUuid,
        customerUuid,
        distributorUuid
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.distributorMappings(companyUuid, customerUuid),
      })
    },
  })
}
