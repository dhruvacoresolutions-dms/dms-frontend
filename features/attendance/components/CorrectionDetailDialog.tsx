"use client"

import * as React from "react"
import { format, parseISO } from "date-fns"
import { Check, Undo2, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ConfirmDialog } from "@/components/common/ConfirmDialog"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { toast } from "sonner"
import { useCorrection } from "../hooks/use-correction"
import { useApproveCorrection } from "../hooks/use-approve-correction"
import { useRejectCorrection } from "../hooks/use-reject-correction"
import { useRevokeCorrection } from "../hooks/use-revoke-correction"
import type { AdminCorrection } from "../api/attendance.types"

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—"
  const parsed = parseISO(iso)
  if (Number.isNaN(parsed.getTime())) return "—"
  return format(parsed, "dd MMM yyyy, hh:mm a")
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  /** Row from the queue; the dialog re-reads it for the audit trail. */
  correction: AdminCorrection | null
}

export function CorrectionDetailDialog({
  open,
  onOpenChange,
  companyUuid,
  correction,
}: Props) {
  const { data, isLoading, error, refetch } = useCorrection(
    companyUuid,
    open ? correction?.uuid : null,
    { enabled: open }
  )
  const approveMutation = useApproveCorrection(companyUuid)
  const rejectMutation = useRejectCorrection(companyUuid)
  const revokeMutation = useRevokeCorrection(companyUuid)

  const [confirmApprove, setConfirmApprove] = React.useState(false)
  const [rejecting, setRejecting] = React.useState(false)
  const [revoking, setRevoking] = React.useState(false)
  const [reason, setReason] = React.useState("")

  // Reset transient decision state on close instead of in an effect.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setConfirmApprove(false)
      setRejecting(false)
      setRevoking(false)
      setReason("")
    }
    onOpenChange(next)
  }

  if (!correction) return null

  const record = data ?? correction
  const isPending = record.status === "PENDING"

  const handleApprove = () => {
    approveMutation.mutate(record.uuid, {
      onSuccess: () => {
        toast.success("Correction approved")
        setConfirmApprove(false)
        handleOpenChange(false)
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Approve failed"))
      },
    })
  }

  const handleReject = () => {
    const trimmed = reason.trim()
    if (!trimmed) {
      toast.error("A reason is required to reject")
      return
    }
    rejectMutation.mutate(
      { correctionUuid: record.uuid, reason: trimmed },
      {
        onSuccess: () => {
          toast.success("Correction rejected")
          handleOpenChange(false)
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Reject failed"))
        },
      }
    )
  }

  const handleRevoke = () => {
    const trimmed = reason.trim()
    if (!trimmed) {
      toast.error("A reason is required to revoke")
      return
    }
    revokeMutation.mutate(
      { correctionUuid: record.uuid, reason: trimmed },
      {
        onSuccess: () => {
          toast.success("Correction revoked")
          handleOpenChange(false)
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Revoke failed"))
        },
      }
    )
  }

  const employee = record.employee
  const canRevoke =
    record.status === "APPROVED" || record.status === "REJECTED"

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Attendance correction</DialogTitle>
            <DialogDescription>
              {employee?.name ?? "Employee"} ·{" "}
              {format(parseISO(record.businessDate), "dd MMM yyyy")}
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Spinner className="size-6" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-6 text-sm">
              <p className="text-muted-foreground">
                {getApiErrorMessage(error, "Failed to load the correction")}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <StatusBadge status={record.status} />
                <span className="text-xs text-muted-foreground">
                  Requested {formatDateTime(record.createdAt)}
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Employee</dt>
                  <dd>
                    {employee?.name ?? "—"}
                    {employee?.employeeCode ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · {employee.employeeCode}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Department</dt>
                  <dd>{employee?.department ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Requested check-in
                  </dt>
                  <dd>{formatDateTime(record.requestedCheckInAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Requested check-out
                  </dt>
                  <dd>{formatDateTime(record.requestedCheckOutAt)}</dd>
                </div>
              </dl>

              <div className="rounded-lg border p-3">
                <p className="mb-1 text-xs font-medium text-muted-foreground">
                  Employee reason
                </p>
                <p className="text-sm whitespace-pre-wrap">
                  {record.reason || "—"}
                </p>
              </div>

              {record.status !== "PENDING" ? (
                <div className="rounded-lg border p-3">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    Decision
                  </p>
                  <p className="text-sm">
                    {record.reviewedByName ? `${record.reviewedByName} · ` : ""}
                    {formatDateTime(record.reviewedAt ?? record.decidedAt)}
                    {record.reviewComment || record.decisionReason
                      ? ` · ${record.reviewComment ?? record.decisionReason}`
                      : ""}
                  </p>
                </div>
              ) : null}

              {data?.audit && data.audit.length > 0 ? (
                <div className="rounded-lg border p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Audit trail
                  </p>
                  <ul className="flex flex-col gap-2 text-xs">
                    {data.audit.map((event, index) => (
                      <li key={index} className="flex flex-col">
                        <span className="font-medium">
                          {event.summary || event.action}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDateTime(event.at)}
                          {event.actorType ? ` · ${event.actorType}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {isPending ? (
                rejecting ? (
                  <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
                    <Label htmlFor="correction-reject-reason">
                      Rejection reason
                    </Label>
                    <Textarea
                      id="correction-reject-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      placeholder="Tell the employee why this request is rejected"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRejecting(false)}
                        disabled={rejectMutation.isPending}
                      >
                        Back
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleReject}
                        disabled={rejectMutation.isPending}
                      >
                        {rejectMutation.isPending
                          ? "Rejecting..."
                          : "Confirm reject"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end gap-2">
                    <PermissionGate
                      permission={PERMISSIONS.ATTENDANCE.CORRECTION_MANAGE}
                    >
                      <Button
                        variant="outline"
                        onClick={() => setRejecting(true)}
                        disabled={approveMutation.isPending}
                      >
                        <X className="mr-2 size-4" /> Reject
                      </Button>
                    </PermissionGate>
                    <PermissionGate
                      permission={PERMISSIONS.ATTENDANCE.CORRECTION_MANAGE}
                    >
                      <Button
                        onClick={() => setConfirmApprove(true)}
                        disabled={approveMutation.isPending}
                      >
                        <Check className="mr-2 size-4" /> Approve
                      </Button>
                    </PermissionGate>
                  </div>
                )
              ) : canRevoke ? (
                revoking ? (
                  <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
                    <Label htmlFor="correction-revoke-reason">
                      Revocation reason
                    </Label>
                    <Textarea
                      id="correction-revoke-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      placeholder="Why is this decision being withdrawn?"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setRevoking(false)}
                        disabled={revokeMutation.isPending}
                      >
                        Back
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleRevoke}
                        disabled={revokeMutation.isPending}
                      >
                        {revokeMutation.isPending
                          ? "Revoking..."
                          : "Confirm revoke"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <PermissionGate
                      permission={PERMISSIONS.ATTENDANCE.CORRECTION_REVOKE}
                    >
                      <Button
                        variant="outline"
                        onClick={() => setRevoking(true)}
                      >
                        <Undo2 className="mr-2 size-4" /> Revoke decision
                      </Button>
                    </PermissionGate>
                  </div>
                )
              ) : null}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmApprove}
        onOpenChange={setConfirmApprove}
        title="Approve this correction?"
        description="The requested times are applied to the employee's attendance record."
        confirmLabel="Approve"
        isLoading={approveMutation.isPending}
        onConfirm={handleApprove}
      />
    </>
  )
}
