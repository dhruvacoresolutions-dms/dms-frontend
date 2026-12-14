import { apiClient } from "@/lib/api-client"
import type { ApiSuccessResponse } from "@/lib/api-client"
import { useAuthStore } from "@/stores/auth-store"
import type { PageResponse } from "@/features/companies/api/company.types"
import type {
  CancelSalesOrderRequest,
  CreateSalesOrderRequest,
  EditSalesOrderRequest,
  SalesOrderCancelReason,
  SalesOrderDetail,
  SalesOrderListParams,
  SalesOrderRow,
} from "./sales-order.types"

function resolveCompanyUuid(companyUuid: string): string {
  if (companyUuid !== "current") return companyUuid
  return useAuthStore.getState().session?.user?.companyUuid ?? companyUuid
}

function ordersUrl(companyUuid: string, distributorUuid: string) {
  return `/api/v1/companies/${resolveCompanyUuid(companyUuid)}/distributors/${distributorUuid}/orders`
}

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

function listQuery(params?: SalesOrderListParams) {
  return queryParams({
    fromDate: params?.fromDate,
    toDate: params?.toDate,
    territoryUuid: params?.territoryUuid,
    customerUuid: params?.customerUuid,
    status: params?.status,
    orderType: params?.orderType,
    source: params?.source,
    salesmanEmployeeUuid: params?.salesmanEmployeeUuid,
    q: params?.q,
  })
}

export async function getSalesOrders(
  companyUuid: string,
  distributorUuid: string,
  params?: SalesOrderListParams
) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<SalesOrderRow>>
  >(ordersUrl(companyUuid, distributorUuid), {
    params: {
      ...listQuery(params),
      page: params?.page ?? 0,
      size: Math.min(params?.size ?? 20, 100),
    },
  })
  return data.data
}

export async function getSalesOrder(
  companyUuid: string,
  distributorUuid: string,
  orderUuid: string
) {
  const { data } = await apiClient.get<ApiSuccessResponse<SalesOrderDetail>>(
    `${ordersUrl(companyUuid, distributorUuid)}/${orderUuid}`
  )
  return data.data
}

export async function createSalesOrder(
  companyUuid: string,
  distributorUuid: string,
  input: CreateSalesOrderRequest
) {
  const { data } = await apiClient.post<ApiSuccessResponse<SalesOrderDetail>>(
    ordersUrl(companyUuid, distributorUuid),
    input
  )
  return data.data
}

export async function updateSalesOrder(
  companyUuid: string,
  distributorUuid: string,
  orderUuid: string,
  input: EditSalesOrderRequest
) {
  const { data } = await apiClient.put<ApiSuccessResponse<SalesOrderDetail>>(
    `${ordersUrl(companyUuid, distributorUuid)}/${orderUuid}`,
    input
  )
  return data.data
}

export async function cancelSalesOrder(
  companyUuid: string,
  distributorUuid: string,
  orderUuid: string,
  input: CancelSalesOrderRequest
) {
  const { data } = await apiClient.post<ApiSuccessResponse<SalesOrderDetail>>(
    `${ordersUrl(companyUuid, distributorUuid)}/${orderUuid}/cancel`,
    input
  )
  return data.data
}

export async function getSalesOrderCancelReasons(
  companyUuid: string,
  distributorUuid: string
) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<SalesOrderCancelReason[]>
  >(`${ordersUrl(companyUuid, distributorUuid)}/cancel-reasons`)
  return data.data
}

export async function exportSalesOrders(
  companyUuid: string,
  distributorUuid: string,
  format: "csv" | "xlsx",
  params?: SalesOrderListParams
) {
  const { data } = await apiClient.get<Blob>(
    `${ordersUrl(companyUuid, distributorUuid)}/export`,
    {
      params: { ...listQuery(params), format },
      responseType: "blob",
      timeout: 60_000,
    }
  )
  return data
}
