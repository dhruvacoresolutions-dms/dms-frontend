"use client"

import { useMemo, useState } from "react"
import { format, parseISO } from "date-fns"
import { Ban, Eye, Pencil, Plus, Send, MoreHorizontal } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { StatusBadge } from "@/components/common/StatusBadge"
import { PageHeader } from "@/components/common/PageHeader"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { RouteGate } from "@/components/auth/RouteGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { toast } from "sonner"
import { useCampaigns } from "@/features/campaigns/hooks/use-campaigns"
import { usePublishCampaign } from "@/features/campaigns/hooks/use-publish-campaign"
import { useCancelCampaign } from "@/features/campaigns/hooks/use-cancel-campaign"
import { CampaignFormDialog } from "@/features/campaigns/components/CampaignFormDialog"
import { CampaignDetailDialog } from "@/features/campaigns/components/CampaignDetailDialog"
import type {
  Campaign,
  CampaignStatus,
} from "@/features/campaigns/api/campaign.types"

const STATUS_OPTIONS: {
  value: "ALL" | CampaignStatus
  label: string
}[] = [
  { value: "ALL", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "CANCELLED", label: "Cancelled" },
]

function formatDate(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy")
}

export default function CampaignsPage() {
  return (
    <RouteGate permission={PERMISSIONS.CAMPAIGN.MANAGE}>
      <CampaignsContent />
    </RouteGate>
  )
}

function CampaignsContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [status, setStatus] = useState<"ALL" | CampaignStatus>("ALL")
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Campaign | null>(null)
  const [viewing, setViewing] = useState<Campaign | null>(null)
  const [publishTarget, setPublishTarget] = useState<Campaign | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Campaign | null>(null)

  const { data, isLoading, error, refetch } = useCampaigns(companyUuid, {
    status: status === "ALL" ? undefined : status,
    page,
    size,
  })
  const publishMutation = usePublishCampaign(companyUuid)
  const cancelMutation = useCancelCampaign(companyUuid)

  const campaigns = data?.content ?? []
  const totalPages = data?.totalPages ?? 0

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (campaign: Campaign) => {
    setEditing(campaign)
    setFormOpen(true)
  }

  const handlePublish = () => {
    if (!publishTarget) return
    publishMutation.mutate(publishTarget.uuid, {
      onSuccess: () => {
        toast.success("Campaign published")
        setPublishTarget(null)
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Publish failed"))
      },
    })
  }

  const handleCancel = () => {
    if (!cancelTarget) return
    cancelMutation.mutate(cancelTarget.uuid, {
      onSuccess: () => {
        toast.success("Campaign cancelled")
        setCancelTarget(null)
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Cancel failed"))
      },
    })
  }

  const columns = useMemo<DataTableColumn<Campaign>[]>(
    () => [
      {
        id: "campaign",
        header: "Campaign",
        cell: ({ row }) => (
          <div className="max-w-md min-w-0">
            <p className="truncate font-medium">{row.original.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.shortDescription}
            </p>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            <StatusBadge status={row.original.status} />
            {row.original.expired ? <StatusBadge status="EXPIRED" /> : null}
          </div>
        ),
      },
      {
        id: "schedule",
        header: "Schedule",
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDate(row.original.startAt)}
            <span className="text-muted-foreground"> → </span>
            {row.original.endAt ? formatDate(row.original.endAt) : "No end"}
          </span>
        ),
      },
      {
        id: "destination",
        header: "Opens",
        cell: ({ row }) => {
          const c = row.original
          const label =
            c.destinationType === "NONE"
              ? "Nothing"
              : c.destinationType === "SCREEN"
                ? "App screen"
                : "External link"
          return <span className="text-sm">{label}</span>
        },
      },
      {
        id: "created",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const c = row.original
          const isDraft = c.status === "DRAFT"
          const isPublished = c.status === "PUBLISHED"
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="cursor-pointer"
                aria-label="Row actions"
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-44">
                <DropdownMenuItem onClick={() => setViewing(c)}>
                  <Eye className="mr-2 size-4" /> View
                </DropdownMenuItem>
                <PermissionGate permission={PERMISSIONS.CAMPAIGN.MANAGE}>
                  <DropdownMenuItem
                    disabled={!isDraft}
                    title={
                      isDraft ? undefined : "Only draft campaigns can be edited"
                    }
                    onClick={() => openEdit(c)}
                  >
                    <Pencil className="mr-2 size-4" /> Edit
                  </DropdownMenuItem>
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.CAMPAIGN.MANAGE}>
                  <DropdownMenuItem
                    disabled={!isDraft}
                    title={isDraft ? undefined : "Only draft campaigns publish"}
                    onClick={() => setPublishTarget(c)}
                  >
                    <Send className="mr-2 size-4" /> Publish
                  </DropdownMenuItem>
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.CAMPAIGN.MANAGE}>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={!isPublished}
                    title={
                      isPublished
                        ? undefined
                        : "Only published campaigns can be cancelled"
                    }
                    onClick={() => setCancelTarget(c)}
                  >
                    <Ban className="mr-2 size-4" /> Cancel
                  </DropdownMenuItem>
                </PermissionGate>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Campaigns"
        description="Announcements shown in the SFA feed. Drafts stay invisible until published."
        action={
          <PermissionGate permission={PERMISSIONS.CAMPAIGN.MANAGE}>
            <Button onClick={openCreate}>
              <Plus className="mr-2 size-4" /> Create Campaign
            </Button>
          </PermissionGate>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          items={STATUS_OPTIONS}
          value={status}
          onValueChange={(v) => {
            if (!v) return
            setStatus(v as "ALL" | CampaignStatus)
            setPage(0)
          }}
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="w-full sm:w-40"
          >
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent className="p-2">
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={campaigns}
        getRowId={(row) => row.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          title: "No campaigns yet",
          description: "Create a draft campaign to reach your field team.",
        }}
        pagination={{
          page,
          totalPages,
          onPageChange: setPage,
          pageSize: size,
          onPageSizeChange: (s) => {
            setSize(s)
            setPage(0)
          },
        }}
      />

      <CampaignFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        companyUuid={companyUuid}
        campaign={editing}
      />
      <CampaignDetailDialog
        open={!!viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null)
        }}
        campaign={viewing}
      />
      <ConfirmDialog
        open={!!publishTarget}
        onOpenChange={(open) => {
          if (!open) setPublishTarget(null)
        }}
        title="Publish this campaign?"
        description={`“${publishTarget?.title ?? ""}” becomes visible to every eligible employee and can no longer be edited.`}
        confirmLabel="Publish"
        isLoading={publishMutation.isPending}
        onConfirm={handlePublish}
      />
      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null)
        }}
        title="Cancel this campaign?"
        description={`“${cancelTarget?.title ?? ""}” closes early and stays in the list as history. This cannot be undone.`}
        confirmLabel="Cancel campaign"
        variant="destructive"
        isLoading={cancelMutation.isPending}
        onConfirm={handleCancel}
      />
    </div>
  )
}
