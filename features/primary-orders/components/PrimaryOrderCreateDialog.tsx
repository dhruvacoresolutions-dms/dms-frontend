"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { SearchInput } from "@/components/common/SearchInput"
import { EntityCombobox } from "@/components/common/EntityCombobox"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatCurrency } from "@/lib/format"
import { useDistributorOptions } from "../hooks/use-distributor-options"
import { useSupplierOptions } from "../hooks/use-supplier-options"
import { useProductOptions } from "../hooks/use-product-options"
import { useCreatePrimaryOrder } from "../hooks/use-create-primary-order"
import {
  PrimaryOrderLinesEditor,
  hasValidLines,
  toOrderLines,
  type EditableLine,
} from "./PrimaryOrderLinesEditor"
import type { ProductOption } from "../api/primary-order.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  onCreated?: (orderUuid: string) => void
}

function newClientReference(): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  return `po-${suffix}`
}

export function PrimaryOrderCreateDialog({
  open,
  onOpenChange,
  companyUuid,
  onCreated,
}: Props) {
  const [distributorUuid, setDistributorUuid] = React.useState<string | null>(
    null
  )
  const [distributorSearch, setDistributorSearch] = React.useState("")
  const [supplierUuid, setSupplierUuid] = React.useState<string | null>(null)
  const [productSearch, setProductSearch] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const [lines, setLines] = React.useState<EditableLine[]>([])
  const [clientReference, setClientReference] =
    React.useState(newClientReference)
  const [openTick, setOpenTick] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(false)

  // Reset the form when the dialog opens (render-adjust, no effect).
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setOpenTick((t) => t + 1)
      setClientReference(newClientReference())
      setDistributorUuid(null)
      setDistributorSearch("")
      setSupplierUuid(null)
      setProductSearch("")
      setRemarks("")
      setLines([])
    }
  }

  const distributorsQuery = useDistributorOptions(
    companyUuid,
    distributorSearch || undefined
  )
  const suppliersQuery = useSupplierOptions(companyUuid, distributorUuid)
  const productsQuery = useProductOptions(companyUuid, {
    distributorUuid,
    supplierUuid,
    q: productSearch || undefined,
    page: 0,
    size: 50,
  })
  const createMutation = useCreatePrimaryOrder(companyUuid)

  const distributorOptions = React.useMemo(
    () =>
      (distributorsQuery.data ?? []).map((d) => ({
        id: d.distributorUuid,
        label: d.name,
        sub: `${d.distributorCode} · ${d.mappedSuppliers} supplier${d.mappedSuppliers === 1 ? "" : "s"}`,
      })),
    [distributorsQuery.data]
  )
  const selectedDistributor = React.useMemo(
    () => distributorOptions.find((o) => o.id === distributorUuid) ?? null,
    [distributorOptions, distributorUuid]
  )

  const supplierOptions = React.useMemo(
    () =>
      (suppliersQuery.data ?? []).map((s) => ({
        id: s.supplierUuid,
        label: s.name,
        sub: s.supplierCode,
      })),
    [suppliersQuery.data]
  )
  const selectedSupplierOption = React.useMemo(
    () => supplierOptions.find((o) => o.id === supplierUuid) ?? null,
    [supplierOptions, supplierUuid]
  )
  const selectedSupplier = React.useMemo(
    () =>
      (suppliersQuery.data ?? []).find((s) => s.supplierUuid === supplierUuid),
    [suppliersQuery.data, supplierUuid]
  )

  const products: ProductOption[] = productsQuery.data?.content ?? []
  const addedIds = React.useMemo(
    () => new Set(lines.map((l) => l.productUuid)),
    [lines]
  )

  const handleSubmit = () => {
    if (!distributorUuid) {
      toast.error("Select a distributor")
      return
    }
    if (!supplierUuid) {
      toast.error("Select a supplier")
      return
    }
    if (!hasValidLines(lines)) {
      toast.error("Add at least one line with quantity 1 or more")
      return
    }
    createMutation.mutate(
      {
        clientReference,
        distributorUuid,
        supplierUuid,
        remarks: remarks.trim() || undefined,
        items: toOrderLines(lines),
      },
      {
        onSuccess: (created) => {
          toast.success(
            created.replayed
              ? `Order ${created.orderNumber} already existed (replayed)`
              : `Order ${created.orderNumber} created`
          )
          onOpenChange(false)
          onCreated?.(created.orderUuid)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Create failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New purchase order</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>
                Distributor <span className="text-destructive">*</span>
              </Label>
              <EntityCombobox
                companyUuid={companyUuid}
                value={distributorUuid}
                onValueChange={(v) => {
                  setDistributorUuid(v)
                  setSupplierUuid(null)
                  setLines([])
                }}
                options={distributorOptions}
                selectedOption={selectedDistributor}
                loading={distributorsQuery.isLoading}
                placeholder="Select distributor"
                emptyText="No distributors found."
                onSearchChange={setDistributorSearch}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>
                Supplier <span className="text-destructive">*</span>
              </Label>
              <EntityCombobox
                companyUuid={companyUuid}
                value={supplierUuid}
                onValueChange={(v) => {
                  setSupplierUuid(v)
                  setLines([])
                }}
                options={supplierOptions}
                selectedOption={selectedSupplierOption}
                loading={suppliersQuery.isLoading}
                disabled={!distributorUuid}
                placeholder={
                  distributorUuid
                    ? "Select supplier"
                    : "Select a distributor first"
                }
                emptyText="No mapped suppliers for this distributor."
              />
            </div>
          </div>

          {selectedSupplier &&
          (selectedSupplier.addressLine1 || selectedSupplier.pincode) ? (
            <p className="text-xs text-muted-foreground">
              {[
                selectedSupplier.addressLine1,
                selectedSupplier.addressLine2,
                selectedSupplier.addressLine3,
                selectedSupplier.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : null}

          {supplierUuid ? (
            <div className="flex flex-col gap-2">
              <Label>
                Products <span className="text-destructive">*</span>
              </Label>
              <SearchInput
                key={openTick}
                placeholder="Search products..."
                defaultValue=""
                onChange={setProductSearch}
              />
              <div className="max-h-56 overflow-y-auto rounded-lg border">
                {productsQuery.isLoading ? (
                  <div className="flex justify-center py-6">
                    <Spinner className="size-5" />
                  </div>
                ) : products.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">
                    No products found.
                  </p>
                ) : (
                  products.map((p) => {
                    const added = addedIds.has(p.productUuid)
                    return (
                      <div
                        key={p.productUuid}
                        className="flex items-center gap-2 border-b p-2 last:border-b-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {p.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {p.productCode}
                            {p.purchaseRate != null
                              ? ` · ${formatCurrency(p.purchaseRate)}`
                              : ""}
                            {p.taxRate != null ? ` · ${p.taxRate}% tax` : ""}
                          </p>
                          {p.size || p.brandName || p.oemPartNumber ? (
                            <p className="text-xs text-muted-foreground">
                              {[
                                p.size,
                                p.brandName,
                                p.oemPartNumber
                                  ? `OEM ${p.oemPartNumber}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>
                        {!p.orderable ? (
                          <Badge variant="outline">No purchase rate</Badge>
                        ) : added ? (
                          <Badge variant="secondary">Added</Badge>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setLines((prev) => [
                                ...prev,
                                {
                                  productUuid: p.productUuid,
                                  name: p.name,
                                  code: p.productCode,
                                  quantity: 1,
                                },
                              ])
                            }
                          >
                            <Plus className="mr-1 size-3.5" /> Add
                          </Button>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label>Lines</Label>
            <PrimaryOrderLinesEditor
              lines={lines}
              onChange={setLines}
              disabled={createMutation.isPending}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="po-remarks">Remarks</Label>
            <Textarea
              id="po-remarks"
              rows={2}
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional note for this order"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create order"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
