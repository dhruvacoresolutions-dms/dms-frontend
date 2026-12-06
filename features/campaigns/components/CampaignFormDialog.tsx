"use client"

import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format, parseISO } from "date-fns"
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
  FormDateField,
  FormSelectField,
  FormTextareaField,
  FormTextField,
  FormTimeField,
  requiredLabel,
} from "@/components/common/form-fields"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useCreateCampaign } from "../hooks/use-create-campaign"
import { useUpdateCampaign } from "../hooks/use-update-campaign"
import type {
  Campaign,
  CampaignDestinationType,
  CampaignRequest,
} from "../api/campaign.types"

const DESTINATION_OPTIONS: {
  value: CampaignDestinationType
  label: string
}[] = [
  { value: "SCREEN", label: "App screen" },
  { value: "EXTERNAL_LINK", label: "External link" },
  { value: "NONE", label: "No destination" },
]

/**
 * Combines a `yyyy-MM-dd` date and `HH:mm` time into an ISO-8601 instant with
 * the browser's own UTC offset, which is what the backend expects.
 */
function toOffsetIso(date: string, time: string): string {
  const clock = time || "00:00"
  const local = new Date(`${date}T${clock}:00`)
  if (Number.isNaN(local.getTime())) return ""
  const offsetMinutes = -local.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? "+" : "-"
  const abs = Math.abs(offsetMinutes)
  const hh = String(Math.floor(abs / 60)).padStart(2, "0")
  const mm = String(abs % 60).padStart(2, "0")
  return `${date}T${clock}:00${sign}${hh}:${mm}`
}

function splitIso(value: string | null): { date: string; time: string } {
  if (!value) return { date: "", time: "" }
  const parsed = parseISO(value)
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "" }
  return { date: format(parsed, "yyyy-MM-dd"), time: format(parsed, "HH:mm") }
}

/**
 * Campaign body rules (Bruno "Campaigns (Admin)"):
 *  title 1..200, shortDescription 1..500, content 1..10000,
 *  startAt required, endAt optional but after startAt,
 *  destinationValue null for NONE, 1..1000 for SCREEN, https URL for
 *  EXTERNAL_LINK.
 */
const campaignSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title must not exceed 200 characters"),
    shortDescription: z
      .string()
      .trim()
      .min(1, "Short description is required")
      .max(500, "Short description must not exceed 500 characters"),
    content: z
      .string()
      .trim()
      .min(1, "Content is required")
      .max(10000, "Content must not exceed 10000 characters"),
    bannerFileRef: z.string().max(500, "Reference is too long").optional(),
    startDate: z.string().min(1, "Start date is required"),
    startTime: z.string().min(1, "Start time is required"),
    endDate: z.string().optional(),
    endTime: z.string().optional(),
    destinationType: z.enum(["NONE", "SCREEN", "EXTERNAL_LINK"]),
    destinationValue: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.endDate && values.startDate) {
      const start = toOffsetIso(values.startDate, values.startTime)
      const end = toOffsetIso(values.endDate, values.endTime || "23:59")
      if (end && start && end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endDate"],
          message: "End must be after the start",
        })
      }
    }
    const destinationValue = (values.destinationValue ?? "").trim()
    if (values.destinationType === "NONE" && destinationValue) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationValue"],
        message: "No destination means this field must be left blank",
      })
    }
    if (
      values.destinationType === "SCREEN" &&
      (destinationValue.length < 1 || destinationValue.length > 1000)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationValue"],
        message: "Screen id is required (1 to 1000 characters)",
      })
    }
    if (
      values.destinationType === "EXTERNAL_LINK" &&
      !destinationValue.startsWith("https://")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationValue"],
        message: "Link must start with https://",
      })
    }
  })

