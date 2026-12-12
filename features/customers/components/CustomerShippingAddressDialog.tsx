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
  FormSwitchField,
  FormTextField,
  requiredLabel,
} from "@/components/common/form-fields"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useCreateCustomerShippingAddress } from "../hooks/use-create-customer-shipping-address"
import { useUpdateCustomerShippingAddress } from "../hooks/use-update-customer-shipping-address"
import type { CustomerShippingAddress } from "../api/customer.types"

const coordinate = (label: string, min: number, max: number) =>
  z
    .string()
    .refine(
      (v) => v.trim() === "" || (Number(v) >= min && Number(v) <= max),
      `${label} must be between ${min} and ${max}`
    )

// Mirrors CustomerShippingAddressService.normalize: label, address line 1,
// city, state and a 6-digit pincode are required; coordinates come as a pair.
const schema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Label is required")
      .max(100, "Label must not exceed 100 characters"),
    addressLine1: z
      .string()
      .trim()
      .min(1, "Address line 1 is required")
      .max(200, "Must not exceed 200 characters"),
    addressLine2: z.string().trim().max(500, "Must not exceed 500 characters"),
    city: z
      .string()
      .trim()
      .min(1, "City is required")
      .max(200, "Must not exceed 200 characters"),
    state: z
      .string()
      .trim()
      .min(1, "State is required")
      .max(200, "Must not exceed 200 characters"),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode"),
    latitude: coordinate("Latitude", -90, 90),
    longitude: coordinate("Longitude", -180, 180),
    isDefault: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const hasLat = values.latitude.trim() !== ""
    const hasLong = values.longitude.trim() !== ""
    if (hasLat !== hasLong) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasLat ? "longitude" : "latitude"],
        message: "Latitude and longitude must be supplied together",
      })
    }
  })

type Values = z.infer<typeof schema>

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  customerUuid: string
  address?: CustomerShippingAddress | null
}

const EMPTY: Values = {
  label: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  isDefault: false,
}

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

export function CustomerShippingAddressDialog({
  open,
  onOpenChange,
  companyUuid,
  customerUuid,
  address,
}: Props) {
  const isEdit = !!address
  const createMutation = useCreateCustomerShippingAddress(
    companyUuid,
    customerUuid
  )
  const updateMutation = useUpdateCustomerShippingAddress(
    companyUuid,
    customerUuid
  )

  const { handleSubmit, control, reset, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  })

  React.useEffect(() => {
    if (!open) return
    reset(
      address
        ? {
            label: address.label,
            addressLine1: address.addressLine1 ?? "",
            addressLine2: address.addressLine2 ?? "",
            city: address.city ?? "",
            state: address.state ?? "",
            pincode: address.pincode ?? "",
            latitude: address.latitude != null ? String(address.latitude) : "",
            longitude:
              address.longitude != null ? String(address.longitude) : "",
            isDefault: address.isDefault,
          }
        : EMPTY
    )
  }, [open, address, reset])

  const isPending = createMutation.isPending || updateMutation.isPending

  const onSubmit = (values: Values) => {
    const input = {
      label: values.label.trim(),
      addressLine1: values.addressLine1.trim() || undefined,
      addressLine2: values.addressLine2.trim() || undefined,
      city: values.city.trim() || undefined,
      state: values.state.trim() || undefined,
      pincode: values.pincode.trim() || undefined,
      latitude: optionalNumber(values.latitude) ?? null,
      longitude: optionalNumber(values.longitude) ?? null,
      isDefault: values.isDefault,
    }
    const fail = (error: unknown, fallback: string) => {
      applyApiFieldErrors(error, setError)
      toast.error(getApiErrorMessage(error, fallback))
    }
    if (isEdit && address) {
      updateMutation.mutate(
        { addressUuid: address.uuid, input },
        {
          onSuccess: () => {
            toast.success("Shipping address updated")
            onOpenChange(false)
          },
          onError: (error) => fail(error, "Update failed"),
        }
      )
      return
    }
    createMutation.mutate(input, {
      onSuccess: () => {
        toast.success("Shipping address added")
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
            {isEdit ? "Edit shipping address" : "New shipping address"}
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
              name="label"
              label={requiredLabel("Label")}
              maxLength={100}
            />
            <FormTextField
              control={control}
              name="addressLine1"
              label={requiredLabel("Address line 1")}
              maxLength={200}
            />
            <FormTextField
              control={control}
              name="addressLine2"
              label="Address line 2"
              maxLength={500}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormTextField
                control={control}
                name="city"
                label={requiredLabel("City")}
                maxLength={200}
              />
              <FormTextField
                control={control}
                name="state"
                label={requiredLabel("State")}
                maxLength={200}
              />
              <FormTextField
                control={control}
                name="pincode"
                label={requiredLabel("Pincode")}
                maxLength={6}
              />
              <FormTextField
                control={control}
                name="latitude"
                label="Latitude"
              />
              <FormTextField
                control={control}
                name="longitude"
                label="Longitude"
              />
            </div>
            <FormSwitchField
              control={control}
              name="isDefault"
              label="Default address"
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
              {isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Add address"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
