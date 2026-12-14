"use client"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { useUpdateSalesOrder } from "../hooks/use-update-sales-order"
import {
  SalesOrderLinesEditor,
  hasValidSalesLines,
  type EditableSalesLine,
} from "./SalesOrderLinesEditor"
import type { SalesOrderDetail } from "../api/sales-order.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  distributorUuid: string
  order: SalesOrderDetail | null
}

export function SalesOrderEditDialog({
  open,
  onOpenChange,
  companyUuid,
  distributorUuid,
  order,
}: Props) {
  const mutation = useUpdateSalesOrder(companyUuid, distributorUuid)
  const [lines, setLines] = React.useState<EditableSalesLine[]>([])
  const [salesmanUuid, setSalesmanUuid] = React.useState<string | null>(null)
  const [poReference, setPoReference] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && order) {
      setLines(
        order.items.map((i) => ({
          productUuid: i.productUuid,
          name: i.productName,
          code: i.productCode,
          quantity: i.orderedQty,
        }))
      )
      setSalesmanUuid(order.salesmanEmployeeUuid ?? null)
      setPoReference(order.poReference ?? "")
    }
  }

  if (!order) return null

  const handleSubmit = () => {
    if (!salesmanUuid) {
      toast.error("Select a salesman")
      return
    }
    if (!hasValidSalesLines(lines)) {
      toast.error("Keep at least one line with quantity 1 or more")
      return
    }
    mutation.mutate(
      {
        orderUuid: order.orderUuid,
        input: {
          items: lines.map((l) => ({
            productUuid: l.productUuid,
            quantity: Math.trunc(l.quantity),
          })),
          salesmanEmployeeUuid: salesmanUuid,
          poReference: poReference.trim() || undefined,
          version: order.version,
        },
      },
      {
        onSuccess: () => {
          toast.success("Order updated")
          onOpenChange(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Update failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit order · {order.orderNumber}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>
                Salesman <span className="text-destructive">*</span>
              </Label>
              <EmployeeCombobox
                companyUuid={companyUuid}
                value={salesmanUuid}
                onValueChange={(v) => setSalesmanUuid(v)}
                placeholder="Select salesman"
                size={100}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="so-edit-po-reference">PO reference</Label>
              <Input
                id="so-edit-po-reference"
                maxLength={255}
                value={poReference}
                onChange={(e) => setPoReference(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>
              Lines <span className="text-destructive">*</span>
            </Label>
            <SalesOrderLinesEditor
              companyUuid={companyUuid}
              lines={lines}
              onChange={setLines}
              disabled={mutation.isPending}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
