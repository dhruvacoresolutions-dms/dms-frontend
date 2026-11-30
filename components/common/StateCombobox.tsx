"use client"

import { Combobox as ComboboxPrimitive } from "@base-ui/react"
import { X } from "lucide-react"

import {
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { INDIAN_STATES } from "@/lib/constants/indian-states"

type StateComboboxProps = {
  value: string | null | undefined
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  id?: string
  hasError?: boolean
  disabled?: boolean
  onBlur?: () => void
}

export function StateCombobox({
  value,
  onValueChange,
  placeholder = "Select state...",
  searchPlaceholder = "Search states...",
  id,
  hasError,
  disabled,
  onBlur,
}: StateComboboxProps) {
  const hasValue = !!value

  return (
    <ComboboxPrimitive.Root
      items={[...INDIAN_STATES]}
      value={value || null}
      autoHighlight={"always" as unknown as boolean}
      onValueChange={(val: string | null) => onValueChange(val ?? "")}
      itemToStringLabel={(item: string | null) => item ?? ""}
      disabled={disabled}
    >
      <ComboboxTrigger
        id={id}
        aria-invalid={!!hasError}
        onBlur={onBlur}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "w-full justify-between gap-2 px-3 font-normal",
          hasError && "border-destructive"
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-left",
            !hasValue && "text-muted-foreground"
          )}
        >
          <ComboboxValue placeholder={placeholder} />
        </span>
        {hasValue && !disabled && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear state"
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              onValueChange("")
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation()
                e.preventDefault()
                onValueChange("")
              }
            }}
            className="flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </span>
        )}
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput
          placeholder={searchPlaceholder}
          disabled={disabled}
          showTrigger={false}
          showSearchIcon
          className="has-[[data-slot=input-group-control]:focus-visible]:ring-0"
        />
        <ComboboxEmpty>No state found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </ComboboxPrimitive.Root>
  )
}