type CampaignFormValues = z.infer<typeof campaignSchema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  /** When set, replaces that DRAFT campaign; otherwise creates one. */
  campaign?: Campaign | null
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  companyUuid,
  campaign,
}: Props) {
  const isEdit = !!campaign
  const createMutation = useCreateCampaign(companyUuid)
  const updateMutation = useUpdateCampaign(companyUuid)

  const { handleSubmit, control, reset, setError } =
    useForm<CampaignFormValues>({
      resolver: zodResolver(campaignSchema),
      defaultValues: {
        title: "",
        shortDescription: "",
        content: "",
        bannerFileRef: "",
        startDate: "",
        startTime: "",
        endDate: "",
        endTime: "",
        destinationType: "SCREEN",
        destinationValue: "",
      },
    })

  React.useEffect(() => {
    if (!open) return
    if (campaign) {
      const start = splitIso(campaign.startAt)
      const end = splitIso(campaign.endAt)
      reset({
        title: campaign.title,
        shortDescription: campaign.shortDescription,
        content: campaign.content,
        bannerFileRef: campaign.bannerFileRef ?? "",
        startDate: start.date,
        startTime: start.time,
        endDate: end.date,
        endTime: end.time,
        destinationType: campaign.destinationType,
        destinationValue: campaign.destinationValue ?? "",
      })
    } else {
      reset({
        title: "",
        shortDescription: "",
        content: "",
        bannerFileRef: "",
        startDate: "",
        startTime: "09:00",
        endDate: "",
        endTime: "",
        destinationType: "SCREEN",
        destinationValue: "",
      })
    }
  }, [open, campaign, reset])

  const destinationType = useWatch({ control, name: "destinationType" })
  const isPending = createMutation.isPending || updateMutation.isPending

  const buildRequest = (values: CampaignFormValues): CampaignRequest => {
    const hasEnd = !!values.endDate
    return {
      title: values.title.trim(),
      shortDescription: values.shortDescription.trim(),
      content: values.content.trim(),
      bannerFileRef: values.bannerFileRef?.trim() || null,
      startAt: toOffsetIso(values.startDate, values.startTime),
      endAt: hasEnd
        ? toOffsetIso(values.endDate as string, values.endTime || "23:59")
        : null,
      destinationType: values.destinationType,
      destinationValue:
        values.destinationType === "NONE"
          ? null
          : (values.destinationValue ?? "").trim(),
    }
  }

  const onSubmit = (values: CampaignFormValues) => {
    const input = buildRequest(values)
    const done = (message: string) => {
      toast.success(message)
      onOpenChange(false)
    }
    const fail = (error: unknown, fallback: string) => {
      applyApiFieldErrors(error, setError)
      toast.error(getApiErrorMessage(error, fallback))
    }
    if (isEdit && campaign) {
      updateMutation.mutate(
        { campaignUuid: campaign.uuid, input },
        {
          onSuccess: () => done("Campaign updated"),
          onError: (error) => fail(error, "Update failed"),
        }
      )
      return
    }
    createMutation.mutate(input, {
      onSuccess: () => done("Draft campaign created"),
      onError: (error) => fail(error, "Creation failed"),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit campaign" : "New campaign"}</DialogTitle>
          <DialogDescription>
            Campaigns stay hidden from employees until they are published. Only
            a draft can be edited.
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
              name="title"
              label={requiredLabel("Title")}
              maxLength={200}
            />
            <FormTextField
              control={control}
              name="shortDescription"
              label={requiredLabel("Short description")}
              maxLength={500}
            />
            <FormTextareaField
              control={control}
              name="content"
              label={requiredLabel("Content")}
              rows={5}
              maxLength={10000}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormDateField
                control={control}
                name="startDate"
                label={requiredLabel("Start date")}
              />
              <FormTimeField
                control={control}
                name="startTime"
                label={requiredLabel("Start time")}
              />
              <FormDateField
                control={control}
                name="endDate"
                label="End date (optional)"
                allowClear
              />
              <FormTimeField
                control={control}
                name="endTime"
                label="End time"
                allowClear
              />
            </div>
            <FormSelectField
              control={control}
              name="destinationType"
              label={requiredLabel("Opens")}
              options={DESTINATION_OPTIONS}
            />
            {destinationType !== "NONE" ? (
              <FormTextField
                control={control}
                name="destinationValue"
                label={requiredLabel(
                  destinationType === "SCREEN" ? "Screen id" : "Link"
                )}
                placeholder={
                  destinationType === "SCREEN"
                    ? "Screen identifier shown to employees"
                    : "https://"
                }
              />
            ) : null}
            <FormTextField
              control={control}
              name="bannerFileRef"
              label="Banner reference (optional)"
            />
            <p className="text-xs text-muted-foreground">
              An open-ended campaign has no end date. Publishing makes the
              campaign immutable — cancel it to close it early.
            </p>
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
                  : "Create draft"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
