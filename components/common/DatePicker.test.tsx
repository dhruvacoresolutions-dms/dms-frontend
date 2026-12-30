import { fireEvent, render, screen } from "@testing-library/react"
import { format } from "date-fns"
import { describe, expect, it } from "vitest"

import { DatePicker } from "./DatePicker"
import { getJoiningDateMonthRange } from "@/lib/date-picker-range"

describe("DatePicker with joining date bounds", () => {
  it("shows years from 1990 through the current year and disables future days", () => {
    const today = new Date()
    const range = getJoiningDateMonthRange(today)

    render(
      <DatePicker
        value=""
        startMonth={range.startMonth}
        endMonth={range.endMonth}
        disableFuture
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "Pick a date" }))

    const yearSelect = screen.getByLabelText("Choose the Year")
    const years = Array.from(yearSelect.querySelectorAll("option")).map(
      (option) => option.value
    )
    expect(years[0]).toBe("1990")
    expect(years[years.length - 1]).toBe(String(today.getFullYear()))

    const tomorrow = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1
    )
    if (tomorrow.getMonth() === today.getMonth()) {
      const tomorrowButton = screen
        .getByRole("dialog")
        .querySelector<HTMLButtonElement>(
          `button[data-day="${format(tomorrow, "MM/dd/yyyy")}"]`
        )
      expect(tomorrowButton?.disabled).toBe(true)
    }
  })
})
