"use client"

import { useQuery } from "@tanstack/react-query"
import { listCustomerImportHistory } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useCustomerImportHistory(
  companyUuid: string,
  params?: { page?: number; size?: number },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: customerKeys.importList(companyUuid, params),
    queryFn: () => listCustomerImportHistory(companyUuid, params),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
