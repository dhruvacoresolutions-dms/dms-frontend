import {
  addYears,
  endOfYear,
  isAfter,
  isBefore,
  isValid,
  parseISO,
  startOfDay,
  startOfYear,
  subYears,
} from "date-fns"

export type MonthRange = {
  startMonth: Date
  endMonth: Date
}

const DEFAULT_YEARS_BACK = 10
const DEFAULT_YEARS_FORWARD = 10
const HISTORICAL_YEARS_BACK = 100
const JOINING_DATE_START_YEAR = 1990

/**
 * Default calendar bounds for a date picker: January 10 years ago through
 * December 10 years ahead.
 */
export function getDefaultMonthRange(today: Date = new Date()): MonthRange {
  const day = startOfDay(today)

  return {
    startMonth: startOfYear(subYears(day, DEFAULT_YEARS_BACK)),
    endMonth: endOfYear(addYears(day, DEFAULT_YEARS_FORWARD)),
  }
}

/**
 * Calendar bounds for historical dates such as date of birth and anniversaries:
 * 100 years ago through today.
 */
export function getHistoricalMonthRange(today: Date = new Date()): MonthRange {
  const endMonth = startOfDay(today)

  return {
    startMonth: startOfYear(subYears(endMonth, HISTORICAL_YEARS_BACK)),
    endMonth,
  }
}

/**
 * Calendar bounds for employee joining dates: January 1990 through today.
 */
export function getJoiningDateMonthRange(today: Date = new Date()): MonthRange {
  return {
    startMonth: new Date(JOINING_DATE_START_YEAR, 0, 1),
    endMonth: startOfDay(today),
  }
}

/**
 * Whether an ISO date (yyyy-MM-dd) falls within the allowed joining-date range.
 */
export function isJoiningDateInRange(
  isoDate: string,
  today: Date = new Date()
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false

  const date = parseISO(isoDate)
  const { startMonth, endMonth } = getJoiningDateMonthRange(today)

  return (
    isValid(date) && !isBefore(date, startMonth) && !isAfter(date, endMonth)
  )
}
