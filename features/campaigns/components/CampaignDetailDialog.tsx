"use client"

import { format, parseISO } from "date-fns"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { StatusBadge } from "@/components/common/StatusBadge"
import type { Campaign } from "../api/campaign.types"

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy, hh:mm a")
}

function destinationLabel(campaign: Campaign): string {
  if (campaign.destinationType === "NONE") return "No destination"
  if (campaign.destinationType === "EXTERNAL_LINK")
    return campaign.destinationValue || "External link"
  return campaign.destinationValue || "App screen"
}

export function CampaignDetailDialog({
  open,
  onOpenChange,
  campaign,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: Campaign | null
}) {
  if (!campaign) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{campaign.title}</DialogTitle>
          <DialogDescription>{campaign.shortDescription}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={campaign.status} />
          {campaign.expired ? <StatusBadge status="EXPIRED" /> : null}
          <span className="text-xs text-muted-foreground">
            {campaign.destinationType === "EXTERNAL_LINK"
              ? "Opens a link"
              : campaign.destinationType === "SCREEN"
                ? "Opens an app screen"
                : "No destination"}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Starts</dt>
            <dd>{formatDateTime(campaign.startAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Ends</dt>
            <dd>{formatDateTime(campaign.endAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Created</dt>
            <dd>{formatDateTime(campaign.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Published</dt>
            <dd>{formatDateTime(campaign.publishedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Cancelled</dt>
            <dd>{formatDateTime(campaign.cancelledAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Destination</dt>
            <dd className="break-all">{destinationLabel(campaign)}</dd>
          </div>
        </dl>

        <div className="rounded-lg border p-4">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Content
          </p>
          <p className="text-sm whitespace-pre-wrap">{campaign.content}</p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
