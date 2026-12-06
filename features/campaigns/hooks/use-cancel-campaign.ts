"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cancelCampaign } from "../api/campaign.api"
import { campaignKeys } from "../api/campaign-keys"

export function useCancelCampaign(companyUuid: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (campaignUuid: string) => cancelCampaign(campaignUuid),
    onSuccess: (_data, campaignUuid) => {
      queryClient.invalidateQueries({
        queryKey: campaignKeys.lists(companyUuid),
      })
      queryClient.invalidateQueries({
        queryKey: campaignKeys.detail(companyUuid, campaignUuid),
      })
    },
  })
}
