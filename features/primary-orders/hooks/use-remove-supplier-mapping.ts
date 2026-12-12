"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { removeSupplierMapping } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"

export function useRemoveSupplierMapping(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      distributorUuid,
      supplierUuid,
    }: {
      distributorUuid: string
      supplierUuid: string
    }) => removeSupplierMapping(companyUuid, distributorUuid, supplierUuid),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.supplierMappings(
          companyUuid,
          variables.distributorUuid
        ),
      })
    },
  })
}
