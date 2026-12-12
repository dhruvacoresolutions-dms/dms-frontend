"use client"

import * as React from "react"
import { format, parseISO } from "date-fns"
import { ClipboardCheck } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DateRangePicker } from "@/components/common/DateRangePicker"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RouteGate } from "@/components/auth/RouteGate"
import { PERMISSIONS } from "@/lib/permissions"
import { useCorrections } from "@/features/attendance/hooks/use-corrections"
import { CorrectionDetailDialog } from "@/features/attendance/components/CorrectionDetailDialog"
import type {
  AdminCorrection,
  CorrectionStatus,
} from "@/features/attendance/api/attendance.types"

const STATUS_OPTIONS: { value: "ALL" | CorrectionStatus; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REVOKED", label: "Revoked" },
]

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy, hh:mm a")
}

function formatDate(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy")
}

export default function AttendanceCorrectionsPage() {
  return (
    <RouteGate permission={PERMISSIONS.ATTENDANCE.CORRECTION_MANAGE}>
      <AttendanceCorrectionsContent />
    </RouteGate>
  )
}

function AttendanceCorrectionsContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [status, setStatus] = React.useState<"ALL" | CorrectionStatus>("ALL")
  const [range, setRange] = React.useState<{ from?: string; to?: string }>({})
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [selected, setSelected] = React.useState<AdminCorrection | null>(null)

  const { data, isLoading, error, refetch } = useCorrections(companyUuid, {
    status: status === "ALL" ? undefined : status,
    from: range.from,
    to: range.to,
    page,
    size,
  })

  const rows = data?.content ?? []

  const columns = React.useMemo<DataTableColumn<AdminCorrection>[]>(
    () => [
      {
        id: "employee",
        header: "Employee",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">
              {row.original.employee?.name ?? "Unknown employee"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.employee?.employeeCode ?? "—"}
            </p>
          </div>
        ),
      },
      {
        id: "code",
        header: "Business date",
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDate(row.original.businessDate)}
          </span>
        ),
      },
      {
        id: "requested",
        header: "Requested times",
        cell: ({ row }) => (
          <div className="text-sm">
            <span className="tabular-nums">
              In {formatDateTime(row.original.requestedCheckInAt)}
            </span>
            <br />
            <span className="text-muted-foreground tabular-nums">
              Out {formatDateTime(row.original.requestedCheckOutAt)}
            </span>
          </div>
        ),
      },
      {
        id: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <p className="max-w-xs min-w-0 truncate text-sm text-muted-foreground">
            {row.original.reason || "—"}
          </p>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "created",
        header: "Requested",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Attendance corrections"
        description="Punch-time correction requests from employees. Approve or reject with a reason."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => {
            if (!v) return
            setStatus(v as "ALL" | CorrectionStatus)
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

        <div className="w-full sm:w-72">
          <label htmlFor="correction-range" className="sr-only">
            Filter by business date
          </label>
          <DateRangePicker
            id="correction-range"
            value={range}
            onValueChange={(next) => {
              setRange(next)
              setPage(0)
            }}
            disableFuture
            placeholder="Filter by business date"
            className="w-full"
          />
        </div>

        {status !== "ALL" || range.from || range.to ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatus("ALL")
              setRange({})
              setPage(0)
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        onRowClick={(row) => setSelected(row)}
        empty={{
          icon: ClipboardCheck,
          title: "No correction requests",
          description: "Nothing needs a decision right now.",
        }}
        pagination={{
          page,
          totalPages: data?.totalPages ?? 0,
          totalElements: data?.totalElements,
          onPageChange: setPage,
          pageSize: size,
          onPageSizeChange: (s) => {
            setSize(s)
            setPage(0)
          },
        }}
      />

      <CorrectionDetailDialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
        companyUuid={companyUuid}
        correction={selected}
      />
    </div>
  )
}
