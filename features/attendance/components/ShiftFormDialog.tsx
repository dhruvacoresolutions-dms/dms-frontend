"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import {
  FormNumberField,
  FormTextField,
  FormTimeField,
  requiredLabel,
} from "@/components/common/form-fields"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useCreateShift } from "../hooks/use-create-shift"
import { useUpdateShift } from "../hooks/use-update-shift"
import type { Shift } from "../api/attendance.types"

/**
 * Shift rules enforced by `AttendanceShiftService`: name required and unique,
 * start/end required and different, grace >= 0, 0 < hours <= 24 (max 2
 * decimals) and halfDayHours <= fullDayHours.
 */
const shiftSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Shift name is required")
      .max(100, "Name must not exceed 100 characters"),
    startTime: z.string().min(1, "Start time is required"),
    endTime: z.string().min(1, "End time is required"),
    gracePeriodMinutes: z
      .string()
      .min(1, "Grace period is required")
      .regex(/^\d{1,3}$/, "Enter whole minutes")
      .refine((v) => Number(v) >= 0, "Must be 0 or more"),
    fullDayHours: z
      .string()
      .min(1, "Full day hours are required")
      .regex(/^\d{1,2}(\.\d{1,2})?$/, "Up to 2 decimals")
      .refine(
        (v) => Number(v) > 0 && Number(v) <= 24,
        "Must be above 0 and at most 24"
      ),
    halfDayHours: z
      .string()
      .min(1, "Half day hours are required")
      .regex(/^\d{1,2}(\.\d{1,2})?$/, "Up to 2 decimals")
      .refine(
        (v) => Number(v) > 0 && Number(v) <= 24,
        "Must be above 0 and at most 24"
      ),
  })
  .superRefine((values, ctx) => {
    if (
      values.startTime &&
      values.endTime &&
      values.startTime === values.endTime
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "End time must differ from start time",
      })
    }
    if (Number(values.halfDayHours) > Number(values.fullDayHours)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["halfDayHours"],
        message: "Half day hours cannot exceed full day hours",
      })
    }
  })

type ShiftFormValues = z.infer<typeof shiftSchema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  /** When set, replaces that shift; otherwise creates one. */
  shift?: Shift | null
}

export function ShiftFormDialog({
  open,
  onOpenChange,
  companyUuid,
  shift,
}: Props) {
  const isEdit = !!shift
  const createMutation = useCreateShift(companyUuid)
  const updateMutation = useUpdateShift(companyUuid)

  const { handleSubmit, control, reset, setError } = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      name: "",
      startTime: "",
      endTime: "",
      gracePeriodMinutes: "15",
      fullDayHours: "8",
      halfDayHours: "4",
    },
  })

  React.useEffect(() => {
    if (!open) return
    if (shift) {
      reset({
        name: shift.name,
        startTime: shift.startTime,
        endTime: shift.endTime,
        gracePeriodMinutes: String(shift.gracePeriodMinutes),
        fullDayHours: String(shift.fullDayHours),
        halfDayHours: String(shift.halfDayHours),
      })
    } else {
      reset({
        name: "",
        startTime: "",
        endTime: "",
        gracePeriodMinutes: "15",
        fullDayHours: "8",
        halfDayHours: "4",
      })
    }
  }, [open, shift, reset])

  const isPending = createMutation.isPending || updateMutation.isPending

  const onSubmit = (values: ShiftFormValues) => {
    const input = {
      name: values.name.trim(),
      startTime: values.startTime,
      endTime: values.endTime,
      gracePeriodMinutes: Number(values.gracePeriodMinutes),
      fullDayHours: Number(values.fullDayHours),
      halfDayHours: Number(values.halfDayHours),
    }
    const done = (message: string) => {
      toast.success(message)
      onOpenChange(false)
    }
    const fail = (error: unknown, fallback: string) => {
      applyApiFieldErrors(error, setError)
      toast.error(getApiErrorMessage(error, fallback))
    }
    if (isEdit && shift) {
      updateMutation.mutate(
        { shiftUuid: shift.uuid, input },
        {
          onSuccess: () => done("Shift updated"),
          onError: (error) => fail(error, "Update failed"),
        }
      )
      return
    }
    createMutation.mutate(input, {
      onSuccess: () => done("Shift created"),
      onError: (error) => fail(error, "Creation failed"),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit shift" : "New shift"}</DialogTitle>
          <DialogDescription>
            Shifts set punch timing and lateness thresholds. Weekly offs and
            holidays come from the company calendar.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <FieldGroup>
            <FormTextField
              control={control}
              name="name"
              label={requiredLabel("Shift name")}
              maxLength={100}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormTimeField
                control={control}
                name="startTime"
                label={requiredLabel("Start time")}
              />
              <FormTimeField
                control={control}
                name="endTime"
                label={requiredLabel("End time")}
              />
              <FormNumberField
                control={control}
                name="gracePeriodMinutes"
                label={requiredLabel("Grace period (minutes)")}
              />
              <FormNumberField
                control={control}
                name="fullDayHours"
                label={requiredLabel("Full day hours")}
              />
              <FormNumberField
                control={control}
                name="halfDayHours"
                label={requiredLabel("Half day hours")}
              />
            </div>
          </FieldGroup>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Create shift"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
