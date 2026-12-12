"use client"

import * as React from "react"
import {
  EntityCombobox,
  type ComboboxOption,
} from "@/components/common/EntityCombobox"
import { useLeaveTypes } from "../hooks/use-leave-types"
import type { LeaveType } from "../api/leave.types"

type Props = {
  companyUuid: string
  value?: string | null
  onValueChange: (value: string | null, item?: LeaveType | null) => void
  disabled?: boolean
  placeholder?: string
}

export function LeaveTypeCombobox({
  companyUuid,
  value,
  onValueChange,
  disabled,
  placeholder = "Select leave type...",
}: Props) {
  const { data: types = [], isLoading } = useLeaveTypes(companyUuid)

  const options = React.useMemo(
    () =>
      types.map((t) => ({
        id: t.uuid,
        label: t.name,
        sub: t.code,
      })),
    [types]
  )

  const selectedOption = React.useMemo<ComboboxOption | null>(() => {
    const found = types.find((t) => t.uuid === value)
    return found ? { id: found.uuid, label: found.name, sub: found.code } : null
  }, [types, value])

  return (
    <EntityCombobox<LeaveType>
      companyUuid={companyUuid}
      value={value}
      onValueChange={(v) =>
        onValueChange(v, v ? (types.find((t) => t.uuid === v) ?? null) : null)
      }
      disabled={disabled}
      options={options}
      selectedOption={selectedOption}
      loading={isLoading}
      placeholder={placeholder}
    />
  )
}
