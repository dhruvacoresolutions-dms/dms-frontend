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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Controller } from "react-hook-form"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  FormNumberField,
  FormTextareaField,
  requiredLabel,
} from "@/components/common/form-fields"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useAdjustLeaveBalance } from "../hooks/use-adjust-leave-balance"
import { LeaveTypeCombobox } from "./LeaveTypeCombobox"

const schema = z.object({
  employeeUuid: z.string().min(1, "Employee is required"),
  leaveTypeUuid: z.string().min(1, "Leave type is required"),
  year: z
    .string()
    .regex(/^\d{4}$/, "Enter a 4-digit year")
    .refine((v) => Number(v) >= 2000 && Number(v) <= 2100, "Invalid year"),
  days: z
    .string()
    .min(1, "Days are required")
    .regex(/^-?\d{1,3}(\.\d{1,2})?$/, "Enter a number of days")
    .refine((v) => Number(v) !== 0, "Days cannot be zero"),
  reason: z.string().trim().max(500, "Must not exceed 500 characters"),
})

type Values = z.infer<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  employeeUuid?: string | null
  year?: number
}

export function LeaveBalanceAdjustDialog({
  open,
  onOpenChange,
  companyUuid,
  employeeUuid,
  year,
}: Props) {
  const mutation = useAdjustLeaveBalance(companyUuid)

  const { handleSubmit, control, reset, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      employeeUuid: "",
      leaveTypeUuid: "",
      year: String(new Date().getFullYear()),
      days: "",
      reason: "",
    },
  })

  React.useEffect(() => {
    if (!open) return
    reset({
      employeeUuid: employeeUuid ?? "",
      leaveTypeUuid: "",
      year: String(year ?? new Date().getFullYear()),
      days: "",
      reason: "",
    })
  }, [open, employeeUuid, year, reset])

  const onSubmit = (values: Values) => {
    mutation.mutate(
      {
        employeeUuid: values.employeeUuid,
        leaveTypeUuid: values.leaveTypeUuid,
        year: Number(values.year),
        days: Number(values.days),
        reason: values.reason.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Balance adjusted")
          onOpenChange(false)
        },
        onError: (error) => {
          applyApiFieldErrors(error, setError)
          toast.error(getApiErrorMessage(error, "Adjustment failed"))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adjust balance</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <FieldGroup>
            <Controller
              control={control}
              name="employeeUuid"
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>{requiredLabel("Employee")}</FieldLabel>
                  <EmployeeCombobox
                    companyUuid={companyUuid}
                    value={field.value || null}
                    onValueChange={(v) => field.onChange(v ?? "")}
                    placeholder="Select employee"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={control}
              name="leaveTypeUuid"
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>{requiredLabel("Leave type")}</FieldLabel>
                  <LeaveTypeCombobox
                    companyUuid={companyUuid}
                    value={field.value || null}
                    onValueChange={(v) => field.onChange(v ?? "")}
                    placeholder="Select leave type"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormNumberField
                control={control}
                name="year"
                label={requiredLabel("Year")}
              />
              <FormNumberField
                control={control}
                name="days"
                label={requiredLabel("Days (+/−)")}
              />
            </div>
            <FormTextareaField
              control={control}
              name="reason"
              label="Reason"
              rows={3}
            />
          </FieldGroup>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Adjust"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
