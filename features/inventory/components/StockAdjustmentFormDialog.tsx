"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Info, Plus, Trash2, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import {
  FormTextareaField,
  FormTextField,
  requiredLabel,
} from "@/components/common/form-fields"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { applyApiFieldErrors } from "@/lib/api/form-errors"
import { useAvailableQuantity } from "../hooks/use-available-quantity"
import { useCreateStockAdjustment } from "../hooks/use-create-stock-adjustment"
import { useStockAdjustmentReasons } from "../hooks/use-stock-adjustment-reasons"
import { useGodowns } from "../hooks/use-godowns"
import { useDistributorBranches } from "@/features/distributors/hooks/use-distributor-branches"
import { useAuthStore } from "@/stores/auth-store"
import { GodownCombobox } from "./GodownCombobox"
import { ScopedProductCombobox } from "./ScopedProductCombobox"
import { StockTypeSelect } from "./stock-type-select"
import {
  businessDateToday,
  formatDate,
  formatCurrency,
  stockTypeName,
} from "./inventory-format"
import type {
  CreateStockAdjustmentRequest,
  ScopedProduct,
  ScopedProductSearchBy,
  StockDirection,
  StockDocument,
  StockTransactionType,
  StockTypeCode,
} from "../api/inventory.types"

const TRANSACTION_TYPES: {
  value: StockTransactionType
  label: string
  direction: StockDirection
}[] = [
  { value: "OPENING_STOCK", label: "Opening Stock", direction: "IN" },
  { value: "STOCK_IN", label: "Stock In", direction: "IN" },
  { value: "STOCK_OUT", label: "Stock Out", direction: "OUT" },
]

const SEARCH_BY_ITEMS: { value: ScopedProductSearchBy; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "NAME", label: "Name" },
  { value: "CODE", label: "Product code" },
  { value: "MRP", label: "MRP" },
]

const FALLBACK_REASONS = [
  "Opening Stock",
  "Purchase Receipt",
  "Customer Return",
  "Damage",
  "Expiry",
  "Count Correction",
  "Other",
]

const lineSchema = z.object({
  productUuid: z.string().min(1, "Select a product"),
  stockType: z.string().min(1, "Select a stock type"),
  reason: z.string().trim().min(1, "Select a reason"),
  quantity: z.coerce
    .number({ invalid_type_error: "Enter a quantity" })
    .int("Quantity must be a whole number")
    .positive("Quantity must be greater than zero"),
  /** Display-only snapshot taken from the product lookup. */
  productCode: z.string().optional(),
  productName: z.string().optional(),
  mrp: z.number().nullable().optional(),
  purchaseRate: z.number().nullable().optional(),
  availableQuantity: z.number().nullable().optional(),
})

const formSchema = z
  .object({
    godownUuid: z.string().min(1, "Select a godown"),
    adjustmentDate: z.string().min(1, "Select an adjustment date"),
    transactionType: z.enum(["OPENING_STOCK", "STOCK_IN", "STOCK_OUT"]),
    /** UI-only default applied to new product rows (no API field). */
    defaultStockType: z.string().min(1, "Select a default stock type"),
    remarks: z
      .string()
      .trim()
      .max(1000, "Remarks must not exceed 1000 characters")
      .optional(),
    documentNumber: z
      .string()
      .trim()
      .max(120, "Document number must not exceed 120 characters")
      .optional(),
    lines: z.array(lineSchema).min(1, "Add at least one product"),
  })
  .superRefine((values, ctx) => {
    const seen = new Map<string, number>()
    values.lines.forEach((line, index) => {
      if (!line.productUuid || !line.stockType) return
      const key = `${line.productUuid}:${line.stockType}`
      const first = seen.get(key)
      if (first !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lines", index, "stockType"],
          message: "This product and stock type is already added",
        })
      } else {
        seen.set(key, index)
      }
    })
  })

type FormValues = z.infer<typeof formSchema>

type Draft = {
  product: ScopedProduct | null
  stockType: string
  reason: string
  quantity: string
  searchBy: ScopedProductSearchBy
}

function defaultValues(
  godownUuid?: string | null,
  defaultStockType = "S"
): FormValues {
  return {
    godownUuid: godownUuid ?? "",
    adjustmentDate: businessDateToday(),
    transactionType: "STOCK_IN",
    defaultStockType,
    remarks: "",
    documentNumber: "",
    lines: [],
  }
}

