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
import { ExportDropdown } from "@/components/common/ExportDropdown"
import { PageHeader } from "@/components/common/PageHeader"
import { StatusBadge } from "@/components/common/StatusBadge"
import { RouteGate } from "@/components/auth/RouteGate"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { formatCurrency, formatDate } from "@/lib/format"
import { useSalesOrders } from "@/features/sales-orders/hooks/use-sales-orders"
import { exportSalesOrders } from "@/features/sales-orders/api/sales-order.api"
import { SalesOrderCreateDialog } from "@/features/sales-orders/components/SalesOrderCreateDialog"
import { SalesOrderCustomerCombobox } from "@/features/sales-orders/components/SalesOrderCustomerCombobox"
import { DistributorCombobox } from "@/features/distributors/components/DistributorCombobox"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import { GeographyCombobox } from "@/features/geographies/components/GeographyCombobox"
import type {
  SalesOrderRow,
  SalesOrderSource,
  SalesOrderStatus,
  SalesOrderType,
} from "@/features/sales-orders/api/sales-order.types"

export default function SalesOrdersPage() {
  return (
    <RouteGate permission={PERMISSIONS.ORDER.VIEW}>
      <SalesOrdersContent />
    </RouteGate>
  )
}

function label(status: string): string {
  return status.toLowerCase().replaceAll("_", " ")
}

