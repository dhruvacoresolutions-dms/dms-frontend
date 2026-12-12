"use client"

import * as React from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SearchInput } from "@/components/common/SearchInput"
import { DesignationCombobox } from "@/features/designations/components/DesignationCombobox"
import { DepartmentCombobox } from "@/features/departments/components/DepartmentCombobox"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { GeographyCombobox } from "@/features/geographies/components/GeographyCombobox"
import type { DayStatus, EmployeeFilterParams } from "../api/attendance.types"

const STATUS_OPTIONS: { value: "ALL" | DayStatus; label: string }[] = [
  { value: "ALL", label: "Any status" },
  { value: "PRESENT", label: "Present" },
  { value: "LATE", label: "Late" },
  { value: "HALF_DAY", label: "Half day" },
  { value: "MISSING_PUNCH", label: "Missing punch" },
  { value: "ABSENT", label: "Absent" },
  { value: "WEEKLY_OFF", label: "Weekly off" },
  { value: "HOLIDAY", label: "Holiday" },
  { value: "PENDING", label: "Not marked" },
]

export type AttendanceFilterValues = EmployeeFilterParams & {
  search?: string
  status?: "ALL" | DayStatus
}

type Props = {
  companyUuid: string
  values: AttendanceFilterValues
  onChange: (next: AttendanceFilterValues) => void
  /** Extra control pinned to the right (e.g. an export button). */
  action?: React.ReactNode
  /**
   * Show the derived day-status filter. Off for the period report, whose
   * endpoint has no `status` parameter.
   */
  showStatus?: boolean
}

/**
 * Shared filter bar of the daily list and the report: name search, employee
 * code, designation, department, reporting manager, geography subtree and
 * derived day status. `geographyUuid` matches the selected node and
 * everything below it.
 */
export function AttendanceFilters({
  companyUuid,
  values,
  onChange,
  action,
  showStatus = true,
}: Props) {
  const [resetKey, setResetKey] = React.useState(0)
  const hasActiveFilters =
    !!values.search ||
    !!values.employeeCode ||
    !!values.designationUuid ||
    !!values.departmentUuid ||
    !!values.reportingManagerUuid ||
    !!values.geographyUuid ||
    !!values.beatUuid ||
    (values.status ?? "ALL") !== "ALL"

  const patch = (next: Partial<AttendanceFilterValues>) =>
    onChange({ ...values, ...next })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          key={`name-${resetKey}`}
          placeholder="Search employee name..."
          defaultValue={values.search ?? ""}
          onChange={(v) => patch({ search: v })}
        />
        <SearchInput
          key={`code-${resetKey}`}
          placeholder="Employee code..."
          defaultValue={values.employeeCode ?? ""}
          onChange={(v) => patch({ employeeCode: v })}
        />
        <div className="w-full sm:w-52">
          <DesignationCombobox
            companyUuid={companyUuid}
            value={values.designationUuid ?? null}
            onValueChange={(uuid) =>
              patch({ designationUuid: uuid ?? undefined })
            }
            placeholder="Any designation"
            size={100}
          />
        </div>
        <div className="w-full sm:w-52">
          <DepartmentCombobox
            companyUuid={companyUuid}
            value={values.departmentUuid ?? null}
            onValueChange={(uuid) =>
              patch({ departmentUuid: uuid ?? undefined })
            }
            placeholder="Any department"
            size={100}
          />
        </div>
        <div className="w-full sm:w-56">
          <EmployeeCombobox
            companyUuid={companyUuid}
            value={values.reportingManagerUuid ?? null}
            onValueChange={(uuid) =>
              patch({ reportingManagerUuid: uuid ?? undefined })
            }
            placeholder="Any reporting manager"
            size={100}
          />
        </div>
        <div className="w-full sm:w-56">
          <GeographyCombobox
            companyUuid={companyUuid}
            value={values.geographyUuid ?? null}
            onValueChange={(uuid) =>
              patch({ geographyUuid: uuid ?? undefined })
            }
            placeholder="Any geography"
            size={100}
          />
        </div>
        <div className="w-full sm:w-52">
          <GeographyCombobox
            companyUuid={companyUuid}
            value={values.beatUuid ?? null}
            onValueChange={(uuid) => patch({ beatUuid: uuid ?? undefined })}
            placeholder="Any beat"
            types={["BEAT"]}
            size={100}
          />
        </div>
        {showStatus ? (
          <Select
            value={values.status ?? "ALL"}
            onValueChange={(v) => {
              if (!v) return
              patch({ status: v as "ALL" | DayStatus })
            }}
          >
            <SelectTrigger
              aria-label="Filter by day status"
              className="w-full sm:w-44"
            >
              <SelectValue placeholder="Any status" />
            </SelectTrigger>
            <SelectContent className="p-2">
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setResetKey((k) => k + 1)
              onChange({ status: "ALL" })
            }}
          >
            <X className="mr-1 size-3.5" /> Clear
          </Button>
        ) : null}
        {action ? <div className="ml-auto">{action}</div> : null}
      </div>
    </div>
  )
}
