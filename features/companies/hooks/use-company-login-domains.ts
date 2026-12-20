"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getCompanyLoginDomains,
  addCompanyLoginDomain,
  setPrimaryCompanyLoginDomain,
  setCompanyLoginDomainStatus,
} from "../api/company.api"
import { companyKeys } from "../api/company-keys"
import type { CreateTenantDomainRequest } from "../api/company.types"

export function useCompanyLoginDomains(companyUuid: string) {
  return useQuery({
    queryKey: companyKeys.loginDomains(companyUuid),
    queryFn: () => getCompanyLoginDomains(companyUuid),
    enabled: !!companyUuid,
  })
}

export function useAddCompanyLoginDomain(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateTenantDomainRequest) =>
      addCompanyLoginDomain(companyUuid, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companyKeys.loginDomains(companyUuid),
      })
    },
  })
}

export function useSetPrimaryCompanyLoginDomain(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (domainUuid: string) =>
      setPrimaryCompanyLoginDomain(companyUuid, domainUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companyKeys.loginDomains(companyUuid),
      })
    },
  })
}

export function useSetCompanyLoginDomainStatus(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      domainUuid,
      active,
    }: {
      domainUuid: string
      active: boolean
    }) => setCompanyLoginDomainStatus(companyUuid, domainUuid, active),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: companyKeys.loginDomains(companyUuid),
      })
    },
  })
}
