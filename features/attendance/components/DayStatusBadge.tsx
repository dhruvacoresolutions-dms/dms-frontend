import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { DayStatus } from "../api/attendance.types"

const STATUS_STYLES: Record<DayStatus, string> = {
  PRESENT:
    "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300",
  LATE: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
  HALF_DAY:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300",
  MISSING_PUNCH:
    "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300",
  ABSENT:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
  WEEKLY_OFF:
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400",
  HOLIDAY:
    "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300",
  PENDING:
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400",
  LEAVE:
    "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300",
}

const DEFAULT_LABELS: Record<DayStatus, string> = {
  PRESENT: "Present",
  LATE: "Late",
  HALF_DAY: "Half day",
  MISSING_PUNCH: "Missing punch",
  ABSENT: "Absent",
  WEEKLY_OFF: "Weekly off",
  HOLIDAY: "Holiday",
  PENDING: "Pending",
  LEAVE: "Leave",
}

/**
 * Badge for a derived attendance day status. The backend sends a display
 * label (`dayStatusLabel`) which wins over the default wording, so
 * MISSING_PUNCH reads "Missing punch".
 */
export function DayStatusBadge({
  status,
  label,
  className,
}: {
  status: DayStatus
  label?: string | null
  className?: string
}) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.PENDING
  return (
    <Badge
      variant="outline"
      className={cn("whitespace-nowrap", style, className)}
    >
      {label || DEFAULT_LABELS[status] || status}
    </Badge>
  )
}
