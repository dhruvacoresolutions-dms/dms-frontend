/** Stored campaign lifecycle. `EXPIRED` is derived, never stored. */
export type CampaignStatus = "DRAFT" | "PUBLISHED" | "CANCELLED"

export type CampaignDestinationType = "NONE" | "SCREEN" | "EXTERNAL_LINK"

/** Campaign row as returned by every admin endpoint. */
export type Campaign = {
  uuid: string
  title: string
  shortDescription: string
  content: string
  bannerFileRef: string | null
  /** ISO-8601 with offset. */
  startAt: string
  /** ISO-8601 with offset; null means no end. */
  endAt: string | null
  destinationType: CampaignDestinationType
  destinationValue: string | null
  status: CampaignStatus
  /** True only when status is PUBLISHED and endAt has passed. */
  expired: boolean
  createdBy?: string
  createdAt?: string
  publishedBy?: string | null
  publishedAt?: string | null
  cancelledBy?: string | null
  cancelledAt?: string | null
}

export type CampaignListParams = {
  status?: CampaignStatus
  page?: number
  size?: number
}

/**
 * Create / update body. `endAt` may be omitted for an open-ended campaign;
 * `destinationValue` must be null for NONE, 1..1000 for SCREEN and an https
 * URL for EXTERNAL_LINK.
 */
export type CampaignRequest = {
  title: string
  shortDescription: string
  content: string
  bannerFileRef?: string | null
  startAt: string
  endAt?: string | null
  destinationType: CampaignDestinationType
  destinationValue?: string | null
}
