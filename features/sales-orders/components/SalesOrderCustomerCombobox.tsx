"use client"

import * as React from "react"
import {
  EntityCombobox,
  type ComboboxOption,
} from "@/components/common/EntityCombobox"
import { useCustomers } from "@/features/customers/hooks/use-customers"
import type { CustomerResponse } from "@/features/customers/api/customer.types"

type Props = {
  companyUuid: string
  value?: string | null
  onValueChange: (value: string | null, item?: CustomerResponse | null) => void
  disabled?: boolean
  placeholder?: string
}

export function SalesOrderCustomerCombobox({
  companyUuid,
  value,
  onValueChange,
  disabled,
  placeholder = "Select customer...",
}: Props) {
  const [search, setSearch] = React.useState("")
  const { data, isLoading } = useCustomers(companyUuid, {
    q: search || undefined,
    lifecycleStatus: "ACTIVE",
    sort: "createdAt,desc",
    page: 0,
    size: 100,
  })

  const customers = React.useMemo(() => data?.content ?? [], [data?.content])
  const options = React.useMemo(
    () =>
      customers.map((c) => ({
        id: c.uuid,
        label: c.shopName,
        sub: c.customerCode,
      })),
    [customers]
  )
  const selectedOption = React.useMemo<ComboboxOption | null>(() => {
    const found = customers.find((c) => c.uuid === value)
    return found
      ? { id: found.uuid, label: found.shopName, sub: found.customerCode }
      : null
  }, [customers, value])

  return (
    <EntityCombobox<CustomerResponse>
      companyUuid={companyUuid}
      value={value}
      onValueChange={(v) =>
        onValueChange(
          v,
          v ? (customers.find((c) => c.uuid === v) ?? null) : null
        )
      }
      disabled={disabled}
      options={options}
      selectedOption={selectedOption}
      loading={isLoading}
      placeholder={placeholder}
      emptyText="No active customers found."
      onSearchChange={setSearch}
    />
  )
}
