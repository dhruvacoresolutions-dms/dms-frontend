import { apiClient } from "@/lib/api-client"
import type { ApiSuccessResponse } from "@/lib/api-client"
import type { PageResponse } from "@/features/companies/api/company.types"
import type {
  Campaign,
  CampaignListParams,
  CampaignRequest,
} from "./campaign.types"

/**
 * Admin campaign management. The tenant comes from the token — there is no
 * company path parameter — but `X-Company-Context` is still attached by the
 * shared client, so list keys stay company-scoped.
 */
const campaignsUrl = "/api/v1/campaigns"

export async function getCampaigns(params?: CampaignListParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<Campaign>>
  >(campaignsUrl, {
    params: {
      status: params?.status,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    },
  })
  return data.data
}

export async function getCampaign(campaignUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<Campaign>>(
    `${campaignsUrl}/${campaignUuid}`
  )
  return data.data
}

/** Returns a DRAFT campaign (HTTP 201). */
export async function createCampaign(input: CampaignRequest) {
  const { data } = await apiClient.post<ApiSuccessResponse<Campaign>>(
    campaignsUrl,
    input
  )
  return data.data
}

/** Replaces a DRAFT campaign; published campaigns are immutable. */
export async function updateCampaign(
  campaignUuid: string,
  input: CampaignRequest
) {
  const { data } = await apiClient.put<ApiSuccessResponse<Campaign>>(
    `${campaignsUrl}/${campaignUuid}`,
    input
  )
  return data.data
}

export async function publishCampaign(campaignUuid: string) {
  const { data } = await apiClient.post<ApiSuccessResponse<Campaign>>(
    `${campaignsUrl}/${campaignUuid}/publish`
  )
  return data.data
}

/** Soft close — there is no DELETE endpoint. */
export async function cancelCampaign(campaignUuid: string) {
  const { data } = await apiClient.post<ApiSuccessResponse<Campaign>>(
    `${campaignsUrl}/${campaignUuid}/cancel`
  )
  return data.data
}
