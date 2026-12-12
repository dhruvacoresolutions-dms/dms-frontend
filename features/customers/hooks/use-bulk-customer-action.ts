"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { bulkCustomerAction } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"
import type { BulkCustomerActionRequest } from "../api/customer.types"

export function useBulkCustomerAction(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BulkCustomerActionRequest) =>
      bulkCustomerAction(companyUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: customerKeys.all(companyUuid),
      })
    },
  })
}
