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
import { SupplierCombobox } from "@/features/suppliers/components/SupplierCombobox"
import { useDistributorSupplierMappings } from "../hooks/use-distributor-supplier-mappings"
import { useAddSupplierMapping } from "../hooks/use-add-supplier-mapping"
import { useRemoveSupplierMapping } from "../hooks/use-remove-supplier-mapping"
import type { SupplierMapping } from "../api/primary-order.types"

type Props = {
  companyUuid: string
  distributorUuid: string
}

export function DistributorSupplierMappingsSection({
  companyUuid,
  distributorUuid,
}: Props) {
  const [addOpen, setAddOpen] = React.useState(false)
  const [supplierUuid, setSupplierUuid] = React.useState<string | null>(null)
  const [removeTarget, setRemoveTarget] =
    React.useState<SupplierMapping | null>(null)

  const {
    data: mappings = [],
    isLoading,
    error,
    refetch,
  } = useDistributorSupplierMappings(companyUuid, distributorUuid)
  const addMutation = useAddSupplierMapping(companyUuid)
  const removeMutation = useRemoveSupplierMapping(companyUuid)

  const mappedIds = React.useMemo(
    () =>
      mappings.filter((m) => m.status === "ACTIVE").map((m) => m.supplierUuid),
    [mappings]
  )

  const columns = React.useMemo<DataTableColumn<SupplierMapping>[]>(
    () => [
      {
        id: "supplier",
        header: "Supplier",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.supplierName}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {row.original.supplierCode}
            </p>
          </div>
        ),
      },
      {
        id: "supplierStatus",
        header: "Supplier status",
        cell: ({ row }) => <StatusBadge status={row.original.supplierStatus} />,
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
            <PermissionGate permission={PERMISSIONS.SUPPLIER_MAPPING.MANAGE}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${row.original.supplierName}`}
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
    if (!supplierUuid) {
      toast.error("Select a supplier")
      return
    }
    addMutation.mutate(
      { distributorUuid, supplierUuid },
      {
        onSuccess: () => {
          toast.success("Supplier mapped")
          setAddOpen(false)
          setSupplierUuid(null)
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Mapping failed")),
      }
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <PermissionGate permission={PERMISSIONS.SUPPLIER_MAPPING.MANAGE}>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 size-4" /> Map supplier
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
          title: "No supplier mappings",
          description: "Map suppliers this distributor can buy from.",
        }}
      />

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Map supplier</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>
                Supplier <span className="text-destructive">*</span>
              </Label>
              <SupplierCombobox
                companyUuid={companyUuid}
                value={supplierUuid}
                onValueChange={(v) => setSupplierUuid(v)}
                excludeIds={mappedIds}
                placeholder="Select supplier"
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
                {addMutation.isPending ? "Mapping..." : "Map supplier"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove this supplier mapping?"
        description={
          removeTarget
            ? `${removeTarget.supplierName} will no longer be orderable for this distributor.`
            : ""
        }
        confirmLabel="Remove"
        variant="destructive"
        isLoading={removeMutation.isPending}
        onConfirm={() => {
          if (!removeTarget) return
          removeMutation.mutate(
            {
              distributorUuid,
              supplierUuid: removeTarget.supplierUuid,
            },
            {
              onSuccess: () => {
                toast.success("Supplier unmapped")
                setRemoveTarget(null)
              },
              onError: (err) =>
                toast.error(getApiErrorMessage(err, "Remove failed")),
            }
          )
        }}
      />
    </div>
  )
}
