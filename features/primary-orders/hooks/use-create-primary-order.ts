"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createPrimaryOrder } from "../api/primary-order.api"
import { primaryOrderKeys } from "../api/primary-order-keys"
import type { CreatePrimaryOrderRequest } from "../api/primary-order.types"

export function useCreatePrimaryOrder(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePrimaryOrderRequest) => createPrimaryOrder(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: primaryOrderKeys.lists(companyUuid),
      })
    },
  })
}
