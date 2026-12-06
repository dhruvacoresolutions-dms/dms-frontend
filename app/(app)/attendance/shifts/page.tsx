"use client"

import * as React from "react"
import { CalendarRange, Pencil, Plus, PowerOff, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RowActionsMenu } from "@/components/common/RowActionsMenu"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { RouteGate } from "@/components/auth/RouteGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useShifts } from "@/features/attendance/hooks/use-shifts"
import { useDeactivateShift } from "@/features/attendance/hooks/use-deactivate-shift"
import { ShiftFormDialog } from "@/features/attendance/components/ShiftFormDialog"
import { AssignShiftDialog } from "@/features/attendance/components/AssignShiftDialog"
import type { Shift } from "@/features/attendance/api/attendance.types"

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE"

function hhmm(value: string): string {
  return value.length >= 5 ? value.slice(0, 5) : value
}

export default function AttendanceShiftsPage() {
  return (
    <RouteGate permission={PERMISSIONS.ATTENDANCE.SHIFT_VIEW}>
      <AttendanceShiftsContent />
    </RouteGate>
  )
}

function AttendanceShiftsContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [status, setStatus] = React.useState<StatusFilter>("ALL")
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Shift | null>(null)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [deactivating, setDeactivating] = React.useState<Shift | null>(null)

  const { data, isLoading, error, refetch } = useShifts(companyUuid)
  const deactivateMutation = useDeactivateShift(companyUuid)

  const rows = React.useMemo(() => {
    const all = data ?? []
    if (status === "ALL") return all
    return all.filter((s) => (status === "ACTIVE" ? s.active : !s.active))
  }, [data, status])

  const handleDeactivate = () => {
    if (!deactivating) return
    deactivateMutation.mutate(deactivating.uuid, {
      onSuccess: () => {
        toast.success(`“${deactivating.name}” deactivated`)
        setDeactivating(null)
      },
      onError: (err) => {
        toast.error(
          getApiErrorMessage(
            err,
            "Shift still has current or future assignments"
          )
        )
        setDeactivating(null)
      },
    })
  }

  const columns = React.useMemo<DataTableColumn<Shift>[]>(
    () => [
      {
        id: "name",
        header: "Shift",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {hhmm(row.original.startTime)} – {hhmm(row.original.endTime)}
            </p>
          </div>
        ),
      },
      {
        id: "grace",
        header: "Grace period",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.gracePeriodMinutes} min
          </span>
        ),
      },
      {
        id: "full",
        header: "Full day",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.fullDayHours} h
          </span>
        ),
      },
      {
        id: "half",
        header: "Half day",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.halfDayHours} h
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.active ? "ACTIVE" : "INACTIVE"}
            label={row.original.active ? "active" : "inactive"}
          />
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <PermissionGate permission={PERMISSIONS.ATTENDANCE.SHIFT_MANAGE}>
            <RowActionsMenu
              items={[
                {
                  key: "edit",
                  label: "Edit",
                  icon: Pencil,
                  onClick: () => {
                    setEditing(row.original)
                    setFormOpen(true)
                  },
                },
                {
                  key: "deactivate",
                  label: "Deactivate",
                  icon: PowerOff,
                  variant: "destructive",
                  onClick: () => setDeactivating(row.original),
                },
              ]}
            />
          </PermissionGate>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Attendance shifts"
        description="Shift definitions and per-employee assignments."
        action={
          <div className="flex items-center gap-2">
            <PermissionGate permission={PERMISSIONS.ATTENDANCE.SHIFT_MANAGE}>
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null)
                  setAssignOpen(true)
                }}
              >
                <UserPlus className="mr-2 size-4" /> Assign shift
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.ATTENDANCE.SHIFT_MANAGE}>
              <Button
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="mr-2 size-4" /> Create Shift
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => {
            if (!v) return
            setStatus(v as StatusFilter)
          }}
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="w-full sm:w-40"
          >
            <SelectValue placeholder="All shifts" />
          </SelectTrigger>
          <SelectContent className="p-2">
            <SelectItem value="ALL">All shifts</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={{
          icon: CalendarRange,
          title: "No shifts yet",
          description:
            "Create a shift to start recording attendance against fixed hours.",
        }}
      />

      <ShiftFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        companyUuid={companyUuid}
        shift={editing}
      />
      <AssignShiftDialog open={assignOpen} onOpenChange={setAssignOpen} />
      <ConfirmDialog
        open={!!deactivating}
        onOpenChange={(open) => {
          if (!open) setDeactivating(null)
        }}
        title="Deactivate this shift?"
        description={`“${deactivating?.name ?? ""}” stops being offered for new assignments. Shifts with current or future assignments cannot be deactivated.`}
        confirmLabel="Deactivate"
        variant="destructive"
        isLoading={deactivateMutation.isPending}
        onConfirm={handleDeactivate}
      />
    </div>
  )
}
