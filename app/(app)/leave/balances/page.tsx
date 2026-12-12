"use client"

import * as React from "react"
import { Wallet } from "lucide-react"
import { useAuthStore } from "@/stores/auth-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DataTable, type DataTableColumn } from "@/components/common/DataTable"
import { PageHeader } from "@/components/common/PageHeader"
import { RouteGate } from "@/components/auth/RouteGate"
import { PermissionGate } from "@/components/auth/PermissionGate"
import { PERMISSIONS } from "@/lib/permissions"
import { useLeaveBalances } from "@/features/leave/hooks/use-leave-balances"
import { LeaveBalanceAdjustDialog } from "@/features/leave/components/LeaveBalanceAdjustDialog"
import { EmployeeCombobox } from "@/features/employees/components/EmployeeCombobox"
import type { LeaveBalance } from "@/features/leave/api/leave.types"

export default function LeaveBalancesPage() {
  return (
    <RouteGate permission={PERMISSIONS.LEAVE.VIEW_ALL}>
      <LeaveBalancesContent />
    </RouteGate>
  )
}

function num(value: number | null | undefined): string {
  return value == null ? "—" : String(value)
}

function LeaveBalancesContent() {
  const companyUuid =
    useAuthStore((s) => s.session?.user?.companyUuid) ?? "current"

  const [employeeUuid, setEmployeeUuid] = React.useState<string | null>(null)
  const [yearText, setYearText] = React.useState(String(new Date().getFullYear()))
  const [adjustOpen, setAdjustOpen] = React.useState(false)

  const year = /^\d{4}$/.test(yearText) ? Number(yearText) : undefined

  const { data, isLoading, error, refetch } = useLeaveBalances(
    companyUuid,
    { employeeUuid: employeeUuid ?? undefined, year },
    { enabled: !!employeeUuid && !!year }
  )

  const columns = React.useMemo<DataTableColumn<LeaveBalance>[]>(
    () => [
      {
        id: "type",
        header: "Leave type",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.leaveType.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {row.original.leaveType.code}
            </p>
          </div>
        ),
      },
      {
        id: "paid",
        header: "Paid",
        cell: ({ row }) =>
          row.original.isPaid ? (
            <Badge variant="secondary">Paid</Badge>
          ) : (
            <Badge variant="outline">Unpaid</Badge>
          ),
      },
      {
        id: "quota",
        header: "Quota",
        cell: ({ row }) => (
          <span className="tabular-nums">{num(row.original.quota)}</span>
        ),
      },
      {
        id: "used",
        header: "Used",
        cell: ({ row }) => (
          <span className="tabular-nums">{num(row.original.used)}</span>
        ),
      },
      {
        id: "pending",
        header: "Pending",
        cell: ({ row }) => (
          <span className="tabular-nums">{num(row.original.pending)}</span>
        ),
      },
      {
        id: "balance",
        header: "Balance",
        cell: ({ row }) => (
          <span className="tabular-nums">{num(row.original.balance)}</span>
        ),
      },
      {
        id: "available",
        header: "Available",
        cell: ({ row }) => (
          <span className="tabular-nums">{num(row.original.available)}</span>
        ),
      },
    ],
    []
  )

  return (
    <div className="flex flex-1 flex-col gap-4">
      <PageHeader
        title="Leave balances"
        description={
          data?.employee
            ? `${data.employee.name} · ${data.year}`
            : "Select an employee to view leave balances."
        }
        action={
          <PermissionGate permission={PERMISSIONS.LEAVE.MANAGE}>
            <Button onClick={() => setAdjustOpen(true)}>Adjust balance</Button>
          </PermissionGate>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-64">
          <EmployeeCombobox
            companyUuid={companyUuid}
            value={employeeUuid}
            onValueChange={setEmployeeUuid}
            placeholder="Select employee"
            size={100}
          />
        </div>
        <Input
          aria-label="Year"
          inputMode="numeric"
          className="w-28"
          value={yearText}
          onChange={(e) => setYearText(e.target.value.replace(/[^\d]/g, "").slice(0, 4))}
        />
      </div>

      {employeeUuid ? (
        <DataTable
          columns={columns}
          data={data?.balances ?? []}
          getRowId={(row) => row.leaveType.uuid}
          isLoading={isLoading}
          error={error}
          onRetry={() => void refetch()}
          empty={{
            icon: Wallet,
            title: "No balances",
            description: "No leave balances found for this employee and year.",
          }}
        />
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-md border py-12 text-center">
          <Wallet className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">No employee selected</p>
          <p className="text-sm text-muted-foreground">
            Pick an employee above to see their balances.
          </p>
        </div>
      )}

      <LeaveBalanceAdjustDialog
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        companyUuid={companyUuid}
        employeeUuid={employeeUuid}
        year={year}
      />
    </div>
  )
}
