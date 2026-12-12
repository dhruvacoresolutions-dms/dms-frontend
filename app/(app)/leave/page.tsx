"use client"

import * as React from "react"
import { CalendarOff, Download } from "lucide-react"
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
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { downloadBlob } from "@/lib/file-download"
import { formatDate } from "@/lib/format"
import { toast } from "sonner"
import { useLeaveRequests } from "@/features/leave/hooks/use-leave-requests"
import { exportLeaveRequests } from "@/features/leave/api/leave.api"
import { LeaveTypeCombobox } from "@/features/leave/components/LeaveTypeCombobox"
import { LeaveRequestDetailDialog } from "@/features/leave/components/LeaveRequestDetailDialog"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { GeographyCombobox } from "@/features/geographies/components/GeographyCombobox"
import type {
  AdminLeaveRequest,
  LeaveRequestListParams,
  LeaveStatus,
} from "@/features/leave/api/leave.types"

const STATUS_OPTIONS: { value: "ALL" | LeaveStatus; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
]

export default function LeaveRequestsPage() {
  return (
    <RouteGate permission={PERMISSIONS.LEAVE.VIEW_ALL}>
      <LeaveRequestsContent />
    </RouteGate>
  )
}

function LeaveRequestsContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [status, setStatus] = React.useState<"ALL" | LeaveStatus>("ALL")
  const [employeeUuid, setEmployeeUuid] = React.useState<string | null>(null)
  const [leaveTypeUuid, setLeaveTypeUuid] = React.useState<string | null>(null)
  const [geographyUuid, setGeographyUuid] = React.useState<string | null>(null)
  const [beatUuid, setBeatUuid] = React.useState<string | null>(null)
  const [range, setRange] = React.useState<{ from?: string; to?: string }>({})
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [selected, setSelected] = React.useState<AdminLeaveRequest | null>(null)
  const [exporting, setExporting] = React.useState(false)

  const params: LeaveRequestListParams = {
    status: status === "ALL" ? undefined : status,
    employeeUuid: employeeUuid ?? undefined,
    leaveTypeUuid: leaveTypeUuid ?? undefined,
    geographyUuid: geographyUuid ?? undefined,
    beatUuid: beatUuid ?? undefined,
    from: range.from,
    to: range.to,
    page,
    size,
  }

  const { data, isLoading, error, refetch } = useLeaveRequests(companyUuid, params)

  const hasFilters =
    status !== "ALL" ||
    !!employeeUuid ||
    !!leaveTypeUuid ||
    !!geographyUuid ||
    !!beatUuid ||
    !!range.from ||
    !!range.to

  const clearFilters = () => {
    setStatus("ALL")
    setEmployeeUuid(null)
    setLeaveTypeUuid(null)
    setGeographyUuid(null)
    setBeatUuid(null)
    setRange({})
    setPage(0)
  }

  const handleExport = async () => {
    if (exporting) return
    try {
      setExporting(true)
      const blob = await exportLeaveRequests(params)
      downloadBlob(blob, "leave-requests.csv")
      toast.success("Leave requests exported")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Export failed"))
    } finally {
      setExporting(false)
    }
  }

  const columns = React.useMemo<DataTableColumn<AdminLeaveRequest>[]>(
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
        id: "type",
        header: "Leave type",
        cell: ({ row }) => (
          <span className="text-sm">{row.original.leaveType.name}</span>
        ),
      },
      {
        id: "period",
        header: "Period",
        cell: ({ row }) => (
          <span className="text-sm whitespace-nowrap">
            {formatDate(row.original.fromDate)} → {formatDate(row.original.toDate)}
            {row.original.halfDay ? (
              <span className="text-muted-foreground">
                {" "}
                · {row.original.halfDaySession === "SECOND_HALF" ? "2nd half" : "1st half"}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: "days",
        header: "Days",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">{row.original.days}</span>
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
        id: "reviewed",
        header: "Reviewed by",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.reviewedByName ?? "—"}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Leave requests"
        description="All employees' leave applications. Approve or reject pending requests."
        action={
          <PermissionGate permission={PERMISSIONS.LEAVE.VIEW_ALL}>
            <Button variant="outline" onClick={handleExport} disabled={exporting}>
              <Download className="mr-2 size-4" />
              {exporting ? "Exporting..." : "Export"}
            </Button>
          </PermissionGate>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(v) => {
            if (!v) return
            setStatus(v as "ALL" | LeaveStatus)
            setPage(0)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-40">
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

        <div className="w-full sm:w-52">
          <EmployeeCombobox
            companyUuid={companyUuid}
            value={employeeUuid}
            onValueChange={(v) => {
              setEmployeeUuid(v)
              setPage(0)
            }}
            placeholder="Any employee"
            size={100}
          />
        </div>
        <div className="w-full sm:w-52">
          <LeaveTypeCombobox
            companyUuid={companyUuid}
            value={leaveTypeUuid}
            onValueChange={(v) => {
              setLeaveTypeUuid(v)
              setPage(0)
            }}
            placeholder="Any leave type"
          />
        </div>
        <div className="w-full sm:w-52">
          <GeographyCombobox
            companyUuid={companyUuid}
            value={geographyUuid}
            onValueChange={(v) => {
              setGeographyUuid(v)
              setPage(0)
            }}
            placeholder="Any geography"
            size={100}
          />
        </div>
        <div className="w-full sm:w-48">
          <GeographyCombobox
            companyUuid={companyUuid}
            value={beatUuid}
            onValueChange={(v) => {
              setBeatUuid(v)
              setPage(0)
            }}
            placeholder="Any beat"
            types={["BEAT"]}
            size={100}
          />
        </div>

        <div className="w-full sm:w-72">
          <label htmlFor="leave-range" className="sr-only">
            Filter by leave dates
          </label>
          <DateRangePicker
            id="leave-range"
            value={range}
            onValueChange={(next) => {
              setRange(next)
              setPage(0)
            }}
            placeholder="Filter by leave dates"
            className="w-full"
          />
        </div>

        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear
          </Button>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        data={data?.content ?? []}
        getRowId={(row) => row.uuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        onRowClick={(row) => setSelected(row)}
        empty={{
          icon: CalendarOff,
          title: "No leave requests",
          description: hasFilters
            ? "Try a different filter."
            : "Leave requests will appear here.",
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

      <LeaveRequestDetailDialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
        companyUuid={companyUuid}
        request={selected}
      />
    </div>
  )
}