function SalesOrdersContent() {
  const router = useRouter()
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  // Manual order creation is distributor-login only on the backend
  // (ManualOrderService rejects company admins), so distributor users are
  // pinned to their own distributor and only they see Create.
  const sessionDistributorUuid =
    useAuthStore((s) => s.session?.user?.distributorUuid) ?? null
  const [distributorUuid, setDistributorUuid] = React.useState<string | null>(
    sessionDistributorUuid
  )
  const canCreate =
    !!sessionDistributorUuid && sessionDistributorUuid === distributorUuid
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState<"ALL" | SalesOrderStatus>("ALL")
  const [source, setSource] = React.useState<"ALL" | SalesOrderSource>("ALL")
  const [orderType, setOrderType] = React.useState<"ALL" | SalesOrderType>(
    "ALL"
  )
  const [territoryUuid, setTerritoryUuid] = React.useState<string | null>(null)
  const [customerUuid, setCustomerUuid] = React.useState<string | null>(null)
  const [salesmanUuid, setSalesmanUuid] = React.useState<string | null>(null)
  const [range, setRange] = React.useState<{ from?: string; to?: string }>({})
  const [page, setPage] = React.useState(0)
  const [size, setSize] = React.useState(20)
  const [createOpen, setCreateOpen] = React.useState(false)

  const params = {
    fromDate: range.from,
    toDate: range.to,
    territoryUuid: territoryUuid ?? undefined,
    customerUuid: customerUuid ?? undefined,
    status: status === "ALL" ? undefined : status,
    orderType: orderType === "ALL" ? undefined : orderType,
    source: source === "ALL" ? undefined : source,
    salesmanEmployeeUuid: salesmanUuid ?? undefined,
    q: search || undefined,
    page,
    size,
  }

  const { data, isLoading, error, refetch } = useSalesOrders(
    companyUuid,
    distributorUuid,
    params
  )

  const hasFilters =
    search !== "" ||
    status !== "ALL" ||
    source !== "ALL" ||
    orderType !== "ALL" ||
    !!territoryUuid ||
    !!customerUuid ||
    !!salesmanUuid ||
    !!range.from ||
    !!range.to

  const columns = React.useMemo<DataTableColumn<SalesOrderRow>[]>(
    () => [
      {
        id: "order",
        header: "Order",
        cell: ({ row }) => (
          <div className="min-w-0">
            <Link
              href={`/sales-orders/${distributorUuid}/${row.original.orderUuid}`}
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
        id: "customer",
        header: "Customer",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.original.shopName}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">
              {row.original.customerCode}
            </p>
          </div>
        ),
      },
      {
        id: "channel",
        header: "Type / Source",
        cell: ({ row }) => (
          <span className="text-sm capitalize">
            {label(row.original.orderType)} · {label(row.original.source)}
          </span>
        ),
      },
      {
        id: "qty",
        header: "Qty / SKUs",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.totalQty} / {row.original.skuCount}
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
    ],
    [distributorUuid]
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Sales orders"
        description="Secondary orders for a distributor, including orders booked from the SFA app."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {distributorUuid ? (
              <ExportDropdown
                permission={PERMISSIONS.ORDER.VIEW}
                baseFileName="sales-orders"
                onExport={(format) =>
                  exportSalesOrders(
                    companyUuid,
                    distributorUuid,
                    format,
                    params
                  )
                }
              />
            ) : null}
            {canCreate ? (
              <PermissionGate permission={PERMISSIONS.ORDER.CREATE}>
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-2 size-4" /> New sales order
                </Button>
              </PermissionGate>
            ) : null}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-64">
          <DistributorCombobox
            companyUuid={companyUuid}
            value={distributorUuid}
            onValueChange={(v) => {
              setDistributorUuid(v)
              setPage(0)
            }}
            disabled={!!sessionDistributorUuid}
            placeholder="Select distributor"
          />
        </div>
      </div>

      {distributorUuid ? (
        <>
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
                setStatus(v as "ALL" | SalesOrderStatus)
                setPage(0)
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-full sm:w-40"
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent className="p-2">
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="SERVICED">Serviced</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={source}
              onValueChange={(v) => {
                if (!v) return
                setSource(v as "ALL" | SalesOrderSource)
                setPage(0)
              }}
            >
              <SelectTrigger
                aria-label="Filter by source"
                className="w-full sm:w-40"
              >
                <SelectValue placeholder="All sources" />
              </SelectTrigger>
              <SelectContent className="p-2">
                <SelectItem value="ALL">All sources</SelectItem>
                <SelectItem value="MANUAL">Manual (DMS)</SelectItem>
                <SelectItem value="SFA">SFA app</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={orderType}
              onValueChange={(v) => {
                if (!v) return
                setOrderType(v as "ALL" | SalesOrderType)
                setPage(0)
              }}
            >
              <SelectTrigger
                aria-label="Filter by type"
                className="w-full sm:w-40"
              >
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent className="p-2">
                <SelectItem value="ALL">All types</SelectItem>
                <SelectItem value="SALES">Sales</SelectItem>
                <SelectItem value="PURCHASE">Purchase</SelectItem>
              </SelectContent>
            </Select>
            <div className="w-full sm:w-52">
              <SalesOrderCustomerCombobox
                companyUuid={companyUuid}
                value={customerUuid}
                onValueChange={(v) => {
                  setCustomerUuid(v)
                  setPage(0)
                }}
                placeholder="Any customer"
              />
            </div>
            <div className="w-full sm:w-52">
              <EmployeeCombobox
                companyUuid={companyUuid}
                value={salesmanUuid}
                onValueChange={(v) => {
                  setSalesmanUuid(v)
                  setPage(0)
                }}
                placeholder="Any salesman"
                size={100}
              />
            </div>
            <div className="w-full sm:w-52">
              <GeographyCombobox
                companyUuid={companyUuid}
                value={territoryUuid}
                onValueChange={(v) => {
                  setTerritoryUuid(v)
                  setPage(0)
                }}
                placeholder="Any territory"
                types={["TERRITORY"]}
                size={100}
              />
            </div>
            <div className="w-full sm:w-72">
              <label htmlFor="so-range" className="sr-only">
                Filter by order date
              </label>
              <DateRangePicker
                id="so-range"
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
                  setSource("ALL")
                  setOrderType("ALL")
                  setTerritoryUuid(null)
                  setCustomerUuid(null)
                  setSalesmanUuid(null)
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
            onRowClick={(row) =>
              router.push(`/sales-orders/${distributorUuid}/${row.orderUuid}`)
            }
            empty={{
              icon: ClipboardList,
              title: "No sales orders",
              description: hasFilters
                ? "Try a different filter."
                : "Orders for this distributor will appear here.",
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
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-md border py-12 text-center">
          <ClipboardList
            className="size-8 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium">No distributor selected</p>
          <p className="text-sm text-muted-foreground">
            Pick a distributor above to see their sales orders.
          </p>
        </div>
      )}

      {distributorUuid ? (
        <SalesOrderCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          companyUuid={companyUuid}
          distributorUuid={distributorUuid}
          onCreated={(orderUuid) =>
            router.push(`/sales-orders/${distributorUuid}/${orderUuid}`)
          }
        />
      ) : null}
    </div>
  )
}
