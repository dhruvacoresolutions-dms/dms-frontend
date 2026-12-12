"use client"

import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatDateTime } from "@/lib/format"
import { DistributorCombobox } from "@/features/distributors/components/DistributorCombobox"
import { useCustomerDistributorMappings } from "../hooks/use-customer-distributor-mappings"
import { useAddCustomerDistributorMapping } from "../hooks/use-add-customer-distributor-mapping"
import { useRemoveCustomerDistributorMapping } from "../hooks/use-remove-customer-distributor-mapping"
import type { CustomerDistributorMapping } from "../api/customer.types"

type Props = {
  companyUuid: string
  customerUuid: string
}

export function CustomerDistributorMappingsSection({
  companyUuid,
  customerUuid,
}: Props) {
  const [addOpen, setAddOpen] = React.useState(false)
  const [distributorUuid, setDistributorUuid] = React.useState<string | null>(
    null
  )
  const [removeTarget, setRemoveTarget] =
    React.useState<CustomerDistributorMapping | null>(null)

  const {
    data: mappings = [],
    isLoading,
    error,
    refetch,
  } = useCustomerDistributorMappings(companyUuid, customerUuid)
  const addMutation = useAddCustomerDistributorMapping(
    companyUuid,
    customerUuid
  )
  const removeMutation = useRemoveCustomerDistributorMapping(
    companyUuid,
    customerUuid
  )

  const mappedIds = React.useMemo(
    () =>
      mappings
        .filter((m) => m.status === "ACTIVE")
        .map((m) => m.distributorUuid),
    [mappings]
  )

  const columns = React.useMemo<DataTableColumn<CustomerDistributorMapping>[]>(
    () => [
      {
        id: "distributor",
        header: "Distributor",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">
              {row.original.distributorName}
            </p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {row.original.distributorCode}
            </p>
          </div>
        ),
      },
      {
        id: "distributorStatus",
        header: "Distributor status",
        cell: ({ row }) => (
          <StatusBadge status={row.original.distributorStatus} />
        ),
      },
      {
        id: "mappingStatus",
        header: "Mapping",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "createdAt",
        header: "Mapped on",
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap text-muted-foreground">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) =>
          row.original.status === "ACTIVE" ? (
            <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${row.original.distributorName}`}
                onClick={() => setRemoveTarget(row.original)}
              >
                <Trash2 className="size-4" />
              </Button>
            </PermissionGate>
          ) : null,
      },
    ],
    []
  )

  const handleAdd = () => {
    if (!distributorUuid) {
      toast.error("Select a distributor")
      return
    }
    addMutation.mutate(distributorUuid, {
      onSuccess: () => {
        toast.success("Distributor mapped")
        setAddOpen(false)
        setDistributorUuid(null)
      },
      onError: (err) => toast.error(getApiErrorMessage(err, "Mapping failed")),
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 size-4" /> Map distributor
          </Button>
        </PermissionGate>
      </div>

      <DataTable
        columns={columns}
        data={mappings}
        getRowId={(m) => m.mappingUuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          title: "No distributor mappings",
          description:
            "Mapped distributors scope this customer's SFA order suppliers.",
        }}
      />

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Map distributor</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>
                Distributor <span className="text-destructive">*</span>
              </Label>
              <DistributorCombobox
                companyUuid={companyUuid}
                value={distributorUuid}
                onValueChange={(v) => setDistributorUuid(v)}
                excludeIds={mappedIds}
                placeholder="Select distributor"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setAddOpen(false)}
                disabled={addMutation.isPending}
              >
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={addMutation.isPending}>
                {addMutation.isPending ? "Mapping..." : "Map distributor"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove this distributor mapping?"
        description={
          removeTarget
            ? `${removeTarget.distributorName} will be unmapped from this customer.`
            : ""
        }
        confirmLabel="Remove"
        variant="destructive"
        isLoading={removeMutation.isPending}
        onConfirm={() => {
          if (!removeTarget) return
          removeMutation.mutate(removeTarget.distributorUuid, {
            onSuccess: () => {
              toast.success("Distributor unmapped")
              setRemoveTarget(null)
            },
            onError: (err) =>
              toast.error(getApiErrorMessage(err, "Remove failed")),
          })
        }}
      />
    </div>
  )
}
