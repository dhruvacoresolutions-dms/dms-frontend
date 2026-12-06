"use client"

import * as React from "react"
import { toast } from "sonner"
import { format } from "date-fns"
import { CalendarOff, UserRound } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/common/EmptyState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RowActionsMenu } from "@/components/common/RowActionsMenu"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { FormDateField, FormSelectField } from "@/components/common/form-fields"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useAuthStore } from "@/stores/auth-store"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useShifts } from "../hooks/use-shifts"
import { useEmployeeShiftAssignments } from "../hooks/use-employee-shift-assignments"
import { useAssignShift } from "../hooks/use-assign-shift"
import { useEndShiftAssignment } from "../hooks/use-end-shift-assignment"
import type { ShiftAssignment } from "../api/attendance.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const assignSchema = z.object({
  employeeUuid: z.string().min(1, "Select an employee"),
  shiftUuid: z.string().min(1, "Select a shift"),
  effectiveFrom: z.string().min(1, "Effective from is required"),
  effectiveTo: z.string().optional(),
})

type AssignValues = z.infer<typeof assignSchema>

function todayIso(): string {
  return format(new Date(), "yyyy-MM-dd")
}

function assignmentStatus(a: ShiftAssignment): "ACTIVE" | "UPCOMING" | "ENDED" {
  const today = todayIso()
  if (a.effectiveTo && a.effectiveTo < today) return "ENDED"
  if (a.effectiveFrom > today) return "UPCOMING"
  return "ACTIVE"
}

export function AssignShiftDialog({ open, onOpenChange }: Props) {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"
  const [employeeName, setEmployeeName] = React.useState("")

  const shiftsQuery = useShifts(companyUuid, { enabled: open })
  const shifts = React.useMemo(
    () => (shiftsQuery.data ?? []).filter((s) => s.active),
    [shiftsQuery.data]
  )

  const form = useForm<AssignValues>({
    resolver: zodResolver(assignSchema),
    defaultValues: {
      employeeUuid: "",
      shiftUuid: "",
      effectiveFrom: todayIso(),
      effectiveTo: "",
    },
  })

  const watchedEmployee = useWatch({
    control: form.control,
    name: "employeeUuid",
  })

  const assignmentsQuery = useEmployeeShiftAssignments(
    companyUuid,
    watchedEmployee || null,
    { enabled: open && !!watchedEmployee }
  )
  const assignMutation = useAssignShift(companyUuid)
  const endMutation = useEndShiftAssignment(companyUuid)

  // Reset the form and the employee label whenever the dialog closes, so the
  // next open starts clean.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setEmployeeName("")
      form.reset({
        employeeUuid: "",
        shiftUuid: "",
        effectiveFrom: todayIso(),
        effectiveTo: "",
      })
    }
    onOpenChange(next)
  }

  const onSubmit = (values: AssignValues) => {
    const effectiveTo = values.effectiveTo?.trim() || null
    if (effectiveTo && effectiveTo < values.effectiveFrom) {
      form.setError("effectiveTo", {
        message: "End date must be on or after start date",
      })
      return
    }
    assignMutation.mutate(
      {
        employeeUuid: values.employeeUuid,
        shiftUuid: values.shiftUuid,
        effectiveFrom: values.effectiveFrom,
        effectiveTo,
      },
      {
        onSuccess: () => {
          toast.success("Shift assigned")
          form.reset({
            employeeUuid: values.employeeUuid,
            shiftUuid: "",
            effectiveFrom: todayIso(),
            effectiveTo: "",
          })
        },
        onError: (error) => {
          toast.error(
            getApiErrorMessage(error, "Failed to assign shift to employee")
          )
        },
      }
    )
  }

  const handleEnd = (assignment: ShiftAssignment) => {
    const today = todayIso()
    if (assignment.effectiveTo && assignment.effectiveTo < today) {
      toast.error("This assignment has already ended")
      return
    }
    endMutation.mutate(
      { assignmentId: assignment.uuid, effectiveTo: today },
      {
        onSuccess: () => toast.success("Shift assignment ended"),
        onError: (error) =>
          toast.error(getApiErrorMessage(error, "Failed to end assignment")),
      }
    )
  }

  const assignments = React.useMemo(() => {
    const list = assignmentsQuery.data ?? []
    const order = { ACTIVE: 0, UPCOMING: 1, ENDED: 2 } as const
    return [...list].sort(
      (a, b) => order[assignmentStatus(a)] - order[assignmentStatus(b)]
    )
  }, [assignmentsQuery.data])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Assign shift</DialogTitle>
          <DialogDescription>
            Assign an attendance shift to an employee from a date. Assignments
            can be ended later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="assign-employee">
              Employee
            </label>
            <EmployeeCombobox
              companyUuid={companyUuid}
              value={watchedEmployee || null}
              onValueChange={(uuid, employee) => {
                form.setValue("employeeUuid", uuid ?? "", {
                  shouldValidate: true,
                })
                setEmployeeName(
                  employee
                    ? `${employee.firstName ?? ""} ${employee.lastName ?? ""}`.trim()
                    : ""
                )
              }}
              placeholder="Select employee..."
            />
            {!watchedEmployee ? (
              <p className="text-xs text-muted-foreground">
                Select an employee to assign a shift.
              </p>
            ) : null}
          </div>

          <FormSelectField
            control={form.control}
            name="shiftUuid"
            label="Shift"
            placeholder="Select shift..."
            disabled={!watchedEmployee}
            options={shifts.map((shift) => ({
              value: shift.uuid,
              label: `${shift.name} (${shift.startTime}–${shift.endTime})`,
            }))}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormDateField
              control={form.control}
              name="effectiveFrom"
              label="Effective from"
              disabled={!watchedEmployee}
            />
            <FormDateField
              control={form.control}
              name="effectiveTo"
              label="Effective to (optional)"
              placeholder="Open ended"
              disabled={!watchedEmployee}
              allowClear
            />
          </div>

          <Button type="submit" disabled={assignMutation.isPending}>
            {assignMutation.isPending ? "Assigning..." : "Assign shift"}
          </Button>
        </form>

        {watchedEmployee ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {employeeName ? `${employeeName}'s assignments` : "Assignments"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assignmentsQuery.isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  Loading assignments...
                </div>
              ) : assignments.length === 0 ? (
                <EmptyState
                  icon={UserRound}
                  title="No assignments"
                  description="This employee has no shift assignments yet."
                />
              ) : (
                <ul className="divide-y">
                  {assignments.map((assignment) => {
                    const status = assignmentStatus(assignment)
                    return (
                      <li
                        key={assignment.uuid}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {assignment.shiftName || "Shift"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {assignment.effectiveFrom}
                            {assignment.effectiveTo
                              ? ` → ${assignment.effectiveTo}`
                              : " → ongoing"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge
                            status={
                              status === "ENDED"
                                ? "COMPLETED"
                                : status === "UPCOMING"
                                  ? "PENDING"
                                  : "ACTIVE"
                            }
                            label={
                              status === "ENDED"
                                ? "ended"
                                : status === "UPCOMING"
                                  ? "upcoming"
                                  : "active"
                            }
                          />
                          {status !== "ENDED" ? (
                            <RowActionsMenu
                              items={[
                                {
                                  key: "end",
                                  label: "End assignment",
                                  icon: CalendarOff,
                                  variant: "destructive",
                                  onClick: () => handleEnd(assignment),
                                },
                              ]}
                            />
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
