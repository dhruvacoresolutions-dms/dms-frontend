"use client"

import * as React from "react"
import { MoreHorizontal, Pencil, Plus, Star, Ban } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useCustomerShippingAddresses } from "../hooks/use-customer-shipping-addresses"
import { useDeactivateCustomerShippingAddress } from "../hooks/use-deactivate-customer-shipping-address"
import { useSetDefaultCustomerShippingAddress } from "../hooks/use-set-default-customer-shipping-address"
import { CustomerShippingAddressDialog } from "./CustomerShippingAddressDialog"
import type {
  CustomerShippingAddress,
  CustomerShippingAddressStatus,
} from "../api/customer.types"

type Props = {
  companyUuid: string
  customerUuid: string
}

export function CustomerShippingAddressesSection({
  companyUuid,
  customerUuid,
}: Props) {
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | CustomerShippingAddressStatus
  >("ALL")
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<CustomerShippingAddress | null>(
    null
  )
  const [deactivateTarget, setDeactivateTarget] =
    React.useState<CustomerShippingAddress | null>(null)

  const {
    data: addresses = [],
    isLoading,
    error,
    refetch,
  } = useCustomerShippingAddresses(
    companyUuid,
    customerUuid,
    statusFilter === "ALL" ? undefined : statusFilter
  )
  const deactivateMutation = useDeactivateCustomerShippingAddress(
    companyUuid,
    customerUuid
  )
  const setDefaultMutation = useSetDefaultCustomerShippingAddress(
    companyUuid,
    customerUuid
  )

  const columns = React.useMemo<DataTableColumn<CustomerShippingAddress>[]>(
    () => [
      {
        id: "label",
        header: "Label",
        cell: ({ row }) => (
          <span className="flex items-center gap-2 font-medium">
            {row.original.label}
            {row.original.isDefault ? (
              <Badge variant="secondary">Default</Badge>
            ) : null}
          </span>
        ),
      },
      {
        id: "address",
        header: "Address",
        cell: ({ row }) => {
          const a = row.original
          const parts = [
            a.addressLine1,
            a.addressLine2,
            a.city,
            a.state,
            a.pincode,
          ]
            .filter(Boolean)
            .join(", ")
          return (
            <span className="text-sm text-muted-foreground">
              {parts || "—"}
            </span>
          )
        },
      },
      {
        id: "coordinates",
        header: "Coordinates",
        cell: ({ row }) =>
          row.original.latitude != null && row.original.longitude != null ? (
            <span className="text-sm tabular-nums">
              {row.original.latitude}, {row.original.longitude}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const a = row.original
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="cursor-pointer"
                aria-label="Row actions"
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-48">
                <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
                  <DropdownMenuItem
                    disabled={a.status !== "ACTIVE"}
                    onClick={() => {
                      setEditing(a)
                      setDialogOpen(true)
                    }}
                  >
                    <Pencil className="mr-2 size-4" /> Edit
                  </DropdownMenuItem>
                </PermissionGate>
                <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
                  <DropdownMenuItem
                    disabled={a.status !== "ACTIVE" || a.isDefault}
                    title={
                      a.isDefault ? "Already the default address." : undefined
                    }
                    onClick={() =>
                      setDefaultMutation.mutate(a.uuid, {
                        onSuccess: () =>
                          toast.success("Default address updated"),
                        onError: (err) =>
                          toast.error(
                            getApiErrorMessage(err, "Set default failed")
                          ),
                      })
                    }
                  >
                    <Star className="mr-2 size-4" /> Set as default
                  </DropdownMenuItem>
                </PermissionGate>
                {a.status === "ACTIVE" ? (
                  <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeactivateTarget(a)}
                    >
                      <Ban className="mr-2 size-4" /> Deactivate
                    </DropdownMenuItem>
                  </PermissionGate>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [setDefaultMutation]
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            if (!v) return
            setStatusFilter(v as "ALL" | CustomerShippingAddressStatus)
          }}
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="w-full sm:w-40"
          >
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent className="p-2">
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto">
          <PermissionGate permission={PERMISSIONS.CUSTOMER.UPDATE}>
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="mr-2 size-4" /> Add address
            </Button>
          </PermissionGate>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={addresses}
        getRowId={(a) => a.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          title: "No shipping addresses",
          description: "Add the customer's delivery addresses.",
        }}
      />

      <CustomerShippingAddressDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
        companyUuid={companyUuid}
        customerUuid={customerUuid}
        address={editing}
      />

      <ConfirmDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title="Deactivate this address?"
        description="It will no longer be available for orders."
        confirmLabel="Deactivate"
        variant="destructive"
        isLoading={deactivateMutation.isPending}
        onConfirm={() => {
          if (!deactivateTarget) return
          deactivateMutation.mutate(deactivateTarget.uuid, {
            onSuccess: () => {
              toast.success("Shipping address deactivated")
              setDeactivateTarget(null)
            },
            onError: (err) =>
              toast.error(getApiErrorMessage(err, "Deactivate failed")),
          })
        }}
      />
    </div>
  )
}
