"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ClipboardList, Plus } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SearchInput } from "@/components/common/SearchInput"
import { DateRangePicker } from "@/components/common/DateRangePicker"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RouteGate } from "@/components/auth/RouteGate"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { formatCurrency, formatDate } from "@/lib/format"
import { usePrimaryOrders } from "@/features/primary-orders/hooks/use-primary-orders"
import { PrimaryOrderCreateDialog } from "@/features/primary-orders/components/PrimaryOrderCreateDialog"
import { DistributorCombobox } from "@/features/distributors/components/DistributorCombobox"
import { SupplierCombobox } from "@/features/suppliers/components/SupplierCombobox"
import {
  ALL_ORDER_STATUSES,
  type PrimaryOrderRow,
  type PrimaryOrderStatus,
} from "@/features/primary-orders/api/primary-order.types"

export default function PurchaseOrdersPage() {
  return (
    <RouteGate permission={PERMISSIONS.PRIMARY_ORDER.VIEW}>
      <PurchaseOrdersContent />
    </RouteGate>
  )
}

function statusLabel(status: string): string {
  return status.toLowerCase().replaceAll("_", " ")
}

function PurchaseOrdersContent() {
  const router = useRouter()
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState<"ALL" | PrimaryOrderStatus>("ALL")
  const [distributorUuid, setDistributorUuid] = React.useState<string | null>(null)
  const [supplierUuid, setSupplierUuid] = React.useState<string | null>(null)
  const [range, setRange] = React.useState<{ from?: string; to?: string }>({})
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [createOpen, setCreateOpen] = React.useState(false)

  const { data, isLoading, error, refetch } = usePrimaryOrders(companyUuid, {
    orderNumber: search || undefined,
    status: status === "ALL" ? undefined : status,
    distributorUuid: distributorUuid ?? undefined,
    supplierUuid: supplierUuid ?? undefined,
    fromDate: range.from,
    toDate: range.to,
    page,
    size,
  })

  const hasFilters =
    search !== "" ||
    status !== "ALL" ||
    !!distributorUuid ||
    !!supplierUuid ||
    !!range.from ||
    !!range.to

  const columns = React.useMemo<DataTableColumn<PrimaryOrderRow>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        cell: ({ row }) => (
          <div className="min-w-0">
            <Link
              href={`/purchase-orders/${row.original.orderUuid}`}
              className="font-medium underline-offset-4 hover:underline"
            >
              {row.original.orderNumber}
            </Link>
            <p className="text-xs text-muted-foreground">
              {formatDate(row.original.orderDate)}
            </p>
          </div>
        ),
      },
      {
        id: "distributor",
        header: "Distributor",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.distributor.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {row.original.distributor.code}
            </p>
          </div>
        ),
      },
      {
        id: "supplier",
        header: "Supplier",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.supplier.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {row.original.supplier.code}
            </p>
          </div>
        ),
      },
      {
        id: "qty",
        header: "Qty / lines",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.totalQuantity} / {row.original.itemCount}
          </span>
        ),
      },
      {
        id: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {formatCurrency(row.original.totalAmount)}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "sapSync",
        header: "SAP sync",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.sapSyncStatus === "NOT_CONNECTED"
              ? "—"
              : statusLabel(row.original.sapSyncStatus)}
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Purchase orders"
        description="Distributor purchase orders raised on mapped suppliers."
        action={
          <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.CREATE}>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 size-4" /> New purchase order
            </Button>
          </PermissionGate>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          placeholder="Search order number..."
          defaultValue={search}
          onChange={(v) => {
            setSearch(v)
            setPage(0)
          }}
        />
        <Select
          value={status}
          onValueChange={(v) => {
            if (!v) return
            setStatus(v as "ALL" | PrimaryOrderStatus)
            setPage(0)
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-48">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent className="p-2">
            <SelectItem value="ALL">All statuses</SelectItem>
            {ALL_ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {statusLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="w-full sm:w-52">
          <DistributorCombobox
            companyUuid={companyUuid}
            value={distributorUuid}
            onValueChange={(v) => {
              setDistributorUuid(v)
              setPage(0)
            }}
            placeholder="Any distributor"
          />
        </div>
        <div className="w-full sm:w-52">
          <SupplierCombobox
            companyUuid={companyUuid}
            value={supplierUuid}
            onValueChange={(v) => {
              setSupplierUuid(v)
              setPage(0)
            }}
            placeholder="Any supplier"
          />
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="po-range" className="sr-only">
            Filter by order date
          </label>
          <DateRangePicker
            id="po-range"
            value={range}
            onValueChange={(next) => {
              setRange(next)
              setPage(0)
            }}
            disableFuture
            placeholder="Filter by order date"
            className="w-full"
          />
        </div>
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("")
              setStatus("ALL")
              setDistributorUuid(null)
              setSupplierUuid(null)
              setRange({})
              setPage(0)
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        data={data?.content ?? []}
        getRowId={(row) => row.orderUuid}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        onRowClick={(row) => router.push(`/purchase-orders/${row.orderUuid}`)}
        empty={{
          icon: ClipboardList,
          title: "No purchase orders",
          description: hasFilters
            ? "Try a different filter."
            : "Purchase orders will appear here.",
          action: (
            <PermissionGate permission={PERMISSIONS.PRIMARY_ORDER.CREATE}>
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-2 size-4" /> New purchase order
              </Button>
            </PermissionGate>
          ),
        }}
        pagination={{
          page,
          totalPages: data?.totalPages ?? 0,
          totalElements: data?.totalElements,
          onPageChange: setPage,
          pageSize: size,
          onPageSizeChange: (s) => {
            setSize(s)
            setPage(0)
          },
        }}
      />

      <PrimaryOrderCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        companyUuid={companyUuid}
        onCreated={(orderUuid) => router.push(`/purchase-orders/${orderUuid}`)}
      />
    </div>
  )
}
