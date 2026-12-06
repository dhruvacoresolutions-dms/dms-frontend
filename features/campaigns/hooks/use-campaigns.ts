"use client"

import { useQuery } from "@tanstack/react-query"
import { getCampaigns } from "../api/campaign.api"
import { campaignKeys } from "../api/campaign-keys"
import type { CampaignListParams } from "../api/campaign.types"

export function useCampaigns(
  companyUuid: string,
  params?: CampaignListParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: campaignKeys.list(companyUuid, params),
    queryFn: () => getCampaigns(params),
    enabled: !!companyUuid && (options?.enabled ?? true),
  })
}
