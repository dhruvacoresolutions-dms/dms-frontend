import { describe, expect, it } from "vitest"

import {
  getDefaultMonthRange,
  getHistoricalMonthRange,
  getJoiningDateMonthRange,
  isJoiningDateInRange,
} from "./date-picker-range"

const TODAY = new Date(2026, 9, 25)

function parts(date: Date) {
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  }
}

describe("getDefaultMonthRange", () => {
  it("spans January 10 years ago through December 10 years ahead", () => {
    const range = getDefaultMonthRange(TODAY)

    expect(parts(range.startMonth)).toEqual({
      year: 2016,
      month: 0,
      day: 1,
    })
    expect(parts(range.endMonth)).toEqual({
      year: 2036,
      month: 11,
      day: 31,
    })
  })
})

describe("getHistoricalMonthRange", () => {
  it("spans January 100 years ago through today", () => {
    const range = getHistoricalMonthRange(TODAY)

    expect(parts(range.startMonth)).toEqual({
      year: 1926,
      month: 0,
      day: 1,
    })
    expect(parts(range.endMonth)).toEqual({
      year: 2026,
      month: 9,
      day: 25,
    })
  })
})

describe("getJoiningDateMonthRange", () => {
  it("spans January 1990 through today", () => {
    const range = getJoiningDateMonthRange(TODAY)

    expect(parts(range.startMonth)).toEqual({
      year: 1990,
      month: 0,
      day: 1,
    })
    expect(parts(range.endMonth)).toEqual({
      year: 2026,
      month: 9,
      day: 25,
    })
  })
})

describe("isJoiningDateInRange", () => {
  it("accepts dates from 01 Jan 1990 through today", () => {
    expect(isJoiningDateInRange("1990-01-01", TODAY)).toBe(true)
    expect(isJoiningDateInRange("2020-06-15", TODAY)).toBe(true)
    expect(isJoiningDateInRange("2026-10-25", TODAY)).toBe(true)
  })

  it("rejects dates before 1990, future dates and invalid input", () => {
    expect(isJoiningDateInRange("1989-12-31", TODAY)).toBe(false)
    expect(isJoiningDateInRange("2026-10-26", TODAY)).toBe(false)
    expect(isJoiningDateInRange("2026-02-30", TODAY)).toBe(false)
    expect(isJoiningDateInRange("not-a-date", TODAY)).toBe(false)
  })
})
