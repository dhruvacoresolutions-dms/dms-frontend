"use client"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { FormSwitchField } from "@/components/common/form-fields"
import { FieldGroup } from "@/components/ui/field"
import { useForm } from "react-hook-form"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useAttendanceSettings } from "../hooks/use-attendance-settings"
import { useUpdateAttendanceSettings } from "../hooks/use-update-attendance-settings"

type FormValues = {
  selfieRequired: boolean
  gpsRequired: boolean
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
}

/**
 * Company attendance evidence rules. Both flags are required by the backend
 * and apply from the next check-in / check-out onwards.
 */
export function AttendanceSettingsDialog({
  open,
  onOpenChange,
  companyUuid,
}: Props) {
  const { data, isLoading, error, refetch } = useAttendanceSettings(companyUuid)
  const updateMutation = useUpdateAttendanceSettings(companyUuid)

  const { control, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: { selfieRequired: true, gpsRequired: true },
  })

  React.useEffect(() => {
    if (!open || !data) return
    reset({
      selfieRequired: data.selfieRequired,
      gpsRequired: data.gpsRequired,
    })
  }, [open, data, reset])

  const onSubmit = (values: FormValues) => {
    updateMutation.mutate(values, {
      onSuccess: () => {
        toast.success("Attendance settings saved")
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Save failed"))
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Attendance settings</DialogTitle>
          <DialogDescription>
            Evidence rules applied to every future check-in and check-out.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner className="size-6" />
          </div>
        ) : error ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {getApiErrorMessage(error, "Failed to load settings")}
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <FormSwitchField
                control={control}
                name="selfieRequired"
                label="Selfie required"
                hint="Employees must attach a selfie when punching in and out."
              />
              <FormSwitchField
                control={control}
                name="gpsRequired"
                label="GPS required"
                hint="A fresh location fix is required for every punch."
              />
              {data?.updatedAt ? (
                <p className="text-xs text-muted-foreground">
                  Last updated {new Date(data.updatedAt).toLocaleString()}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Defaults: both selfie and GPS are required.
                </p>
              )}
            </FieldGroup>
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save settings"}
              </Button>
            </DialogFooter>
          </form>
        )}
        {!isLoading && !error ? null : null}
        {error ? (
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
