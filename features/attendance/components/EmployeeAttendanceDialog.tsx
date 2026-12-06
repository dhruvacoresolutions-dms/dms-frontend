"use client"

import * as React from "react"
import { format, parseISO, subDays } from "date-fns"
import { Download, LogIn, LogOut, MapPin, RefreshCw } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DatePicker } from "@/components/common/DatePicker"
import { Spinner } from "@/components/ui/spinner"
import { StatusBadge } from "@/components/common/StatusBadge"
import { DayStatusBadge } from "./DayStatusBadge"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { downloadBlob } from "@/lib/file-download"
import { useEmployeeAttendanceDay } from "../hooks/use-employee-attendance-day"
import { useEmployeeCalendar } from "../hooks/use-employee-calendar"
import { useEmployeeTotals } from "../hooks/use-employee-totals"
import { getAttendanceSelfie } from "../api/attendance.api"
import type {
  AttendanceLocation,
  CalendarDay,
  PeriodTotals,
} from "../api/attendance.types"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy, hh:mm a")
}

function formatTime(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "hh:mm a")
}

function hours(value?: number | null): string {
  if (value === null || value === undefined) return "—"
  return `${Number(value).toFixed(2)} h`
}

function minutes(value?: number | null): string {
  if (value === null || value === undefined) return "—"
  const total = Number(value)
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function locationText(location?: AttendanceLocation): string {
  if (!location) return "Not captured"
  return `${Number(location.latitude).toFixed(5)}, ${Number(
    location.longitude
  ).toFixed(5)} · ±${Math.round(Number(location.accuracyMeters))} m`
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  employeeUuid: string | null
  /** Business date opened from the daily list. */
  date: string
}

export function EmployeeAttendanceDialog({
  open,
  onOpenChange,
  companyUuid,
  employeeUuid,
  date,
}: Props) {
  const [selectedDate, setSelectedDate] = React.useState(date)
  const [month, setMonth] = React.useState(() =>
    format(parseISO(date), "yyyy-MM")
  )
  const [range, setRange] = React.useState(() => ({
    from: format(subDays(parseISO(date), 29), "yyyy-MM-dd"),
    to: date,
  }))

  // Seed the day / month / totals windows from the row's date. Done during
  // render (React's "adjusting state when props change" pattern) so a date
  // changed while the dialog was closed is picked up on the next open.
  const [seedDate, setSeedDate] = React.useState(date)
  if (open && seedDate !== date) {
    setSeedDate(date)
    setSelectedDate(date)
    setMonth(format(parseISO(date), "yyyy-MM"))
    setRange({
      from: format(subDays(parseISO(date), 29), "yyyy-MM-dd"),
      to: date,
    })
  }

  const dayQuery = useEmployeeAttendanceDay(
    companyUuid,
    employeeUuid,
    open ? selectedDate : null,
    { enabled: open }
  )
  const calendarQuery = useEmployeeCalendar(
    companyUuid,
    employeeUuid,
    open ? month : null,
    { enabled: open }
  )
  const totalsQuery = useEmployeeTotals(
    companyUuid,
    employeeUuid,
    open ? range.from : null,
    open ? range.to : null,
    { enabled: open }
  )

  const employee = dayQuery.data?.employee ?? calendarQuery.data?.employee
  const day = dayQuery.data?.attendance

  const shiftMonth = (delta: number) => {
    const [year, monthIndex] = month.split("-").map(Number)
    setMonth(format(new Date(year, monthIndex - 1 + delta, 1), "yyyy-MM"))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{employee?.name ?? "Employee attendance"}</DialogTitle>
          <DialogDescription>
            {[
              employee?.employeeCode,
              employee?.designation,
              employee?.department,
            ]
              .filter(Boolean)
              .join(" · ") || "Attendance detail"}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="day">
          <TabsList>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
            <TabsTrigger value="totals">Period totals</TabsTrigger>
          </TabsList>

          <TabsContent value="day" className="flex flex-col gap-4 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <DatePicker
                value={selectedDate}
                onValueChange={(iso) => iso && setSelectedDate(iso)}
                placeholder="Pick a date"
                className="w-44"
              />
              {dayQuery.isLoading ? <Spinner className="size-4" /> : null}
            </div>

            {dayQuery.isError ? (
              <div className="flex items-center gap-3 text-sm">
                <p className="text-muted-foreground">
                  {getApiErrorMessage(dayQuery.error, "Failed to load the day")}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void dayQuery.refetch()}
                >
                  <RefreshCw className="mr-1.5 size-3.5" /> Retry
                </Button>
              </div>
            ) : null}

            {day ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <DayStatusBadge
                    status={day.dayStatus}
                    label={day.dayStatusLabel}
                  />
                  {day.isLate ? (
                    <StatusBadge
                      status="PENDING"
                      label={`Late ${day.lateByMinutes ?? 0} min`}
                    />
                  ) : null}
                  {day.holiday ? (
                    <DayStatusBadge status="HOLIDAY" label="Company holiday" />
                  ) : null}
                  {day.weeklyOff ? (
                    <DayStatusBadge status="WEEKLY_OFF" label="Weekly off" />
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <StatTile
                    label="Check-in"
                    value={formatTime(day.checkInAt)}
                  />
                  <StatTile
                    label="Check-out"
                    value={formatTime(day.checkOutAt)}
                  />
                  <StatTile label="Worked" value={minutes(day.workedMinutes)} />
                  <StatTile label="Hours" value={hours(day.workingHours)} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <EvidenceCard
                    title="Check-in evidence"
                    icon={<LogIn className="size-4" />}
                    time={day.checkInAt}
                    location={day.checkInLocation}
                    selfieAvailable={day.checkInSelfieAvailable}
                    employeeUuid={employee?.employeeUuid ?? ""}
                    attendanceUuid={day.attendanceUuid}
                    selfieType="CHECK_IN"
                  />
                  <EvidenceCard
                    title="Check-out evidence"
                    icon={<LogOut className="size-4" />}
                    time={day.checkOutAt}
                    location={day.checkOutLocation}
                    selfieAvailable={day.checkOutSelfieAvailable}
                    employeeUuid={employee?.employeeUuid ?? ""}
                    attendanceUuid={day.attendanceUuid}
                    selfieType="CHECK_OUT"
                  />
                </div>
              </>
            ) : dayQuery.isLoading ? null : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No attendance recorded for this date.
              </p>
            )}
          </TabsContent>

          <TabsContent value="month" className="flex flex-col gap-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => shiftMonth(-1)}
              >
                Previous
              </Button>
              <span className="text-sm font-medium">
                {calendarQuery.data
                  ? format(
                      parseISO(`${calendarQuery.data.month}-01`),
                      "MMMM yyyy"
                    )
                  : month}
              </span>
              <Button variant="outline" size="sm" onClick={() => shiftMonth(1)}>
                Next
              </Button>
            </div>

            {calendarQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Spinner className="size-6" />
              </div>
            ) : calendarQuery.isError ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {getApiErrorMessage(
                  calendarQuery.error,
                  "Failed to load the month"
                )}
              </p>
            ) : (
              <>
                <MonthGrid
                  days={calendarQuery.data?.days ?? []}
                  selected={selectedDate}
                  onSelect={(iso) => {
                    setSelectedDate(iso)
                  }}
                />
                {calendarQuery.data?.totals ? (
                  <TotalsGrid totals={calendarQuery.data.totals} />
                ) : null}
              </>
            )}
          </TabsContent>

          <TabsContent value="totals" className="flex flex-col gap-4 pt-4">
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">From</span>
                <DatePicker
                  value={range.from}
                  onValueChange={(iso) =>
                    iso && setRange((r) => ({ ...r, from: iso }))
                  }
                  className="w-40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">To</span>
                <DatePicker
                  value={range.to}
                  onValueChange={(iso) =>
                    iso && setRange((r) => ({ ...r, to: iso }))
                  }
                  className="w-40"
                />
              </div>
              <p className="pb-2 text-xs text-muted-foreground">
                Maximum 93 days
              </p>
            </div>

            {totalsQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Spinner className="size-6" />
              </div>
            ) : totalsQuery.isError ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {getApiErrorMessage(totalsQuery.error, "Failed to load totals")}
              </p>
            ) : totalsQuery.data ? (
              <TotalsGrid totals={totalsQuery.data.totals} />
            ) : null}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  )
}

