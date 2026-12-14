"use client"

import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ProductCombobox } from "@/features/products/components/ProductCombobox"
import type { ProductResponse } from "@/features/products/api/product.types"

export type EditableSalesLine = {
  productUuid: string
  name: string
  code: string
  quantity: number
}

export function hasValidSalesLines(lines: EditableSalesLine[]): boolean {
  return (
    lines.length >= 1 &&
    lines.every((l) => Number.isFinite(l.quantity) && l.quantity >= 1)
  )
}

type Props = {
  companyUuid: string
  lines: EditableSalesLine[]
  onChange: (lines: EditableSalesLine[]) => void
  disabled?: boolean
}

/** Product picker + quantity/remove editor shared by create and edit. */
export function SalesOrderLinesEditor({
  companyUuid,
  lines,
  onChange,
  disabled,
}: Props) {
  const [productUuid, setProductUuid] = React.useState<string | null>(null)
  const [product, setProduct] = React.useState<ProductResponse | null>(null)
  const [quantity, setQuantity] = React.useState("1")

  const addedIds = React.useMemo(() => lines.map((l) => l.productUuid), [lines])

  const handleAdd = () => {
    if (!productUuid || !product) return
    const qty = Number(quantity)
    if (!Number.isFinite(qty) || qty < 1) return
    onChange([
      ...lines,
      {
        productUuid,
        name: product.name,
        code: product.code,
        quantity: Math.trunc(qty),
      },
    ])
    setProductUuid(null)
    setProduct(null)
    setQuantity("1")
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <ProductCombobox
            companyUuid={companyUuid}
            value={productUuid}
            onValueChange={(v, item) => {
              setProductUuid(v)
              setProduct(item ?? null)
            }}
            excludeIds={addedIds}
            disabled={disabled}
            placeholder="Select product"
          />
        </div>
        <Input
          aria-label="Quantity"
          inputMode="numeric"
          className="w-24"
          disabled={disabled || !productUuid}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !productUuid}
          onClick={handleAdd}
        >
          <Plus className="mr-1 size-3.5" /> Add
        </Button>
      </div>

      {lines.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
          No lines added yet.
        </p>
      ) : (
        lines.map((line, index) => (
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
              value={
                Number.isFinite(line.quantity) ? String(line.quantity) : ""
              }
              onChange={(e) => {
                const next = [...lines]
                next[index] = {
                  ...line,
                  quantity:
                    e.target.value === "" ? NaN : Number(e.target.value),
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
        ))
      )}
    </div>
  )
}