function directionFor(type: StockTransactionType): StockDirection {
  return TRANSACTION_TYPES.find((item) => item.value === type)?.direction ?? "IN"
}

function defaultReasonFor(type: StockTransactionType): string {
  return type === "OPENING_STOCK" ? "Opening Stock" : ""
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  distributorUuid: string
  /** Preselect the godown filter, when one is active on the list. */
  defaultGodownUuid?: string | null
  onCreated?: (document: StockDocument) => void
}

export function StockAdjustmentFormDialog({
  open,
  onOpenChange,
  companyUuid,
  distributorUuid,
  defaultGodownUuid,
  onCreated,
}: Props) {
  const [discardOpen, setDiscardOpen] = useState(false)
  const createMutation = useCreateStockAdjustment(companyUuid, distributorUuid)
  const reasonsQuery = useStockAdjustmentReasons(companyUuid, distributorUuid)

  const reasonOptions = useMemo(() => {
    const reasons = reasonsQuery.data?.length
      ? reasonsQuery.data
      : FALLBACK_REASONS
    return reasons
      .filter((reason) => reason !== "Import")
      .map((reason) => ({ value: reason, label: reason }))
  }, [reasonsQuery.data])

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: defaultValues(defaultGodownUuid),
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "lines",
  })

  const godownUuid = useWatch({ control, name: "godownUuid" })
  const transactionType = useWatch({ control, name: "transactionType" })
  const adjustmentDate = useWatch({ control, name: "adjustmentDate" })
  const lines = useWatch({ control, name: "lines" })
  const direction = directionFor(transactionType)

  /**
   * The branch belongs to the distributor in scope — the logged-in
   * distributor for distributor logins — so it is loaded once and shown
   * read-only for the whole document, independent of the godown picked.
   *
   * Distributor logins are denied the branches API (403), so they read the
   * same branch code off that distributor's godowns instead.
   */
  const isDistributorUser = useAuthStore(
    (state) => state.session?.user?.actorType === "DISTRIBUTOR_USER"
  )
  const branchesQuery = useDistributorBranches(
    companyUuid,
    distributorUuid,
    { page: 0, size: 50 },
    { enabled: !isDistributorUser }
  )
  const godownsQuery = useGodowns(
    companyUuid,
    distributorUuid,
    { status: "ACTIVE", page: 0, size: 100 },
    { enabled: !isDistributorUser }
  )

  const branchCode = useMemo(() => {
    const branches = branchesQuery.data?.content ?? []
    const branch =
      branches.find((item) => item.isPrimary) ??
      branches.find((item) => item.status === "ACTIVE") ??
      branches[0]
    if (branch?.branchCode) return branch.branchCode

    const godowns = godownsQuery.data?.content ?? []
    const godown =
      godowns.find((item) => item.isMain) ??
      godowns.find((item) => item.isDefault) ??
      godowns[0]
    return godown?.branchCode ?? godown?.distributorBranchCode ?? "—"
  }, [branchesQuery.data?.content, godownsQuery.data?.content])
  const branchCodeLoading = branchesQuery.isLoading || godownsQuery.isLoading

  const [draft, setDraft] = useState<Draft>({
    product: null,
    stockType: "S",
    reason: "",
    quantity: "1",
    searchBy: "ALL",
  })
  const [draftError, setDraftError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    reset(defaultValues(defaultGodownUuid))
    // Resetting the local draft alongside the form mirrors the dialog open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft({
      product: null,
      stockType: "S",
      reason: "",
      quantity: "1",
      searchBy: "ALL",
    })
    setDraftError(null)
  }, [open, defaultGodownUuid, reset])

  const availabilityQuery = useAvailableQuantity(
    companyUuid,
    distributorUuid,
    {
      godown: godownUuid,
      product: draft.product?.productUuid,
      stockType: draft.stockType as StockTypeCode,
    },
    {
      enabled: !!godownUuid && !!draft.product && !!draft.stockType,
    }
  )
  const draftAvailable = availabilityQuery.data?.quantity ?? null
  const draftQuantity = Number(draft.quantity)
  const draftGross =
    draft.product?.purchaseRate != null && Number.isFinite(draftQuantity)
      ? draft.product.purchaseRate * draftQuantity
      : null

  const totals = useMemo(() => {
    const totalQuantity = (lines ?? []).reduce(
      (sum, line) => sum + (Number(line?.quantity) || 0),
      0
    )
    const totalGrossValue = (lines ?? []).reduce((sum, line) => {
      const rate = line?.purchaseRate
      const quantity = Number(line?.quantity)
      if (rate == null || !Number.isFinite(quantity)) return sum
      return sum + rate * quantity
    }, 0)
    const linesWithoutRate = (lines ?? []).filter(
      (line) => line?.purchaseRate == null
    ).length
    return { totalQuantity, totalGrossValue, linesWithoutRate }
  }, [lines])

  const closeWithoutPrompt = () => {
    reset(defaultValues(defaultGodownUuid))
    onOpenChange(false)
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      onOpenChange(true)
      return
    }
    if (isDirty || fields.length > 0) {
      setDiscardOpen(true)
      return
    }
    closeWithoutPrompt()
  }

  const handleAddProduct = () => {
    if (!draft.product) {
      setDraftError("Select a product to add.")
      return
    }
    if (!draft.stockType) {
      setDraftError("Select a stock type.")
      return
    }
    if (!draft.reason) {
      setDraftError("Select a reason for this product.")
      return
    }
    const quantity = Number(draft.quantity)
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setDraftError("Enter a whole quantity greater than zero.")
      return
    }
    const duplicate = (lines ?? []).some(
      (line) =>
        line?.productUuid === draft.product?.productUuid &&
        line?.stockType === draft.stockType
    )
    if (duplicate) {
      setDraftError("This product and stock type is already added.")
      return
    }

    const product = draft.product
    append({
      productUuid: product.productUuid,
      stockType: draft.stockType,
      reason: draft.reason,
      quantity,
      productCode: product.distributorProductCode ?? product.code,
      productName: product.name,
      mrp: product.mrp ?? null,
      purchaseRate: product.purchaseRate ?? null,
      availableQuantity: draftAvailable,
    })
    setDraftError(null)
    setDraft((prev) => ({
      ...prev,
      product: null,
      reason: defaultReasonFor(transactionType),
      quantity: "1",
    }))
  }

  const onSubmit = (values: FormValues) => {
    const reasons = Array.from(
      new Set(values.lines.map((line) => line.reason.trim()))
    )
    const input: CreateStockAdjustmentRequest = {
      godownUuid: values.godownUuid,
      adjustmentDate: values.adjustmentDate,
      direction: directionFor(values.transactionType),
      transactionType: values.transactionType,
      // The header reason is required by the backend; summarise the line reasons.
      reason: reasons.length === 1 ? reasons[0] : "Other",
      remarks: values.remarks?.trim() || undefined,
      documentNumber: values.documentNumber?.trim() || undefined,
      lines: values.lines.map((line) => ({
        productUuid: line.productUuid,
        stockType: line.stockType as StockTypeCode,
        quantity: line.quantity,
        reason: line.reason.trim(),
      })),
    }

    createMutation.mutate(input, {
      onSuccess: (document) => {
        toast.success(
          `${document.referenceNo} created in PENDING — stock is updated after approval.`,
          { duration: 7000 }
        )
        reset(defaultValues(defaultGodownUuid))
        onCreated?.(document)
        onOpenChange(false)
      },
      onError: (error) => {
        applyApiFieldErrors(error, setError)
        toast.error(
          getApiErrorMessage(error, "Could not create stock adjustment")
        )
      },
    })
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>New stock adjustment</DialogTitle>
            <DialogDescription>
              Record an opening stock, stock-in or stock-out correction against
              a distributor godown. Manual adjustments are created as PENDING
              and do not change balances until a company user approves them.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-6"
            noValidate
          >
            <section className="flex flex-col gap-3">
              <SectionHeading
                title="Document"
                description="To change a stock type (e.g. Saleable to Un-Saleable), create one Stock Out and one Stock In adjustment. Each needs approval."
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field>
                  <FieldLabel>Distributor branch code</FieldLabel>
                  <Input
                    readOnly
                    className="bg-muted/40"
                    value={branchCodeLoading ? "Loading…" : branchCode}
                    placeholder="Loaded from distributor"
                  />
                </Field>
                <Field>
                  <FieldLabel>Date</FieldLabel>
                  <Input
                    readOnly
                    aria-label="Adjustment date"
                    className="bg-muted/40"
                    value={formatDate(adjustmentDate)}
                    placeholder="Today"
                  />
                </Field>
                <Controller
                  control={control}
                  name="transactionType"
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel>{requiredLabel("Transaction type")}</FieldLabel>
                      <Select
                        items={TRANSACTION_TYPES.map((item) => ({
                          value: item.value,
                          label: item.label,
                        }))}
                        value={field.value}
                        onValueChange={(value: string | null) => {
                          if (!value) return
                          field.onChange(value)
                          setDraft((prev) =>
                            value === "OPENING_STOCK" && !prev.reason
                              ? { ...prev, reason: "Opening Stock" }
                              : prev
                          )
                        }}
                      >
                        <SelectTrigger aria-invalid={!!fieldState.error}>
                          <SelectValue placeholder="Select transaction type" />
                        </SelectTrigger>
                        <SelectContent>
                          {TRANSACTION_TYPES.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="godownUuid"
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel>{requiredLabel("Godown")}</FieldLabel>
                      <GodownCombobox
                        companyUuid={companyUuid}
                        distributorUuid={distributorUuid}
                        activeOnly
                        value={field.value || null}
                        onValueChange={(value) => {
                          field.onChange(value ?? "")
                          setDraft((prev) => ({
                            ...prev,
                            product: null,
                            quantity: "1",
                          }))
                        }}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="defaultStockType"
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel>
                        {requiredLabel("Stock Type From")}
                      </FieldLabel>
                      <StockTypeSelect
                        companyUuid={companyUuid}
                        distributorUuid={distributorUuid}
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value)
                          setDraft((prev) =>
                            prev.product
                              ? prev
                              : { ...prev, stockType: value }
                          )
                        }}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
                <FormTextField
                  control={control}
                  name="documentNumber"
                  label="User reference no."
                  placeholder="Reference number"
                  maxLength={120}
                />
                <Field>
                  <FieldLabel>Reference number</FieldLabel>
                  <Input
                    readOnly
                    value="Generated after submission"
                    className="bg-muted/40 text-muted-foreground"
                  />
                </Field>
                <FormTextareaField
                  control={control}
                  name="remarks"
                  label="Remarks"
                  placeholder="Optional notes for this adjustment"
                  rows={2}
                  maxLength={1000}
                  className="lg:col-span-2"
                />
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <SectionHeading
                title="Add product"
                description="Batch codes are not allowed on manual adjustments. Search is scoped to the selected godown."
              />

              <div className="grid gap-3 rounded-lg border bg-muted/10 p-3 lg:grid-cols-12">
                <div className="lg:col-span-2">
                  <Field>
                    <FieldLabel>Search by</FieldLabel>
                    <Select
                      items={SEARCH_BY_ITEMS}
                      value={draft.searchBy}
                      onValueChange={(value: string | null) => {
                        if (!value) return
                        setDraft((prev) => ({
                          ...prev,
                          searchBy: value as ScopedProductSearchBy,
                        }))
                      }}
                    >
                      <SelectTrigger aria-label="Product search field">
                        <SelectValue placeholder="All" />
                      </SelectTrigger>
                      <SelectContent>
                        {SEARCH_BY_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="lg:col-span-7">
                  <Field>
                    <FieldLabel>{requiredLabel("Product search")}</FieldLabel>
                    <ScopedProductCombobox
                      companyUuid={companyUuid}
                      distributorUuid={distributorUuid}
                      godownUuid={godownUuid}
                      searchBy={draft.searchBy}
                      value={draft.product?.productUuid ?? null}
                      onValueChange={(_, item) =>
                        setDraft((prev) => ({
                          ...prev,
                          product: item ?? null,
                        }))
                      }
                      disabled={!godownUuid}
                    />
                  </Field>
                </div>
                <div className="lg:col-span-3">
                  <Field>
                    <FieldLabel>{requiredLabel("Stock Type To")}</FieldLabel>
                    <StockTypeSelect
                      companyUuid={companyUuid}
                      distributorUuid={distributorUuid}
                      value={draft.stockType}
                      onValueChange={(value) =>
                        setDraft((prev) => ({ ...prev, stockType: value }))
                      }
                    />
                  </Field>
                </div>
                <div className="lg:col-span-3">
                  <Field>
                    <FieldLabel>{requiredLabel("Reason")}</FieldLabel>
                    <Select
                      items={reasonOptions}
                      value={draft.reason}
                      onValueChange={(value: string | null) => {
                        if (!value) return
                        setDraft((prev) => ({ ...prev, reason: value }))
                      }}
                      disabled={reasonsQuery.isLoading}
                    >
                      <SelectTrigger aria-label="Line reason">
                        <SelectValue
                          placeholder={
                            reasonsQuery.isLoading
                              ? "Loading reasons…"
                              : "Select reason"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {reasonOptions.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="lg:col-span-2">
                  <Field>
                    <FieldLabel>{requiredLabel("Quantity")}</FieldLabel>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={draft.quantity}
                      onChange={(event) =>
                        setDraft((prev) => ({
                          ...prev,
                          quantity: event.target.value,
                        }))
                      }
                    />
                  </Field>
                </div>
                <div className="lg:col-span-2">
                  <Field>
                    <FieldLabel>Available quantity</FieldLabel>
                    <Input
                      readOnly
                      className="bg-muted/40"
                      value={
                        draft.product
                          ? availabilityQuery.isFetching
                            ? "Checking…"
                            : draftAvailable != null
                              ? String(draftAvailable)
                              : "—"
                          : ""
                      }
                      placeholder="Select product"
                    />
                  </Field>
                </div>
                <div className="lg:col-span-2">
                  <Field>
                    <FieldLabel>Gross value</FieldLabel>
                    <Input
                      readOnly
                      className="bg-muted/40"
                      value={formatCurrency(draftGross)}
                      placeholder="—"
                    />
                  </Field>
                </div>
                <div className="flex items-end lg:col-span-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleAddProduct}
                    disabled={!godownUuid}
                  >
                    <Plus className="mr-2 size-4" /> Add product
                  </Button>
                </div>
                {draftError ? (
                  <p className="text-sm text-destructive lg:col-span-12">
                    {draftError}
                  </p>
                ) : null}
                {direction === "OUT" &&
                draft.product &&
                draftAvailable != null &&
                draftQuantity > draftAvailable ? (
                  <p className="text-sm text-destructive lg:col-span-12">
                    Only {draftAvailable} available for this stock type —
                    approval will fail with INSUFFICIENT_STOCK.
                  </p>
                ) : null}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium">Added product details</h3>
                  <p className="text-xs text-muted-foreground">
                    Review all products and final quantities before submitting.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{fields.length} products</Badge>
                  <Badge variant="outline">
                    Qty {formatNumber(totals.totalQuantity)}
                  </Badge>
                  <Badge variant="outline">
                    Gross {formatCurrency(totals.totalGrossValue)}
                  </Badge>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[920px] text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Sr.</th>
                      <th className="px-3 py-2 text-left font-medium">
                        Product code
                      </th>
                      <th className="px-3 py-2 text-left font-medium">
                        Product name
                      </th>
                      <th className="px-3 py-2 text-left font-medium">Batch</th>
                      <th className="px-3 py-2 text-right font-medium">MRP</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Gross value
                      </th>
                      <th className="px-3 py-2 text-left font-medium">
                        Stock type
                      </th>
                      <th className="px-3 py-2 text-left font-medium">Reason</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Available qty
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Adjustment qty
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Final qty
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fields.map((field, index) => {
                      const line = lines?.[index]
                      const quantity = Number(line?.quantity)
                      const available = line?.availableQuantity
                      const gross =
                        line?.purchaseRate != null &&
                        Number.isFinite(quantity)
                          ? line.purchaseRate * quantity
                          : null
                      const finalQuantity =
                        available == null || !Number.isFinite(quantity)
                          ? null
                          : direction === "OUT"
                            ? available - quantity
                            : available + quantity

                      return (
                        <tr key={field.id} className="border-t align-top">
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {index + 1}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs">
                            {line?.productCode ?? "—"}
                          </td>
                          <td className="px-3 py-2 font-medium">
                            {line?.productName ?? "—"}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            —
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatCurrency(line?.mrp)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatCurrency(gross)}
                          </td>
                          <td className="px-3 py-2">
                            {stockTypeName(line?.stockType)}
                          </td>
                          <td className="px-3 py-2">
                            <Controller
                              control={control}
                              name={`lines.${index}.reason`}
                              render={({ field: reasonField, fieldState }) => (
                                <div className="flex flex-col gap-1">
                                  <Select
                                    items={reasonOptions}
                                    value={reasonField.value}
                                    onValueChange={(value: string | null) => {
                                      if (value) reasonField.onChange(value)
                                    }}
                                  >
                                    <SelectTrigger
                                      aria-invalid={!!fieldState.error}
                                      aria-label="Line reason"
                                      className="min-w-36"
                                    >
                                      <SelectValue placeholder="Select reason" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {reasonOptions.map((item) => (
                                        <SelectItem
                                          key={item.value}
                                          value={item.value}
                                        >
                                          {item.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FieldError errors={[fieldState.error]} />
                                </div>
                              )}
                            />
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatNumber(available)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Controller
                              control={control}
                              name={`lines.${index}.quantity`}
                              render={({ field: quantityField, fieldState }) => (
                                <div className="flex flex-col items-end gap-1">
                                  <Input
                                    type="number"
                                    min={1}
                                    step={1}
                                    aria-invalid={!!fieldState.error}
                                    className="ml-auto w-20 text-right"
                                    aria-label={`Adjustment quantity for ${
                                      line?.productName ?? "row"
                                    }`}
                                    value={quantityField.value ?? ""}
                                    onChange={(event) =>
                                      quantityField.onChange(event.target.value)
                                    }
                                    onBlur={quantityField.onBlur}
                                  />
                                  <FieldError
                                    errors={[fieldState.error]}
                                    className="text-right text-xs"
                                  />
                                </div>
                              )}
                            />
                          </td>
                          <td
                            className={`px-3 py-2 text-right tabular-nums ${
                              finalQuantity != null && finalQuantity < 0
                                ? "font-medium text-destructive"
                                : ""
                            }`}
                          >
                            {formatNumber(finalQuantity)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ${
                                line?.productName ?? "product"
                              }`}
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                    {fields.length === 0 ? (
                      <tr>
                        <td
                          colSpan={12}
                          className="px-3 py-8 text-center text-sm text-muted-foreground"
                        >
                          Add at least one product to continue.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                  {fields.length > 0 ? (
                    <tfoot className="border-t bg-muted/20 text-xs">
                      <tr>
                        <td colSpan={5} className="px-3 py-2 text-right font-medium">
                          Totals
                        </td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">
                          {formatCurrency(totals.totalGrossValue)}
                        </td>
                        <td colSpan={2} />
                        <td className="px-3 py-2 text-right font-medium tabular-nums">
                          —
                        </td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">
                          {formatNumber(totals.totalQuantity)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>

              {errors.lines?.root?.message ? (
                <p className="text-sm text-destructive">
                  {errors.lines.root.message}
                </p>
              ) : null}
              {totals.linesWithoutRate > 0 ? (
                <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {totals.linesWithoutRate} line
                  {totals.linesWithoutRate === 1 ? " has" : "s have"} no
                  purchase rate — gross value will be blank for those lines.
                </p>
              ) : null}
            </section>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <TriangleAlert
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              {direction === "OUT"
                ? "Stock Out reduces quantity across batches and is checked again at approval."
                : "Stock In adds quantity to the batch-less pool."}{" "}
              The adjustment is saved as PENDING for everyone. A company user
              with approval rights must approve it before stock moves.
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={createMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || fields.length === 0}
              >
                {createMutation.isPending ? (
                  <Spinner className="mr-2 size-4" />
                ) : null}
                Create adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard this adjustment?"
        description="The values you entered will be lost."
        confirmLabel="Discard"
        variant="destructive"
        onConfirm={() => {
          setDiscardOpen(false)
          closeWithoutPrompt()
        }}
      />
    </>
  )
}

function SectionHeading({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  )
}

function formatNumber(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return "—"
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value)
}
