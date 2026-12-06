"use client"

import { useQuery } from "@tanstack/react-query"
import { getCustomerImportJob } from "../api/customer.api"
import { customerKeys } from "../api/customer-keys"

export function useCustomerImportJob(
  companyUuid: string,
  jobUuid?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: customerKeys.importDetail(companyUuid, jobUuid ?? ""),
    queryFn: () => getCustomerImportJob(companyUuid, jobUuid as string),
    enabled: !!companyUuid && !!jobUuid && (options?.enabled ?? true),
  })
}