function TotalsGrid({ totals }: { totals: PeriodTotals }) {
  const items: { label: string; value: string }[] = [
    { label: "Present", value: String(totals.present) },
    { label: "Absent", value: String(totals.absent) },
    { label: "Late", value: String(totals.late) },
    { label: "Half day", value: String(totals.halfDay) },
    { label: "Missing punch", value: String(totals.missingPunch) },
    { label: "Pending corrections", value: String(totals.pendingCorrections) },
    { label: "Worked", value: minutes(totals.totalWorkedMinutes) },
    { label: "Hours", value: hours(totals.totalWorkingHours) },
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border p-3 text-center">
          <p className="text-lg font-bold">{item.value}</p>
          <p className="text-xs text-muted-foreground">{item.label}</p>
        </div>
      ))}
    </div>
  )
}

function MonthGrid({
  days,
  selected,
  onSelect,
}: {
  days: CalendarDay[]
  selected: string
  onSelect: (iso: string) => void
}) {
  if (days.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        No days in this month.
      </p>
    )
  }
  const leading = days.length > 0 ? parseISO(days[0].date).getDay() : 0
  const cells: (CalendarDay | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...days,
  ]
  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday}
            className="text-center text-xs font-medium text-muted-foreground"
          >
            {weekday}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          if (!day) return <div key={`gap-${index}`} />
          const isSelected = day.date === selected
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onSelect(day.date)}
              title={`${day.dayStatusLabel} · ${format(
                parseISO(day.date),
                "dd MMM yyyy"
              )}`}
              className={[
                "flex cursor-pointer flex-col items-center rounded-md border p-1.5 transition-colors duration-150",
                isSelected
                  ? "border-primary ring-1 ring-primary"
                  : "border-transparent hover:border-border",
                day.countsAsAbsent
                  ? "bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70"
                  : day.dayStatus === "PENDING"
                    ? "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-900"
                    : "bg-green-50 hover:bg-green-100 dark:bg-green-950/40 dark:hover:bg-green-950/70",
              ].join(" ")}
            >
              <span className="text-xs font-semibold">
                {parseISO(day.date).getDate()}
              </span>
              <span className="hidden text-[10px] leading-tight text-muted-foreground sm:block">
                {day.dayStatusLabel}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-green-500/70" /> Present
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-red-500/70" /> Absent
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-slate-400/70" /> Not marked
        </span>
      </div>
    </div>
  )
}

