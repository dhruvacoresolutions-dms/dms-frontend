"use client"

import * as React from "react"
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { RouteGate } from "@/components/auth/RouteGate"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { toast } from "sonner"
import { useLeaveTypes } from "@/features/leave/hooks/use-leave-types"
import { useDeactivateLeaveType } from "@/features/leave/hooks/use-deactivate-leave-type"
import { useDeleteLeaveType } from "@/features/leave/hooks/use-delete-leave-type"
import { LeaveTypeFormDialog } from "@/features/leave/components/LeaveTypeFormDialog"
import type { LeaveType } from "@/features/leave/api/leave.types"

export default function LeaveTypesPage() {
  return (
    <RouteGate permission={PERMISSIONS.LEAVE.VIEW_ALL}>
      <LeaveTypesContent />
    </RouteGate>
  )
}

function LeaveTypesContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<LeaveType | null>(null)
  const [deactivateTarget, setDeactivateTarget] = React.useState<LeaveType | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LeaveType | null>(null)

  const { data: types = [], isLoading, error, refetch } = useLeaveTypes(companyUuid)
  const deactivateMutation = useDeactivateLeaveType(companyUuid)
  const deleteMutation = useDeleteLeaveType(companyUuid)

  const columns = React.useMemo<DataTableColumn<LeaveType>[]>(
    () => [
      {
        id: "code",
        header: "Code",
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.code}</span>
        ),
      },
      {
        id: "name",
        header: "Name",
        cell: ({ row }) => (
          <span className="font-medium">{row.original.name}</span>
        ),
      },
      {
        id: "paid",
        header: "Paid",
        cell: ({ row }) =>
          row.original.isPaid ? (
            <Badge variant="secondary">Paid</Badge>
          ) : (
            <Badge variant="outline">Unpaid</Badge>
          ),
      },
      {
        id: "quota",
        header: "Annual quota",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.annualQuotaDays} days
          </span>
        ),
      },
      {
        id: "options",
        header: "Options",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {[
              row.original.allowHalfDay ? "Half day" : null,
              row.original.requiresReason ? "Reason required" : null,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </span>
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
          const t = row.original
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="cursor-pointer"
                aria-label="Row actions"
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-44">
                <DropdownMenuGroup>
                  <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
                    <DropdownMenuItem
                      onClick={() => {
                        setEditing(t)
                        setDialogOpen(true)
                      }}
                    >
                      <Pencil className="mr-2 size-4" /> Edit
                    </DropdownMenuItem>
                  </PermissionGate>
                  {t.status === "ACTIVE" ? (
                    <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
                      <DropdownMenuItem onClick={() => setDeactivateTarget(t)}>
                        Deactivate
                      </DropdownMenuItem>
                    </PermissionGate>
                  ) : null}
                  <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleteTarget(t)}
                    >
                      <Trash2 className="mr-2 size-4" /> Delete
                    </DropdownMenuItem>
                  </PermissionGate>
                </DropdownMenuGroup>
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
        title="Leave types"
        description="Leave categories, annual quotas and application rules."
        action={
          <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="mr-2 size-4" /> New leave type
            </Button>
          </PermissionGate>
        }
      />

      <DataTable
        columns={columns}
        data={types}
        getRowId={(t) => t.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          title: "No leave types",
          description: "Create the first leave type to get started.",
          action: (
            <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
              <Button
                onClick={() => {
                  setEditing(null)
                  setDialogOpen(true)
                }}
              >
                <Plus className="mr-2 size-4" /> New leave type
              </Button>
            </PermissionGate>
          ),
        }}
      />

      <LeaveTypeFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
        companyUuid={companyUuid}
        leaveType={editing}
      />

      <ConfirmDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title="Deactivate this leave type?"
        description="Employees can no longer apply for this leave type."
        confirmLabel="Deactivate"
        variant="destructive"
        isLoading={deactivateMutation.isPending}
        onConfirm={() => {
          if (!deactivateTarget) return
          deactivateMutation.mutate(deactivateTarget.uuid, {
            onSuccess: () => {
              toast.success("Leave type deactivated")
              setDeactivateTarget(null)
            },
            onError: (err) =>
              toast.error(getApiErrorMessage(err, "Deactivate failed")),
          })
        }}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this leave type?"
        description="This permanently removes the leave type."
        confirmLabel="Delete"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return
          deleteMutation.mutate(deleteTarget.uuid, {
            onSuccess: () => {
              toast.success("Leave type deleted")
              setDeleteTarget(null)
            },
            onError: (err) =>
              toast.error(getApiErrorMessage(err, "Delete failed")),
          })
        }}
      />
    </div>
  )
}
