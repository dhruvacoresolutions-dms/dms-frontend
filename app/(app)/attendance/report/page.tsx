"use client"

import * as React from "react"
import { differenceInCalendarDays } from "date-fns"
import { Download, BarChart3, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { DateRangePicker } from "@/components/common/DateRangePicker"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { RouteGate } from "@/components/auth/RouteGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { downloadBlob } from "@/lib/file-download"
import { useAttendanceReport } from "@/features/attendance/hooks/use-attendance-report"
import { AttendanceFilters } from "@/features/attendance/components/AttendanceFilters"
import type { AttendanceFilterValues } from "@/features/attendance/components/AttendanceFilters"
import { exportAttendanceReport } from "@/features/attendance/api/attendance.api"
import type { ReportRow } from "@/features/attendance/api/attendance.types"

/** The backend rejects ranges longer than 93 inclusive days. */
const MAX_RANGE_DAYS = 93

const READ_PERMISSIONS = [
  PERMISSIONS.ATTENDANCE.ADMIN_VIEW,
  PERMISSIONS.ATTENDANCE.TEAM_VIEW,
]

function defaultRange(): { from?: string; to?: string } {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 30)
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`
  return { from: iso(from), to: iso(to) }
}

function hours(value?: number | null): string {
  if (value != null) return `${Number(value).toFixed(2)} h`
  return "—"
}

export default function AttendanceReportPage() {
  return (
    <RouteGate permissions={READ_PERMISSIONS} require="any">
      <AttendanceReportContent />
    </RouteGate>
  )
}

function AttendanceReportContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [range, setRange] = React.useState<{ from?: string; to?: string }>(
    defaultRange
  )
  const [filters, setFilters] = React.useState<AttendanceFilterValues>({})
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [exporting, setExporting] = React.useState(false)

  const rangeError = React.useMemo(() => {
    if (!range.from || !range.to) return null
    const days = differenceInCalendarDays(
      new Date(range.to),
      new Date(range.from)
    )
    if (days < 0) return "Start date must be on or before the end date."
    if (days + 1 > MAX_RANGE_DAYS)
      return `Range is capped at ${MAX_RANGE_DAYS} days (${days + 1} selected).`
    return null
  }, [range])

  const params = {
    from: range.from,
    to: range.to,
    name: filters.search || undefined,
    employeeCode: filters.employeeCode || undefined,
    designationUuid: filters.designationUuid,
    departmentUuid: filters.departmentUuid,
    reportingManagerUuid: filters.reportingManagerUuid,
    territoryUuid: filters.territoryUuid,
    geographyUuid: filters.geographyUuid,
    beatUuid: filters.beatUuid,
    page,
    size,
  }

  const { data, isLoading, error, refetch } = useAttendanceReport(
    companyUuid,
    params,
    { enabled: !rangeError }
  )

  const rows = data?.content ?? []

  const handleExport = async () => {
    if (exporting) return
    try {
      setExporting(true)
      const blob = await exportAttendanceReport(params)
      downloadBlob(
        blob,
        `attendance-report_${range.from ?? "start"}_${range.to ?? "end"}.csv`
      )
      toast.success("Attendance report exported")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Export failed"))
    } finally {
      setExporting(false)
    }
  }

  const columns = React.useMemo<DataTableColumn<ReportRow>[]>(
    () => [
      {
        id: "employee",
        header: "Employee",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.employee.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.employee.employeeCode}
              {row.original.employee.designation
                ? ` · ${row.original.employee.designation}`
                : ""}
            </p>
          </div>
        ),
      },
      {
        id: "present",
        header: "Present",
        enableSorting: true,
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.presentDays}</span>
        ),
      },
      {
        id: "absent",
        header: "Absent",
        enableSorting: true,
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.absentDays}</span>
        ),
      },
      {
        id: "late",
        header: "Late",
        enableSorting: true,
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.lateCount}</span>
        ),
      },
      {
        id: "halfday",
        header: "Half days",
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.halfDays}</span>
        ),
      },
      {
        id: "missing",
        header: "Missing punch",
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.missingPunchCount}</span>
        ),
      },
      {
        id: "worked",
        header: "Total worked",
        enableSorting: true,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {hours(row.original.totalWorkingHours)}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Attendance report"
        description="Per-employee totals for a date range. Ranges are capped at 93 days."
        action={
          <PermissionGate permission={PERMISSIONS.ATTENDANCE.ADMIN_VIEW}>
            <Button
              variant="outline"
              disabled={exporting || !!rangeError || !range.from || !range.to}
              onClick={() => void handleExport()}
            >
              {exporting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Download className="mr-2 size-4" />
              )}
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </PermissionGate>
        }
      />

      <div className="flex flex-wrap items-start gap-2">
        <div className="w-full sm:w-80">
          <label htmlFor="attendance-report-range" className="sr-only">
            Report date range
          </label>
          <DateRangePicker
            id="attendance-report-range"
            value={range}
            onValueChange={(next) => {
              setRange(next)
              setPage(0)
            }}
            disableFuture
            placeholder="Select date range"
            hasError={!!rangeError}
            className="w-full"
          />
        </div>
        {rangeError ? (
          <p className="text-sm text-destructive">{rangeError}</p>
        ) : null}
      </div>

      <AttendanceFilters
        companyUuid={companyUuid}
        values={filters}
        showStatus={false}
        onChange={(next) => {
          setFilters(next)
          setPage(0)
        }}
      />

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.employee.employeeUuid}
        isLoading={rangeError ? false : isLoading}
        error={rangeError ? undefined : error}
        onRetry={() => void refetch()}
        empty={{
          icon: BarChart3,
          title: rangeError ? "Invalid date range" : "No report data",
          description:
            rangeError ??
            "Pick a completed date range or loosen the employee filters.",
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
        enableSorting
      />
    </div>
  )
}
