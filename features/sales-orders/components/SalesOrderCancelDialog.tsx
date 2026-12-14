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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useCancelSalesOrder } from "../hooks/use-cancel-sales-order"
import { useSalesOrderCancelReasons } from "../hooks/use-sales-order-cancel-reasons"
import type { SalesOrderDetail } from "../api/sales-order.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  distributorUuid: string
  order: SalesOrderDetail | null
}

export function SalesOrderCancelDialog({
  open,
  onOpenChange,
  companyUuid,
  distributorUuid,
  order,
}: Props) {
  const mutation = useCancelSalesOrder(companyUuid, distributorUuid)
  const { data: reasons = [] } = useSalesOrderCancelReasons(
    companyUuid,
    distributorUuid
  )
  const [reasonCode, setReasonCode] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setReasonCode("")
      setRemarks("")
    }
  }

  if (!order) return null

  const handleSubmit = () => {
    if (!reasonCode) {
      toast.error("Select a cancellation reason")
      return
    }
    mutation.mutate(
      {
        orderUuid: order.orderUuid,
        input: {
          reasonCode,
          remarks: remarks.trim() || undefined,
          version: order.version,
        },
      },
      {
        onSuccess: () => {
          toast.success("Order cancelled")
          onOpenChange(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Cancel failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancel order · {order.orderNumber}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>
              Reason <span className="text-destructive">*</span>
            </Label>
            <Select
              value={reasonCode}
              onValueChange={(v) => v && setReasonCode(v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent className="p-2">
                {reasons.map((r) => (
                  <SelectItem key={r.code} value={r.code}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="so-cancel-remarks">Remarks</Label>
            <Textarea
              id="so-cancel-remarks"
              rows={3}
              maxLength={1000}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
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
            <Button
              variant="destructive"
              onClick={handleSubmit}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Cancelling..." : "Cancel order"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
