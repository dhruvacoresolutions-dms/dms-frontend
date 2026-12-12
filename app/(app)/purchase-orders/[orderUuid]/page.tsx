"use client"

import { use, useState } from "react"
import { useAuthStore } from "@/stores/auth-store"
import { FileText } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { LoadingState } from "@/components/common/LoadingState"
import { ErrorState } from "@/components/common/ErrorState"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RouteGate } from "@/components/auth/RouteGate"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format"
import { usePrimaryOrder } from "@/features/primary-orders/hooks/use-primary-order"
import { usePrimaryOrderStatus } from "@/features/primary-orders/hooks/use-primary-order-status"
import { getPrimaryOrderInvoice } from "@/features/primary-orders/api/primary-order.api"
import {
  ChangeStatusDialog,
  CancelOrderDialog,
  ChangeRequestDialog,
  ModifyOrderDialog,
  ResolveChangeRequestDialog,
} from "@/features/primary-orders/components/PrimaryOrderActionDialogs"
import {
  ADMIN_STATUS_MOVES,
  CANCELLABLE_STATUSES,
  MODIFIABLE_STATUSES,
  type PrimaryOrderChangeRequest,
  type PrimaryOrderItem,
} from "@/features/primary-orders/api/primary-order.types"

type DialogKind =
  | "status"
  | "modify"
  | "cancel"
  | "modification-request"
  | "cancellation-request"
  | null

export default function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ orderUuid: string }>
}) {
  return (
    <RouteGate permission={PERMISSIONS.PRIMARY_ORDER.VIEW}>
      <PurchaseOrderDetailContent params={params} />
    </RouteGate>
  )
}

function InfoBox({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-lg border p-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{title}</p>
      {children}
    </div>
  )
}

