import type { EmployeeRef } from "@/features/attendance/api/attendance.types"

/** Admin leave management (`/api/v1/leave-admin`). Employee self-service is SFA-only. */

export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"

export type LeaveTypeStatus = "ACTIVE" | "INACTIVE"

export type HalfDaySession = "FIRST_HALF" | "SECOND_HALF"

export type LeaveType = {
  uuid: string
  code: string
  name: string
  isPaid: boolean
  annualQuotaDays: number
  allowHalfDay: boolean
  requiresReason: boolean
  status: LeaveTypeStatus
  createdAt?: string | null
  updatedAt?: string | null
}

export type LeaveTypeRequest = {
  code: string
  name: string
  isPaid: boolean
  annualQuotaDays: number
  allowHalfDay: boolean
  requiresReason: boolean
  status?: LeaveTypeStatus
}

export type LeaveTypeRef = {
  uuid: string
  code: string
  name: string
}

export type LeaveHistoryEntry = {
  action: "SUBMITTED" | "APPROVED" | "REJECTED" | "CANCELLED"
  byEmployeeUuid?: string | null
  byName?: string | null
  at?: string | null
  comment?: string | null
}

export type AdminLeaveRequest = {
  uuid: string
  employeeUuid: string
  leaveType: LeaveTypeRef
  fromDate: string
  toDate: string
  halfDay: boolean
  halfDaySession?: HalfDaySession | null
  days: number
  reason?: string | null
  status: LeaveStatus
  reviewedByEmployeeUuid?: string | null
  reviewedByName?: string | null
  reviewedAt?: string | null
  reviewComment?: string | null
  cancelledAt?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  employee?: EmployeeRef | null
  /** Only on the approve response: ledger balance right after approval. */
  balanceAfter?: number | null
}

export type AdminLeaveDetail = AdminLeaveRequest & {
  history: LeaveHistoryEntry[]
}

export type LeaveBalance = {
  leaveType: LeaveTypeRef
  isPaid: boolean
  year: number
  quota: number
  used: number
  pending: number
  balance: number
  /** Null for unpaid types (not balance-checked). */
  available: number | null
}

export type EmployeeBalances = {
  employee: EmployeeRef | null
  year: number
  balances: LeaveBalance[]
}

export type LeaveAdjustmentRequest = {
  employeeUuid: string
  leaveTypeUuid: string
  year: number
  /** Signed, not zero, in steps of 0.5. */
  days: number
  reason?: string
}

export type LeaveRequestListParams = {
  status?: LeaveStatus
  employeeUuid?: string
  leaveTypeUuid?: string
  from?: string
  to?: string
  geographyUuid?: string
  territoryUuid?: string
  beatUuid?: string
  page?: number
  size?: number
}

export type LeaveBalancesParams = {
  employeeUuid?: string
  year?: number
}
