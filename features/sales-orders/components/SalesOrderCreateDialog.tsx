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
import { useCreateSalesOrder } from "../hooks/use-create-sales-order"
import { SalesOrderCustomerCombobox } from "./SalesOrderCustomerCombobox"
import {
  SalesOrderLinesEditor,
  hasValidSalesLines,
  type EditableSalesLine,
} from "./SalesOrderLinesEditor"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  distributorUuid: string
  onCreated?: (orderUuid: string) => void
}

function newClientRequestId(): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  return `so-${suffix}`
}

export function SalesOrderCreateDialog({
  open,
  onOpenChange,
  companyUuid,
  distributorUuid,
  onCreated,
}: Props) {
  const mutation = useCreateSalesOrder(companyUuid, distributorUuid)
  const [customerUuid, setCustomerUuid] = React.useState<string | null>(null)
  const [salesmanUuid, setSalesmanUuid] = React.useState<string | null>(null)
  const [poReference, setPoReference] = React.useState("")
  const [lines, setLines] = React.useState<EditableSalesLine[]>([])
  const [clientRequestId, setClientRequestId] =
    React.useState(newClientRequestId)
  const [wasOpen, setWasOpen] = React.useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setClientRequestId(newClientRequestId())
      setCustomerUuid(null)
      setSalesmanUuid(null)
      setPoReference("")
      setLines([])
    }
  }

  const handleSubmit = () => {
    if (!customerUuid) {
      toast.error("Select a customer")
      return
    }
    if (!salesmanUuid) {
      toast.error("Select a salesman")
      return
    }
    if (!hasValidSalesLines(lines)) {
      toast.error("Add at least one line with quantity 1 or more")
      return
    }
    mutation.mutate(
      {
        customerUuid,
        salesmanEmployeeUuid: salesmanUuid,
        poReference: poReference.trim() || undefined,
        clientRequestId,
        items: lines.map((l) => ({
          productUuid: l.productUuid,
          orderedQty: Math.trunc(l.quantity),
        })),
      },
      {
        onSuccess: (order) => {
          toast.success(`Order ${order.orderNumber} created`)
          onOpenChange(false)
          onCreated?.(order.orderUuid)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Create failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New sales order</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>
                Customer <span className="text-destructive">*</span>
              </Label>
              <SalesOrderCustomerCombobox
                companyUuid={companyUuid}
                value={customerUuid}
                onValueChange={(v) => setCustomerUuid(v)}
                placeholder="Select customer"
              />
            </div>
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
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="so-po-reference">PO reference</Label>
            <Input
              id="so-po-reference"
              maxLength={255}
              value={poReference}
              onChange={(e) => setPoReference(e.target.value)}
              placeholder="Optional customer PO number"
            />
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
              {mutation.isPending ? "Creating..." : "Create order"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
