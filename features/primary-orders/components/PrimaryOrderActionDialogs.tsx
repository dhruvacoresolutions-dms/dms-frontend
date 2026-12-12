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
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { useChangePrimaryOrderStatus } from "../hooks/use-change-primary-order-status"
import { useModifyPrimaryOrder } from "../hooks/use-modify-primary-order"
import { useCancelPrimaryOrder } from "../hooks/use-cancel-primary-order"
import { useRequestModification } from "../hooks/use-request-modification"
import { useRequestCancellation } from "../hooks/use-request-cancellation"
import { useResolveChangeRequest } from "../hooks/use-resolve-change-request"
import {
  PrimaryOrderLinesEditor,
  hasValidLines,
  toOrderLines,
  type EditableLine,
} from "./PrimaryOrderLinesEditor"
import {
  ADMIN_STATUS_MOVES,
  type ChangeDecision,
  type PrimaryOrderChangeRequest,
  type PrimaryOrderDetail,
  type PrimaryOrderStatus,
} from "../api/primary-order.types"

function statusLabel(status: string): string {
  return status.toLowerCase().replaceAll("_", " ")
}

function DialogActions({
  open,
  onOpenChange,
  companyUuid,
  order,
  title,
  children,
  onClose,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  order: PrimaryOrderDetail
  title: string
  children: React.ReactNode
  onClose?: () => void
}) {
  void companyUuid
  void order
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose?.()
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

function Footer({
  pending,
  onCancel,
  submitLabel,
  onSubmit,
}: {
  pending: boolean
  onCancel: () => void
  submitLabel: string
  onSubmit: () => void
}) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onCancel} disabled={pending}>
        Cancel
      </Button>
      <Button onClick={onSubmit} disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
    </div>
  )
}

type OrderDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  order: PrimaryOrderDetail | null
}

