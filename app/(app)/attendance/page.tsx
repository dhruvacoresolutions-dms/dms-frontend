"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarCheck2, Clock4, Settings2, UserRound } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { DatePicker } from "@/components/common/DatePicker"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { RouteGate } from "@/components/auth/RouteGate"
import { PERMISSIONS } from "@/lib/permissions"
import { useDailySummary } from "@/features/attendance/hooks/use-daily-summary"
import { useDailyAttendance } from "@/features/attendance/hooks/use-daily-attendance"
import { DayStatusBadge } from "@/features/attendance/components/DayStatusBadge"
import { AttendanceFilters } from "@/features/attendance/components/AttendanceFilters"
import type { AttendanceFilterValues } from "@/features/attendance/components/AttendanceFilters"
import { EmployeeAttendanceDialog } from "@/features/attendance/components/EmployeeAttendanceDialog"
import { AttendanceSettingsDialog } from "@/features/attendance/components/AttendanceSettingsDialog"
import type { DailyRow } from "@/features/attendance/api/attendance.types"

/** Reads accept either the whole-company or the direct-reports scope. */
const READ_PERMISSIONS = [
  PERMISSIONS.ATTENDANCE.ADMIN_VIEW,
  PERMISSIONS.ATTENDANCE.TEAM_VIEW,
]

function timeOf(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "hh:mm a")
}

function workedOf(row: DailyRow): string {
  if (row.workingHours != null)
    return `${Number(row.workingHours).toFixed(2)} h`
  if (row.workedMinutes != null) {
    const total = Number(row.workedMinutes)
    const h = Math.floor(total / 60)
    const m = total % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }
  return "—"
}

export default function AttendancePage() {
  return (
    <RouteGate permissions={READ_PERMISSIONS} require="any">
      <AttendanceContent />
    </RouteGate>
  )
}

function AttendanceContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [date, setDate] = React.useState(() => format(new Date(), "yyyy-MM-dd"))
  const [filters, setFilters] = React.useState<AttendanceFilterValues>({
    status: "ALL",
  })
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [selected, setSelected] = React.useState<DailyRow | null>(null)

  const summaryQuery = useDailySummary(companyUuid, date)
  const listQuery = useDailyAttendance(companyUuid, {
    date,
    name: filters.search || undefined,
    employeeCode: filters.employeeCode || undefined,
    designationUuid: filters.designationUuid,
    departmentUuid: filters.departmentUuid,
    reportingManagerUuid: filters.reportingManagerUuid,
    territoryUuid: filters.territoryUuid,
    geographyUuid: filters.geographyUuid,
    beatUuid: filters.beatUuid,
    status:
      filters.status && filters.status !== "ALL" ? filters.status : undefined,
    page,
    size,
  })

  const summary = summaryQuery.data
  const rows = listQuery.data?.content ?? []

  const cards: { label: string; value: number; icon: React.ElementType }[] = [
    { label: "Present", value: summary?.present ?? 0, icon: CalendarCheck2 },
    { label: "Absent", value: summary?.absent ?? 0, icon: UserRound },
    { label: "Late", value: summary?.late ?? 0, icon: Clock4 },
    { label: "Not marked", value: summary?.notMarked ?? 0, icon: Clock4 },
    { label: "Missing punch", value: summary?.missingPunch ?? 0, icon: Clock4 },
    {
      label: "Pending corrections",
      value: summary?.pendingCorrections ?? 0,
      icon: Clock4,
    },
  ]

  const columns = React.useMemo<DataTableColumn<DailyRow>[]>(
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
              {row.original.employee.beat
                ? ` · ${row.original.employee.beat.name}`
                : ""}
            </p>
          </div>
        ),
      },
      {
        id: "shift",
        header: "Shift",
        cell: ({ row }) => (
          <span className="text-sm">
            {row.original.shift
              ? `${row.original.shift.name} (${row.original.shift.startTime.slice(0, 5)}–${row.original.shift.endTime.slice(0, 5)})`
              : "—"}
          </span>
        ),
      },
      {
        id: "checkin",
        header: "Check-in",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {timeOf(row.original.checkInAt)}
          </span>
        ),
      },
      {
        id: "checkout",
        header: "Check-out",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {timeOf(row.original.checkOutAt)}
          </span>
        ),
      },
      {
        id: "worked",
        header: "Worked",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">{workedOf(row.original)}</span>
        ),
      },
      {
        id: "late",
        header: "Late by",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.lateByMinutes
              ? `${row.original.lateByMinutes} min`
              : "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <DayStatusBadge
            status={row.original.dayStatus}
            label={row.original.dayStatusLabel}
          />
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Attendance"
        description="Daily attendance for your team. Click a row to inspect punches, selfies and the month calendar."
        action={
          <div className="flex items-center gap-2">
            <PermissionGate
              permission={PERMISSIONS.ATTENDANCE.SETTINGS_MANAGE}
              mode="disabled"
              disabledReason="You need attendance settings permission"
            >
              <Button
                variant="outline"
                onClick={() => setSettingsOpen(true)}
                title="Attendance settings"
              >
                <Settings2 className="mr-2 size-4" /> Settings
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-56">
          <label htmlFor="attendance-date" className="sr-only">
            Attendance date
          </label>
          <DatePicker
            id="attendance-date"
            value={date}
            onValueChange={(next) => {
              if (!next) return
              setDate(next)
              setPage(0)
            }}
            disableFuture
            className="w-full"
          />
        </div>
        <span className="text-sm text-muted-foreground">
          {summary
            ? `${summary.present}/${summary.totalEmployees} present`
            : "\u00a0"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-semibold tabular-nums">
                {summary ? card.value : "—"}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <AttendanceFilters
        companyUuid={companyUuid}
        values={filters}
        onChange={(next) => {
          setFilters(next)
          setPage(0)
        }}
      />

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => `${row.employee.employeeUuid}-${row.date}`}
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        onRetry={() => void listQuery.refetch()}
        onRowClick={(row) => setSelected(row)}
        empty={{
          icon: CalendarCheck2,
          title: "No attendance for this date",
          description:
            "Nothing has been recorded yet, or no employee matches the filters.",
        }}
        pagination={{
          page,
          totalPages: listQuery.data?.totalPages ?? 0,
          totalElements: listQuery.data?.totalElements,
          onPageChange: setPage,
          pageSize: size,
          onPageSizeChange: (s) => {
            setSize(s)
            setPage(0)
          },
        }}
      />

      <EmployeeAttendanceDialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
        companyUuid={companyUuid}
        employeeUuid={selected?.employee.employeeUuid ?? null}
        date={date}
      />
      <AttendanceSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        companyUuid={companyUuid}
      />
    </div>
  )
}
