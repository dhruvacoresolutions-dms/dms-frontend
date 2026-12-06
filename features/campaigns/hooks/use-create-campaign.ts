"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createCampaign } from "../api/campaign.api"
import { campaignKeys } from "../api/campaign-keys"
import type { CampaignRequest } from "../api/campaign.types"

export function useCreateCampaign(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CampaignRequest) => createCampaign(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: campaignKeys.lists(companyUuid) })
    },
  })
}
