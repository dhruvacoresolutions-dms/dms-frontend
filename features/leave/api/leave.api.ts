import { apiClient } from "@/lib/api-client"
import type { ApiSuccessResponse } from "@/lib/api-client"
import type { PageResponse } from "@/features/companies/api/company.types"
import type {
  AdminLeaveDetail,
  AdminLeaveRequest,
  EmployeeBalances,
  LeaveAdjustmentRequest,
  LeaveBalance,
  LeaveBalancesParams,
  LeaveRequestListParams,
  LeaveType,
  LeaveTypeRequest,
} from "./leave.types"

/** Admin web leave routes. Reads need LEAVE_VIEW_ALL; decisions LEAVE_APPROVE; types/balances LEAVE_MANAGE. */
const leaveUrl = "/api/v1/leave-admin"

function queryParams(
  params: Record<string, string | number | undefined | null>
) {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    out[key] = value
  }
  return out
}

function listParams(params?: LeaveRequestListParams) {
  return queryParams({
    status: params?.status,
    employeeUuid: params?.employeeUuid,
    leaveTypeUuid: params?.leaveTypeUuid,
    from: params?.from,
    to: params?.to,
    geographyUuid: params?.geographyUuid,
    territoryUuid: params?.territoryUuid,
    beatUuid: params?.beatUuid,
  })
}

// ── Types ────────────────────────────────────────────────────────────────────

export async function getLeaveTypes(status?: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<LeaveType[]>>(
    `${leaveUrl}/types`,
    { params: queryParams({ status }) }
  )
  return data.data
}

export async function getLeaveType(typeUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<LeaveType>>(
    `${leaveUrl}/types/${typeUuid}`
  )
  return data.data
}

export async function createLeaveType(input: LeaveTypeRequest) {
  const { data } = await apiClient.post<ApiSuccessResponse<LeaveType>>(
    `${leaveUrl}/types`,
    input
  )
  return data.data
}

export async function updateLeaveType(
  typeUuid: string,
  input: LeaveTypeRequest
) {
  const { data } = await apiClient.put<ApiSuccessResponse<LeaveType>>(
    `${leaveUrl}/types/${typeUuid}`,
    input
  )
  return data.data
}

export async function deactivateLeaveType(typeUuid: string) {
  const { data } = await apiClient.post<ApiSuccessResponse<LeaveType>>(
    `${leaveUrl}/types/${typeUuid}/deactivate`
  )
  return data.data
}

export async function deleteLeaveType(typeUuid: string) {
  const { data } = await apiClient.delete<ApiSuccessResponse<unknown>>(
    `${leaveUrl}/types/${typeUuid}`
  )
  return data.data
}

// ── Requests ─────────────────────────────────────────────────────────────────

export async function getLeaveRequests(params?: LeaveRequestListParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<AdminLeaveRequest>>
  >(`${leaveUrl}/requests`, {
    params: {
      ...listParams(params),
      page: params?.page ?? 0,
      size: Math.min(params?.size ?? 20, 100),
    },
  })
  return data.data
}

export async function getLeaveRequest(requestUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<AdminLeaveDetail>>(
    `${leaveUrl}/requests/${requestUuid}`
  )
  return data.data
}

export async function approveLeaveRequest(
  requestUuid: string,
  comment?: string
) {
  const { data } = await apiClient.post<ApiSuccessResponse<AdminLeaveRequest>>(
    `${leaveUrl}/requests/${requestUuid}/approve`,
    comment?.trim() ? { comment: comment.trim() } : {}
  )
  return data.data
}

export async function rejectLeaveRequest(requestUuid: string, comment: string) {
  const { data } = await apiClient.post<ApiSuccessResponse<AdminLeaveRequest>>(
    `${leaveUrl}/requests/${requestUuid}/reject`,
    { comment }
  )
  return data.data
}

export async function exportLeaveRequests(params?: LeaveRequestListParams) {
  const { data } = await apiClient.get<Blob>(`${leaveUrl}/requests/export`, {
    params: listParams(params),
    responseType: "blob",
    timeout: 60_000,
  })
  return data
}

// ── Balances ─────────────────────────────────────────────────────────────────

export async function getLeaveBalances(params?: LeaveBalancesParams) {
  const { data } = await apiClient.get<ApiSuccessResponse<EmployeeBalances>>(
    `${leaveUrl}/balances`,
    {
      params: queryParams({
        employeeUuid: params?.employeeUuid,
        year: params?.year,
      }),
    }
  )
  return data.data
}

export async function adjustLeaveBalance(input: LeaveAdjustmentRequest) {
  const { data } = await apiClient.post<ApiSuccessResponse<LeaveBalance>>(
    `${leaveUrl}/balances/adjustments`,
    input
  )
  return data.data
}
