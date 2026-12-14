"use client"

import { use, useState } from "react"
import { useAuthStore } from "@/stores/auth-store"
import { Pencil, Ban } from "lucide-react"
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
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format"
import { useSalesOrder } from "@/features/sales-orders/hooks/use-sales-order"
import { useEmployee } from "@/features/employees/hooks/use-employee"
import { SalesOrderEditDialog } from "@/features/sales-orders/components/SalesOrderEditDialog"
import { SalesOrderCancelDialog } from "@/features/sales-orders/components/SalesOrderCancelDialog"
import type { SalesOrderItem } from "@/features/sales-orders/api/sales-order.types"

export default function SalesOrderDetailPage({
  params,
}: {
  params: Promise<{ distributorUuid: string; orderUuid: string }>
}) {
  return (
    <RouteGate permission={PERMISSIONS.ORDER.VIEW}>
      <SalesOrderDetailContent params={params} />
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

function SalesOrderDetailContent({
  params,
}: {
  params: Promise<{ distributorUuid: string; orderUuid: string }>
}) {
  const { distributorUuid, orderUuid } = use(params)
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [editOpen, setEditOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  const { data: order, isLoading, error, refetch } = useSalesOrder(
    companyUuid,
    distributorUuid,
    orderUuid
  )
  const { data: salesman } = useEmployee(
    companyUuid,
    order?.salesmanEmployeeUuid ?? ""
  )

  if (isLoading) return <LoadingState message="Loading sales order..." />
  if (error || !order) return <ErrorState onRetry={refetch} />

  const itemColumns: DataTableColumn<SalesOrderItem>[] = [
    {
      id: "lineNo",
      header: "#",
      cell: ({ row }) => <span className="tabular-nums">{row.original.lineNo}</span>,
    },
    {
      id: "product",
      header: "Product",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate font-medium">
            {row.original.productName}
            {row.original.isFreeGoods ? (
              <Badge variant="secondary" className="ml-2">Free</Badge>
            ) : null}
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            {row.original.productCode}
            {row.original.uom ? ` · ${row.original.uom}` : ""}
          </p>
        </div>
      ),
    },
    {
      id: "qty",
      header: "Qty",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.orderedQty}</span>
      ),
    },
    {
      id: "billedQty",
      header: "Billed",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.billedQty}</span>
      ),
    },
    {
      id: "rate",
      header: "Rate",
      cell: ({ row }) => (
        <span className="tabular-nums">{formatCurrency(row.original.rate)}</span>
      ),
    },
    {
      id: "gst",
      header: "GST",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.gstPercent}%</span>
      ),
    },
    {
      id: "tax",
      header: "Tax",
      cell: ({ row }) => (
        <span className="tabular-nums">{formatCurrency(row.original.taxAmount)}</span>
      ),
    },
    {
      id: "total",
      header: "Line total",
      cell: ({ row }) => (
        <span className="tabular-nums">{formatCurrency(row.original.lineTotal)}</span>
      ),
    },
  ]

  const address = order.shippingAddress
  const addressText = address
    ? [
        address.addressLine1,
        address.addressLine2,
        address.city,
        address.state,
        address.pincode,
      ]
        .filter(Boolean)
        .join(", ")
    : ""

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        backHref="/sales-orders"
        title={order.orderNumber}
        description={formatDate(order.orderDate)}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            {order.canEdit ? (
              <PermissionGate permission={PERMISSIONS.ORDER.UPDATE}>
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <Pencil className="mr-2 size-4" /> Edit order
                </Button>
              </PermissionGate>
            ) : null}
            {order.canCancel ? (
              <PermissionGate permission={PERMISSIONS.ORDER.CANCEL}>
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setCancelOpen(true)}
                >
                  <Ban className="mr-2 size-4" /> Cancel order
                </Button>
              </PermissionGate>
            ) : null}
          </div>
        }
      />

      {order.status === "CANCELLED" ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          Cancelled
          {order.cancelReasonCode
            ? ` · ${order.cancelReasonCode.replaceAll("_", " ").toLowerCase()}`
            : ""}
          {order.cancelRemarks ? ` — ${order.cancelRemarks}` : ""}
          {order.cancelledAt ? ` · ${formatDateTime(order.cancelledAt)}` : ""}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InfoBox title="Customer">
          <p className="font-medium">{order.shopName}</p>
          <p className="font-mono text-xs text-muted-foreground">
            {order.customerCode}
          </p>
          {address ? (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{address.label}:</span>{" "}
              {addressText}
            </p>
          ) : null}
        </InfoBox>
        <InfoBox title="Order">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Type</dt>
            <dd className="text-right capitalize">{order.orderType.toLowerCase()}</dd>
            <dt className="text-muted-foreground">Source</dt>
            <dd className="text-right">
              {order.source === "SFA" ? "SFA app" : "Manual (DMS)"}
            </dd>
            <dt className="text-muted-foreground">Tier</dt>
            <dd className="text-right capitalize">
              {order.orderTier?.toLowerCase() ?? "—"}
            </dd>
            <dt className="text-muted-foreground">Salesman</dt>
            <dd className="text-right">{salesman?.fullName ?? "—"}</dd>
            <dt className="text-muted-foreground">PO reference</dt>
            <dd className="text-right">{order.poReference ?? "—"}</dd>
            {order.sfaReference ? (
              <>
                <dt className="text-muted-foreground">SFA reference</dt>
                <dd className="text-right">{order.sfaReference}</dd>
              </>
            ) : null}
            <dt className="text-muted-foreground">Created</dt>
            <dd className="text-right">{formatDateTime(order.createdAt)}</dd>
          </dl>
        </InfoBox>
        <InfoBox title="Summary">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Gross</dt>
            <dd className="text-right tabular-nums">{formatCurrency(order.grossAmount)}</dd>
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="text-right tabular-nums">{formatCurrency(order.discountAmount)}</dd>
            <dt className="text-muted-foreground">Tax</dt>
            <dd className="text-right tabular-nums">{formatCurrency(order.taxAmount)}</dd>
            <dt className="font-medium">Total</dt>
            <dd className="text-right font-medium tabular-nums">{formatCurrency(order.totalAmount)}</dd>
          </dl>
        </InfoBox>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">Items</h2>
        <DataTable
          columns={itemColumns}
          data={order.items}
          getRowId={(item) => `${item.lineNo}-${item.productUuid}`}
          empty={{ title: "No items", description: "This order has no lines." }}
        />
      </div>

      <SalesOrderEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        companyUuid={companyUuid}
        distributorUuid={distributorUuid}
        order={order}
      />
      <SalesOrderCancelDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        companyUuid={companyUuid}
        distributorUuid={distributorUuid}
        order={order}
      />
    </div>
  )
}
