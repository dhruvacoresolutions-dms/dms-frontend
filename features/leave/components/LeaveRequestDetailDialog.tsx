"use client"

import * as React from "react"
import { Check, X } from "lucide-react"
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
import { formatDate, formatDateTime } from "@/lib/format"
import { toast } from "sonner"
import { useLeaveRequest } from "../hooks/use-leave-request"
import { useApproveLeaveRequest } from "../hooks/use-approve-leave-request"
import { useRejectLeaveRequest } from "../hooks/use-reject-leave-request"
import type { AdminLeaveRequest } from "../api/leave.types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companyUuid: string
  request: AdminLeaveRequest | null
}

export function LeaveRequestDetailDialog({
  open,
  onOpenChange,
  companyUuid,
  request,
}: Props) {
  const { data, isLoading, error, refetch } = useLeaveRequest(
    companyUuid,
    open ? request?.uuid : null,
    { enabled: open }
  )
  const approveMutation = useApproveLeaveRequest(companyUuid)
  const rejectMutation = useRejectLeaveRequest(companyUuid)

  const [confirmApprove, setConfirmApprove] = React.useState(false)
  const [rejecting, setRejecting] = React.useState(false)
  const [comment, setComment] = React.useState("")

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setConfirmApprove(false)
      setRejecting(false)
      setComment("")
    }
    onOpenChange(next)
  }

  if (!request) return null

  const record = data ?? request
  const isPending = record.status === "PENDING"

  const handleApprove = () => {
    approveMutation.mutate(
      { requestUuid: record.uuid },
      {
        onSuccess: (result) => {
          toast.success(
            result.balanceAfter != null
              ? `Leave approved · balance after: ${result.balanceAfter}`
              : "Leave approved"
          )
          handleOpenChange(false)
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Approve failed")),
      }
    )
  }

  const handleReject = () => {
    const trimmed = comment.trim()
    if (!trimmed) {
      toast.error("A comment is required to reject")
      return
    }
    rejectMutation.mutate(
      { requestUuid: record.uuid, comment: trimmed },
      {
        onSuccess: () => {
          toast.success("Leave rejected")
          handleOpenChange(false)
        },
        onError: (err) => toast.error(getApiErrorMessage(err, "Reject failed")),
      }
    )
  }

  const employee = record.employee

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Leave request</DialogTitle>
            <DialogDescription>
              {employee?.name ?? "Employee"} · {record.leaveType.name}
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Spinner className="size-6" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-6 text-sm">
              <p className="text-muted-foreground">
                {getApiErrorMessage(error, "Failed to load the request")}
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
                  Applied {formatDateTime(record.createdAt)}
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
                  <dt className="text-xs text-muted-foreground">Leave type</dt>
                  <dd>
                    {record.leaveType.name}
                    <span className="text-muted-foreground">
                      {" "}
                      · {record.leaveType.code}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Period</dt>
                  <dd>
                    {formatDate(record.fromDate)} → {formatDate(record.toDate)}
                    {record.halfDay
                      ? ` · ${record.halfDaySession === "SECOND_HALF" ? "Second half" : "First half"}`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Days</dt>
                  <dd className="tabular-nums">{record.days}</dd>
                </div>
                {record.status !== "PENDING" ? (
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Reviewed by
                    </dt>
                    <dd>
                      {record.reviewedByName ?? "—"}
                      {record.reviewedAt
                        ? ` · ${formatDateTime(record.reviewedAt)}`
                        : ""}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="rounded-lg border p-3">
                <p className="mb-1 text-xs font-medium text-muted-foreground">
                  Reason
                </p>
                <p className="text-sm whitespace-pre-wrap">
                  {record.reason || "—"}
                </p>
              </div>

              {record.reviewComment ? (
                <div className="rounded-lg border p-3">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    Review comment
                  </p>
                  <p className="text-sm whitespace-pre-wrap">
                    {record.reviewComment}
                  </p>
                </div>
              ) : null}

              {data?.history && data.history.length > 0 ? (
                <div className="rounded-lg border p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    History
                  </p>
                  <ul className="flex flex-col gap-2 text-xs">
                    {data.history.map((entry, index) => (
                      <li key={index} className="flex flex-col">
                        <span className="font-medium">
                          {entry.action.toLowerCase()}
                          {entry.byName ? ` · ${entry.byName}` : ""}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDateTime(entry.at)}
                          {entry.comment ? ` · ${entry.comment}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {isPending ? (
                rejecting ? (
                  <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
                    <Label htmlFor="leave-reject-comment">
                      Rejection comment
                    </Label>
                    <Textarea
                      id="leave-reject-comment"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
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
                    <PermissionGate permission={PERMISSIONS.LEAVE.APPROVE}>
                      <Button
                        variant="outline"
                        onClick={() => setRejecting(true)}
                        disabled={approveMutation.isPending}
                      >
                        <X className="mr-2 size-4" /> Reject
                      </Button>
                    </PermissionGate>
                    <PermissionGate permission={PERMISSIONS.LEAVE.APPROVE}>
                      <Button
                        onClick={() => setConfirmApprove(true)}
                        disabled={approveMutation.isPending}
                      >
                        <Check className="mr-2 size-4" /> Approve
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
        title="Approve this leave request?"
        description="Approved days are debited from the employee's balance."
        confirmLabel="Approve"
        isLoading={approveMutation.isPending}
        onConfirm={handleApprove}
      />
    </>
  )
}
