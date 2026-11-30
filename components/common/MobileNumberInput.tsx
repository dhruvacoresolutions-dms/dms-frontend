"use client"

import * as React from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

type CountryCode = {
  code: string
  name: string
  flag: string
}

type MobileNumberInputProps = {
  value?: string | null
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  hasError?: boolean
  onBlur?: () => void
  id?: string
}

const COUNTRY_CODES: CountryCode[] = [
  { code: "+91", name: "India", flag: "🇮🇳" },
]

export function MobileNumberInput({
  value,
  onValueChange,
  placeholder = "Enter mobile number",
  disabled,
  hasError,
  onBlur,
  id,
}: MobileNumberInputProps) {
  const [selectedCountry, setSelectedCountry] =
    React.useState<CountryCode>(COUNTRY_CODES[0])

  return (
    <InputGroup>
      <InputGroupAddon align="inline-start" className="pr-0">
        <Combobox<CountryCode>
          items={COUNTRY_CODES}
          value={selectedCountry}
          onValueChange={(next: CountryCode | null) =>
            setSelectedCountry(next ?? COUNTRY_CODES[0])
          }
          itemToStringLabel={(item) => `${item.code} ${item.name}`}
          itemToStringValue={(item) => item.code}
        >
          <ComboboxTrigger className="h-6 w-auto gap-1 px-1.5 text-xs font-medium flex items-center whitespace-nowrap">
            <span className="leading-none">{selectedCountry.code}</span>
          </ComboboxTrigger>
          <ComboboxContent className="min-w-56">
            <ComboboxInput
              placeholder="Search country or code..."
              showTrigger={false}
              showSearchIcon
            />
            <ComboboxEmpty>No country code found.</ComboboxEmpty>
            <ComboboxList>
              {(item: CountryCode) => (
                <ComboboxItem key={item.code} value={item}>
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true">{item.flag}</span>
                    <span className="font-medium">{item.code}</span>
                    <span className="text-muted-foreground">{item.name}</span>
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </InputGroupAddon>

      <InputGroupInput
        id={id}
        type="tel"
        inputMode="numeric"
        value={value ?? ""}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={hasError}
        onBlur={onBlur}
        maxLength={10}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 10)
          onValueChange(digits)
        }}
      />

      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          variant="ghost"
          className={cn(
            "transition-opacity",
            value ? "opacity-100" : "pointer-events-none opacity-0"
          )}
          onClick={() => onValueChange("")}
          aria-label="Clear mobile number"
          tabIndex={value ? 0 : -1}
        >
          <X className="size-3.5" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
