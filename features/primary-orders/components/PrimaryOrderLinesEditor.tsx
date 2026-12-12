"use client"

import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { OrderLineInput } from "../api/primary-order.types"

export type EditableLine = OrderLineInput & {
  name: string
  code: string
}

type Props = {
  lines: EditableLine[]
  onChange: (lines: EditableLine[]) => void
  disabled?: boolean
}

export function toOrderLines(lines: EditableLine[]): OrderLineInput[] {
  return lines.map((l) => ({
    productUuid: l.productUuid,
    quantity: Math.trunc(l.quantity),
  }))
}

export function hasValidLines(lines: EditableLine[]): boolean {
  return (
    lines.length >= 1 &&
    lines.every((l) => Number.isFinite(l.quantity) && l.quantity >= 1)
  )
}

/** Quantity/remove editor for order lines shared by create, modify and change requests. */
export function PrimaryOrderLinesEditor({ lines, onChange, disabled }: Props) {
  if (lines.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        No lines added yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {lines.map((line, index) => (
        <div
          key={line.productUuid}
          className="flex items-center gap-2 rounded-lg border p-2"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{line.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {line.code}
            </p>
          </div>
          <Input
            aria-label={`Quantity for ${line.name}`}
            inputMode="numeric"
            className="w-24"
            disabled={disabled}
            value={Number.isFinite(line.quantity) ? String(line.quantity) : ""}
            onChange={(e) => {
              const next = [...lines]
              next[index] = {
                ...line,
                quantity: e.target.value === "" ? NaN : Number(e.target.value),
              }
              onChange(next)
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${line.name}`}
            disabled={disabled}
            onClick={() => onChange(lines.filter((_, i) => i !== index))}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  )
}
