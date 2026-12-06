"use client"

import { useQuery } from "@tanstack/react-query"
import { getCampaign } from "../api/campaign.api"
import { campaignKeys } from "../api/campaign-keys"

export function useCampaign(
  companyUuid: string,
  campaignUuid?: string | null,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: campaignKeys.detail(companyUuid, campaignUuid ?? ""),
    queryFn: () => getCampaign(campaignUuid as string),
    enabled: !!companyUuid && !!campaignUuid && (options?.enabled ?? true),
  })
}
