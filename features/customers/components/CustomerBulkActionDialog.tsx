"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { toast } from "sonner"
import { useBulkCustomerAction } from "../hooks/use-bulk-customer-action"
import type {
  BulkCustomerActionResponse,
  CustomerBulkAction,
} from "../api/customer.types"

export type BulkActionCustomerRef = {
  uuid: string
  customerCode?: string | null
  shopName?: string | null
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  action: CustomerBulkAction
  customers: BulkActionCustomerRef[]
  onDone?: () => void
}

export function CustomerBulkActionDialog({
  open,
  onOpenChange,
  companyUuid,
  action,
  customers,
  onDone,
}: Props) {
  const mutation = useBulkCustomerAction(companyUuid)
  const [reason, setReason] = React.useState("")
  const [result, setResult] = React.useState<BulkCustomerActionResponse | null>(
    null
  )

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setReason("")
      setResult(null)
    }
    onOpenChange(next)
  }

  const isApprove = action === "APPROVE"

  const handleRun = () => {
    if (customers.length === 0) return
    mutation.mutate(
      {
        action,
        customerUuids: customers.map((c) => c.uuid),
        reason: reason.trim() || undefined,
      },
      {
        onSuccess: (data) => setResult(data),
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Bulk action failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isApprove
              ? `Approve ${customers.length} customer${customers.length === 1 ? "" : "s"}`
              : `Submit ${customers.length} customer${customers.length === 1 ? "" : "s"}`}
          </DialogTitle>
        </DialogHeader>

        {result ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              {result.succeeded.length} succeeded · {result.failed.length}{" "}
              failed of {result.requested}
            </p>
            {result.succeeded.length > 0 ? (
              <div className="rounded-lg border p-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Succeeded
                </p>
                <ul className="flex flex-col gap-1 text-sm">
                  {result.succeeded.map((s) => (
                    <li
                      key={s.customerUuid}
                      className="flex items-center gap-2"
                    >
                      <span className="font-mono text-xs">
                        {s.customerCode}
                      </span>
                      <Badge variant="outline">
                        {s.lifecycleStatus.toLowerCase()}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {result.failed.length > 0 ? (
              <div className="rounded-lg border border-destructive/40 p-3">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  Failed
                </p>
                <ul className="flex flex-col gap-1 text-sm">
                  {result.failed.map((f) => (
                    <li key={f.customerUuid}>
                      <span className="font-mono text-xs">
                        {f.customerCode}
                      </span>{" "}
                      <span className="text-muted-foreground">{f.reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  onDone?.()
                  handleOpenChange(false)
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              {isApprove
                ? "Each customer is approved on its own. Customers without a resolved territory are reported as failed."
                : "Each customer is submitted on its own; failures are reported per customer."}
            </p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bulk-action-reason">
                Reason{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Textarea
                id="bulk-action-reason"
                rows={3}
                maxLength={2000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button onClick={handleRun} disabled={mutation.isPending}>
                {mutation.isPending
                  ? "Processing..."
                  : isApprove
                    ? "Approve customers"
                    : "Submit customers"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