function PurchaseOrderDetailContent({
  params,
}: {
  params: Promise<{ orderUuid: string }>
}) {
  const { orderUuid } = use(params)
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [dialog, setDialog] = useState<DialogKind>(null)
  const [resolveTarget, setResolveTarget] =
    useState<PrimaryOrderChangeRequest | null>(null)
  const [invoiceLoading, setInvoiceLoading] = useState(false)

  const {
    data: order,
    isLoading,
    error,
    refetch,
  } = usePrimaryOrder(companyUuid, orderUuid)
  const { data: statusView } = usePrimaryOrderStatus(companyUuid, orderUuid)

  if (isLoading) return <LoadingState message="Loading purchase order..." />
  if (error || !order) return <ErrorState onRetry={refetch} />

  const canChangeStatus = (ADMIN_STATUS_MOVES[order.status] ?? []).length > 0
  const canModify = MODIFIABLE_STATUSES.includes(order.status)
  const canCancel = CANCELLABLE_STATUSES.includes(order.status)

  const handleInvoice = async () => {
    if (invoiceLoading) return
    try {
      setInvoiceLoading(true)
      await getPrimaryOrderInvoice(order.orderUuid)
      toast.success("Invoice is available")
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Invoice not available yet"))
    } finally {
      setInvoiceLoading(false)
    }
  }

  const itemColumns: DataTableColumn<PrimaryOrderItem>[] = [
    {
      id: "lineNo",
      header: "#",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.lineNo}</span>
      ),
    },
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.original.productName}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {row.original.productCode}
          </p>
        </div>
      ),
    },
    {
      id: "qty",
      header: "Qty",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.orderedQuantity}</span>
      ),
    },
    {
      id: "price",
      header: "Unit price",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatCurrency(row.original.unitPrice)}
        </span>
      ),
    },
    {
      id: "taxRate",
      header: "Tax rate",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.taxRate != null ? `${row.original.taxRate}%` : "—"}
        </span>
      ),
    },
    {
      id: "tax",
      header: "Tax",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatCurrency(row.original.taxAmount)}
        </span>
      ),
    },
    {
      id: "total",
      header: "Line total",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatCurrency(row.original.lineTotal)}
        </span>
      ),
    },
  ]

  const supplierAddress = [
    order.supplier.addressLine1,
    order.supplier.addressLine2,
    order.supplier.addressLine3,
    order.supplier.pincode,
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        backHref="/purchase-orders"
        title={order.orderNumber}
        description={formatDate(order.orderDate)}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <Button
              variant="outline"
              onClick={handleInvoice}
              disabled={invoiceLoading}
            >
              <FileText className="mr-2 size-4" />
              {invoiceLoading ? "Checking..." : "Invoice"}
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {canChangeStatus ? (
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.MANAGE}>
            <Button variant="outline" onClick={() => setDialog("status")}>
              Change status
            </Button>
          </PermissionGate>
        ) : null}
        {canModify ? (
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.MANAGE}>
            <Button variant="outline" onClick={() => setDialog("modify")}>
              Modify lines
            </Button>
          </PermissionGate>
        ) : null}
        {canCancel ? (
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.MANAGE}>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => setDialog("cancel")}
            >
              Cancel order
            </Button>
          </PermissionGate>
        ) : null}
        {canModify ? (
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.CHANGE_REQUEST}>
            <Button
              variant="ghost"
              onClick={() => setDialog("modification-request")}
            >
              Request modification
            </Button>
          </PermissionGate>
        ) : null}
        {canCancel ? (
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.CHANGE_REQUEST}>
            <Button
              variant="ghost"
              onClick={() => setDialog("cancellation-request")}
            >
              Request cancellation
            </Button>
          </PermissionGate>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InfoBox title="Distributor">
          <p className="font-medium">{order.distributor.name}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {order.distributor.code}
          </p>
        </InfoBox>
        <InfoBox title="Supplier">
          <p className="font-medium">{order.supplier.name}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {order.supplier.code}
          </p>
          {supplierAddress ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {supplierAddress}
            </p>
          ) : null}
        </InfoBox>
        <InfoBox title="Summary">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Gross</dt>
            <dd className="text-right tabular-nums">
              {formatCurrency(order.grossAmount)}
            </dd>
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="text-right tabular-nums">
              {formatCurrency(order.discountAmount)}
            </dd>
            <dt className="text-muted-foreground">Tax</dt>
            <dd className="text-right tabular-nums">
              {formatCurrency(order.taxAmount)}
            </dd>
            <dt className="font-medium">Total</dt>
            <dd className="text-right font-medium tabular-nums">
              {formatCurrency(order.totalAmount)}
            </dd>
            <dt className="text-muted-foreground">Qty / lines</dt>
            <dd className="text-right tabular-nums">
              {order.totalQuantity} / {order.itemCount}
            </dd>
            <dt className="text-muted-foreground">SAP sync</dt>
            <dd className="text-right">{order.sapSyncStatus}</dd>
            <dt className="text-muted-foreground">SAP reference</dt>
            <dd className="text-right">{order.sapOrderReference ?? "—"}</dd>
            <dt className="text-muted-foreground">Source</dt>
            <dd className="text-right">
              {order.sourceChannel === "ADMIN_WEB" ? "Admin web" : "SFA mobile"}
            </dd>
          </dl>
        </InfoBox>
      </div>

      {order.remarks ? (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Remarks:</span>{" "}
          {order.remarks}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Items</h2>
        <DataTable
          columns={itemColumns}
          data={order.items}
          getRowId={(item) => `${item.lineNo}-${item.productUuid}`}
          empty={{ title: "No items", description: "This order has no lines." }}
        />
      </div>

      {order.changeRequests.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Change requests</h2>
          <div className="flex flex-col gap-2">
            {order.changeRequests.map((cr) => (
              <div
                key={cr.changeRequestUuid}
                className="flex flex-wrap items-start gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {cr.type === "MODIFICATION"
                      ? "Modification"
                      : "Cancellation"}
                    <Badge variant="outline" className="ml-2">
                      {cr.status.toLowerCase()}
                    </Badge>
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">
                    {cr.details}
                  </p>
                  {cr.resolutionNote ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Resolution: {cr.resolutionNote}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(cr.createdAt)}
                  </p>
                </div>
                {cr.status === "OPEN" ? (
                  <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.MANAGE}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setResolveTarget(cr)}
                    >
                      Resolve
                    </Button>
                  </PermissionGate>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Status history</h2>
        <div className="rounded-lg border p-3">
          <ul className="flex flex-col gap-2 text-xs">
            {(statusView?.history ?? order.statusHistory).map(
              (entry, index) => (
                <li key={index} className="flex flex-col">
                  <span className="font-medium">
                    {entry.previousStatus
                      ? `${entry.previousStatus.toLowerCase()} → `
                      : ""}
                    {entry.currentStatus.toLowerCase()}
                    {entry.reason ? ` · ${entry.reason}` : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDateTime(entry.changedAt)}
                  </span>
                </li>
              )
            )}
          </ul>
        </div>
      </div>

      <ChangeStatusDialog
        open={dialog === "status"}
        onOpenChange={(open) => !open && setDialog(null)}
        companyUuid={companyUuid}
        order={order}
      />
      <ModifyOrderDialog
        open={dialog === "modify"}
        onOpenChange={(open) => !open && setDialog(null)}
        companyUuid={companyUuid}
        order={order}
      />
      <CancelOrderDialog
        open={dialog === "cancel"}
        onOpenChange={(open) => !open && setDialog(null)}
        companyUuid={companyUuid}
        order={order}
      />
      <ChangeRequestDialog
        open={dialog === "modification-request"}
        onOpenChange={(open) => !open && setDialog(null)}
        companyUuid={companyUuid}
        order={order}
        mode="MODIFICATION"
      />
      <ChangeRequestDialog
        open={dialog === "cancellation-request"}
        onOpenChange={(open) => !open && setDialog(null)}
        companyUuid={companyUuid}
        order={order}
        mode="CANCELLATION"
      />
      <ResolveChangeRequestDialog
        open={!!resolveTarget}
        onOpenChange={(open) => !open && setResolveTarget(null)}
        companyUuid={companyUuid}
        changeRequest={resolveTarget}
      />
    </div>
  )
}
