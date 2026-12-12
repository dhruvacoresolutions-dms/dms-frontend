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
import {
  FormNumberField,
  FormSelectField,
  FormSwitchField,
  FormTextField,
  requiredLabel,
} from "@/components/common/form-fields"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useCreateLeaveType } from "../hooks/use-create-leave-type"
import { useUpdateLeaveType } from "../hooks/use-update-leave-type"
import type { LeaveType } from "../api/leave.types"

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .max(32, "Code must not exceed 32 characters"),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must not exceed 100 characters"),
  annualQuotaDays: z
    .string()
    .min(1, "Annual quota is required")
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a number of days")
    .refine(
      (v) => Number(v) > 0 && Number(v) <= 365,
      "Quota must be above 0 and at most 365"
    ),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  isPaid: z.boolean(),
  allowHalfDay: z.boolean(),
  requiresReason: z.boolean(),
})

type Values = z.infer<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  leaveType?: LeaveType | null
}

const EMPTY: Values = {
  code: "",
  name: "",
  annualQuotaDays: "12",
  status: "ACTIVE",
  isPaid: true,
  allowHalfDay: false,
  requiresReason: false,
}

export function LeaveTypeFormDialog({
  open,
  onOpenChange,
  companyUuid,
  leaveType,
}: Props) {
  const isEdit = !!leaveType
  const createMutation = useCreateLeaveType(companyUuid)
  const updateMutation = useUpdateLeaveType(companyUuid)

  const { handleSubmit, control, reset, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  })

  React.useEffect(() => {
    if (!open) return
    reset(
      leaveType
        ? {
            code: leaveType.code,
            name: leaveType.name,
            annualQuotaDays: String(leaveType.annualQuotaDays),
            status: leaveType.status,
            isPaid: leaveType.isPaid,
            allowHalfDay: leaveType.allowHalfDay,
            requiresReason: leaveType.requiresReason,
          }
        : EMPTY
    )
  }, [open, leaveType, reset])

  const isPending = createMutation.isPending || updateMutation.isPending

  const onSubmit = (values: Values) => {
    const input = {
      code: values.code.trim(),
      name: values.name.trim(),
      annualQuotaDays: Number(values.annualQuotaDays),
      status: values.status,
      isPaid: values.isPaid,
      allowHalfDay: values.allowHalfDay,
      requiresReason: values.requiresReason,
    }
    const fail = (error: unknown, fallback: string) => {
      applyApiFieldErrors(error, setError)
      toast.error(getApiErrorMessage(error, fallback))
    }
    if (isEdit && leaveType) {
      updateMutation.mutate(
        { typeUuid: leaveType.uuid, input },
        {
          onSuccess: () => {
            toast.success("Leave type updated")
            onOpenChange(false)
          },
          onError: (error) => fail(error, "Update failed"),
        }
      )
      return
    }
    createMutation.mutate(input, {
      onSuccess: () => {
        toast.success("Leave type created")
        onOpenChange(false)
      },
      onError: (error) => fail(error, "Creation failed"),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit leave type" : "New leave type"}
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <FieldGroup>
            <FormTextField
              control={control}
              name="code"
              label={requiredLabel("Code")}
              maxLength={32}
            />
            <FormTextField
              control={control}
              name="name"
              label={requiredLabel("Name")}
              maxLength={100}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormNumberField
                control={control}
                name="annualQuotaDays"
                label={requiredLabel("Annual quota (days)")}
              />
              <FormSelectField
                control={control}
                name="status"
                label="Status"
                options={[
                  { value: "ACTIVE", label: "Active" },
                  { value: "INACTIVE", label: "Inactive" },
                ]}
              />
            </div>
            <FormSwitchField control={control} name="isPaid" label="Paid" />
            <FormSwitchField
              control={control}
              name="allowHalfDay"
              label="Allow half day"
            />
            <FormSwitchField
              control={control}
              name="requiresReason"
              label="Reason required when applying"
            />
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
              {isPending ? "Saving..." : isEdit ? "Save changes" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