function EvidenceCard({
  title,
  icon,
  time,
  location,
  selfieAvailable,
  employeeUuid,
  attendanceUuid,
  selfieType,
}: {
  title: string
  icon: React.ReactNode
  time?: string | null
  location?: AttendanceLocation
  selfieAvailable: boolean
  employeeUuid: string
  attendanceUuid?: string | null
  selfieType: "CHECK_IN" | "CHECK_OUT"
}) {
  const [loading, setLoading] = React.useState(false)

  const openSelfie = async () => {
    if (!employeeUuid || !attendanceUuid) return
    try {
      setLoading(true)
      const blob = await getAttendanceSelfie(
        employeeUuid,
        attendanceUuid,
        selfieType
      )
      const url = URL.createObjectURL(blob)
      const win = window.open(url, "_blank", "noopener,noreferrer")
      if (!win) downloadBlob(blob, `selfie-${selfieType.toLowerCase()}.jpg`)
      // Revoke after the new tab has had a chance to read the blob.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load the selfie"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      <dl className="flex flex-col gap-1.5 text-xs">
        <div className="flex gap-2">
          <dt className="w-16 shrink-0 text-muted-foreground">Time</dt>
          <dd>{formatDateTime(time)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="flex w-16 shrink-0 items-center gap-1 text-muted-foreground">
            <MapPin className="size-3" /> Place
          </dt>
          <dd className="break-all">{locationText(location)}</dd>
        </div>
      </dl>
      <div className="mt-2">
        {selfieAvailable && attendanceUuid ? (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            disabled={loading}
            onClick={() => void openSelfie()}
          >
            {loading ? (
              <Spinner className="mr-1.5 size-3" />
            ) : (
              <Download className="mr-1.5 size-3" />
            )}
            View selfie
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">No selfie</span>
        )}
      </div>
    </div>
  )
}