export function ChangeStatusDialog({
  open,
  onOpenChange,
  companyUuid,
  order,
}: OrderDialogProps) {
  const mutation = useChangePrimaryOrderStatus(companyUuid)
  const [target, setTarget] = React.useState<PrimaryOrderStatus | "">("")
  const [reason, setReason] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTarget("")
      setReason("")
    }
  }

  if (!order) return null
  const moves = ADMIN_STATUS_MOVES[order.status] ?? []
  const reasonRequired = target === "REJECTED" || target === "SYNC_FAILED"

  const handleSubmit = () => {
    if (!target) {
      toast.error("Select the new status")
      return
    }
    if (reasonRequired && !reason.trim()) {
      toast.error("A reason is required for this status")
      return
    }
    mutation.mutate(
      {
        orderUuid: order.orderUuid,
        input: {
          status: target,
          reason: reason.trim() || undefined,
          version: order.version,
        },
      },
      {
        onSuccess: () => {
          toast.success("Status updated")
          onOpenChange(false)
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Status change failed")),
      }
    )
  }

  return (
    <DialogActions
      open={open}
      onOpenChange={onOpenChange}
      companyUuid={companyUuid}
      order={order}
      title={`Change status · ${order.orderNumber}`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>
            New status <span className="text-destructive">*</span>
          </Label>
          <Select
            value={target}
            onValueChange={(v) => v && setTarget(v as PrimaryOrderStatus)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent className="p-2">
              {moves.map((s) => (
                <SelectItem key={s} value={s}>
                  {statusLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="po-status-reason">
            Reason{" "}
            {reasonRequired ? (
              <span className="text-destructive">*</span>
            ) : (
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            )}
          </Label>
          <Textarea
            id="po-status-reason"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <Footer
          pending={mutation.isPending}
          onCancel={() => onOpenChange(false)}
          submitLabel="Change status"
          onSubmit={handleSubmit}
        />
      </div>
    </DialogActions>
  )
}

export function ModifyOrderDialog({
  open,
  onOpenChange,
  companyUuid,
  order,
}: OrderDialogProps) {
  const mutation = useModifyPrimaryOrder(companyUuid)
  const [lines, setLines] = React.useState<EditableLine[]>([])
  const [reason, setReason] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && order) {
      setLines(
        order.items.map((i) => ({
          productUuid: i.productUuid,
          name: i.productName,
          code: i.productCode,
          quantity: i.orderedQuantity,
        }))
      )
      setReason("")
    }
  }

  if (!order) return null

  const handleSubmit = () => {
    if (!hasValidLines(lines)) {
      toast.error("Keep at least one line with quantity 1 or more")
      return
    }
    if (!reason.trim()) {
      toast.error("A reason is required to modify this order")
      return
    }
    mutation.mutate(
      {
        orderUuid: order.orderUuid,
        input: {
          items: toOrderLines(lines),
          reason: reason.trim(),
          version: order.version,
        },
      },
      {
        onSuccess: () => {
          toast.success("Order modified")
          onOpenChange(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Modify failed")),
      }
    )
  }

  return (
    <DialogActions
      open={open}
      onOpenChange={onOpenChange}
      companyUuid={companyUuid}
      order={order}
      title={`Modify order · ${order.orderNumber}`}
    >
      <div className="flex flex-col gap-4">
        <PrimaryOrderLinesEditor
          lines={lines}
          onChange={setLines}
          disabled={mutation.isPending}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="po-modify-reason">
            Reason <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="po-modify-reason"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <Footer
          pending={mutation.isPending}
          onCancel={() => onOpenChange(false)}
          submitLabel="Modify order"
          onSubmit={handleSubmit}
        />
      </div>
    </DialogActions>
  )
}

export function CancelOrderDialog({
  open,
  onOpenChange,
  companyUuid,
  order,
}: OrderDialogProps) {
  const mutation = useCancelPrimaryOrder(companyUuid)
  const [reason, setReason] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setReason("")
  }

  if (!order) return null

  const handleSubmit = () => {
    if (!reason.trim()) {
      toast.error("A reason is required to cancel this order")
      return
    }
    mutation.mutate(
      {
        orderUuid: order.orderUuid,
        input: { reason: reason.trim(), version: order.version },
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
    <DialogActions
      open={open}
      onOpenChange={onOpenChange}
      companyUuid={companyUuid}
      order={order}
      title={`Cancel order · ${order.orderNumber}`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="po-cancel-reason">
            Reason <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="po-cancel-reason"
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <Footer
          pending={mutation.isPending}
          onCancel={() => onOpenChange(false)}
          submitLabel="Cancel order"
          onSubmit={handleSubmit}
        />
      </div>
    </DialogActions>
  )
}

export function ChangeRequestDialog({
  open,
  onOpenChange,
  companyUuid,
  order,
  mode,
}: OrderDialogProps & { mode: "MODIFICATION" | "CANCELLATION" }) {
  const modificationMutation = useRequestModification(companyUuid)
  const cancellationMutation = useRequestCancellation(companyUuid)
  const mutation =
    mode === "MODIFICATION" ? modificationMutation : cancellationMutation

  const [details, setDetails] = React.useState("")
  const [includeLines, setIncludeLines] = React.useState(false)
  const [lines, setLines] = React.useState<EditableLine[]>([])
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && order) {
      setDetails("")
      setIncludeLines(false)
      setLines(
        order.items.map((i) => ({
          productUuid: i.productUuid,
          name: i.productName,
          code: i.productCode,
          quantity: i.orderedQuantity,
        }))
      )
    }
  }

  if (!order) return null
  const isModification = mode === "MODIFICATION"

  const handleSubmit = () => {
    if (!details.trim()) {
      toast.error("Details are required")
      return
    }
    if (isModification && includeLines && !hasValidLines(lines)) {
      toast.error("Revised lines need quantity 1 or more")
      return
    }
    const onSuccess = () => {
      toast.success(
        isModification ? "Modification requested" : "Cancellation requested"
      )
      onOpenChange(false)
    }
    const onError = (err: unknown) =>
      toast.error(getApiErrorMessage(err, "Request failed"))
    if (isModification) {
      modificationMutation.mutate(
        {
          orderUuid: order.orderUuid,
          input: {
            details: details.trim(),
            items: includeLines ? toOrderLines(lines) : undefined,
          },
        },
        { onSuccess, onError }
      )
    } else {
      cancellationMutation.mutate(
        { orderUuid: order.orderUuid, input: { details: details.trim() } },
        { onSuccess, onError }
      )
    }
  }

  return (
    <DialogActions
      open={open}
      onOpenChange={onOpenChange}
      companyUuid={companyUuid}
      order={order}
      title={`${isModification ? "Request modification" : "Request cancellation"} · ${order.orderNumber}`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="po-change-details">
            Details <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="po-change-details"
            rows={4}
            maxLength={2000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={
              isModification
                ? "What should change on this order?"
                : "Why should this order be cancelled?"
            }
          />
        </div>
        {isModification ? (
          <>
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={includeLines}
                onCheckedChange={setIncludeLines}
              />
              Include revised lines (applied if approved)
            </label>
            {includeLines ? (
              <PrimaryOrderLinesEditor
                lines={lines}
                onChange={setLines}
                disabled={mutation.isPending}
              />
            ) : null}
          </>
        ) : null}
        <Footer
          pending={mutation.isPending}
          onCancel={() => onOpenChange(false)}
          submitLabel={isModification ? "Send request" : "Send request"}
          onSubmit={handleSubmit}
        />
      </div>
    </DialogActions>
  )
}

export function ResolveChangeRequestDialog({
  open,
  onOpenChange,
  companyUuid,
  changeRequest,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  changeRequest: PrimaryOrderChangeRequest | null
}) {
  const mutation = useResolveChangeRequest(companyUuid)
  const [decision, setDecision] = React.useState<ChangeDecision>("APPROVE")
  const [note, setNote] = React.useState("")
  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDecision("APPROVE")
      setNote("")
    }
  }

  if (!changeRequest) return null

  const handleSubmit = () => {
    if (!note.trim()) {
      toast.error("A resolution note is required")
      return
    }
    mutation.mutate(
      {
        changeRequestUuid: changeRequest.changeRequestUuid,
        input: { decision, resolutionNote: note.trim() },
      },
      {
        onSuccess: () => {
          toast.success("Change request resolved")
          onOpenChange(false)
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Resolve failed")),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Resolve {changeRequest.type.toLowerCase()} request
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <p className="rounded-lg border p-3 text-sm whitespace-pre-wrap">
            {changeRequest.details}
          </p>
          {changeRequest.type === "MODIFICATION" ? (
            <p className="text-xs text-muted-foreground">
              Approving applies the requested lines stored with this request.
            </p>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label>Decision</Label>
            <Select
              value={decision}
              onValueChange={(v) => v && setDecision(v as ChangeDecision)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="p-2">
                <SelectItem value="APPROVE">Approve</SelectItem>
                <SelectItem value="REJECT">Reject</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="po-resolve-note">
              Resolution note <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="po-resolve-note"
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <Footer
            pending={mutation.isPending}
            onCancel={() => onOpenChange(false)}
            submitLabel="Resolve request"
            onSubmit={handleSubmit}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
