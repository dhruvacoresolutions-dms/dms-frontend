"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateCampaign } from "../api/campaign.api"
import { campaignKeys } from "../api/campaign-keys"
import type { CampaignRequest } from "../api/campaign.types"

export function useUpdateCampaign(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      campaignUuid,
      input,
    }: {
      campaignUuid: string
      input: CampaignRequest
    }) => updateCampaign(campaignUuid, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: campaignKeys.lists(companyUuid),
      })
      queryClient.invalidateQueries({
        queryKey: campaignKeys.detail(companyUuid, variables.campaignUuid),
      })
    },
  })
}
