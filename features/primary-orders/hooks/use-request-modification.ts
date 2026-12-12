"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { requestModification } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { ModificationRequestInput } from "../api/primary-order.types"

export function useRequestModification(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderUuid,
      input,
    }: {
      orderUuid: string
      input: ModificationRequestInput
    }) => requestModification(orderUuid, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.all(companyUuid),
      })
    },
  })
}
