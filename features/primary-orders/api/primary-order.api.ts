import { apiClient } from "@/lib/api-client"
import type { ApiSuccessResponse } from "@/lib/api-client"
import type { PageResponse } from "@/features/companies/api/company.types"
import type {
  CancelPrimaryOrderRequest,
  CancellationRequestInput,
  CreatePrimaryOrderRequest,
  DistributorOption,
  ModifyPrimaryOrderRequest,
  ModificationRequestInput,
  PrimaryOrderChangeRequest,
  PrimaryOrderCreated,
  PrimaryOrderDetail,
  PrimaryOrderListParams,
  PrimaryOrderRow,
  PrimaryOrderStatusView,
  ProductOption,
  ResolveChangeRequestInput,
  StatusChangeRequest,
  SupplierMapping,
  SupplierOption,
} from "./primary-order.types"

const ordersUrl = "/api/v1/primary-orders"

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

// ── Orders ───────────────────────────────────────────────────────────────────

export async function getPrimaryOrders(params?: PrimaryOrderListParams) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<PrimaryOrderRow>>
  >(ordersUrl, {
    params: {
      ...queryParams({
        orderNumber: params?.orderNumber,
        supplierUuid: params?.supplierUuid,
        distributorUuid: params?.distributorUuid,
        fromDate: params?.fromDate,
        toDate: params?.toDate,
        status: params?.status,
      }),
      page: params?.page ?? 0,
      size: Math.min(params?.size ?? 20, 100),
    },
  })
  return data.data
}

export async function getPrimaryOrder(orderUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<PrimaryOrderDetail>>(
    `${ordersUrl}/${orderUuid}`
  )
  return data.data
}

export async function createPrimaryOrder(input: CreatePrimaryOrderRequest) {
  const { data } = await apiClient.post<
    ApiSuccessResponse<PrimaryOrderCreated>
  >(ordersUrl, input)
  return data.data
}

export async function getPrimaryOrderStatus(orderUuid: string) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PrimaryOrderStatusView>
  >(`${ordersUrl}/${orderUuid}/status`)
  return data.data
}

/** Always 404 until SAP is connected — the UI surfaces the backend message. */
export async function getPrimaryOrderInvoice(orderUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<unknown>>(
    `${ordersUrl}/${orderUuid}/invoice`
  )
  return data.data
}

export async function changePrimaryOrderStatus(
  orderUuid: string,
  input: StatusChangeRequest
) {
  const { data } = await apiClient.post<ApiSuccessResponse<PrimaryOrderDetail>>(
    `${ordersUrl}/${orderUuid}/status`,
    input
  )
  return data.data
}

export async function modifyPrimaryOrder(
  orderUuid: string,
  input: ModifyPrimaryOrderRequest
) {
  const { data } = await apiClient.post<ApiSuccessResponse<PrimaryOrderDetail>>(
    `${ordersUrl}/${orderUuid}/modify`,
    input
  )
  return data.data
}

export async function cancelPrimaryOrder(
  orderUuid: string,
  input: CancelPrimaryOrderRequest
) {
  const { data } = await apiClient.post<ApiSuccessResponse<PrimaryOrderDetail>>(
    `${ordersUrl}/${orderUuid}/cancel`,
    input
  )
  return data.data
}

export async function requestModification(
  orderUuid: string,
  input: ModificationRequestInput
) {
  const { data } = await apiClient.post<
    ApiSuccessResponse<PrimaryOrderChangeRequest>
  >(`${ordersUrl}/${orderUuid}/modification-request`, input)
  return data.data
}

export async function requestCancellation(
  orderUuid: string,
  input: CancellationRequestInput
) {
  const { data } = await apiClient.post<
    ApiSuccessResponse<PrimaryOrderChangeRequest>
  >(`${ordersUrl}/${orderUuid}/cancellation-request`, input)
  return data.data
}

export async function resolveChangeRequest(
  changeRequestUuid: string,
  input: ResolveChangeRequestInput
) {
  const { data } = await apiClient.post<
    ApiSuccessResponse<PrimaryOrderChangeRequest>
  >(`${ordersUrl}/change-requests/${changeRequestUuid}/resolve`, input)
  return data.data
}

// ── Lookups (admin web) ──────────────────────────────────────────────────────

export async function lookupDistributors(q?: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<DistributorOption[]>>(
    `${ordersUrl}/lookups/distributors`,
    { params: queryParams({ q }) }
  )
  return data.data
}

export async function lookupSuppliers(distributorUuid: string) {
  const { data } = await apiClient.get<ApiSuccessResponse<SupplierOption[]>>(
    `${ordersUrl}/lookups/distributors/${distributorUuid}/suppliers`
  )
  return data.data
}

export async function lookupProducts(
  distributorUuid: string,
  supplierUuid: string,
  params?: { q?: string; page?: number; size?: number }
) {
  const { data } = await apiClient.get<
    ApiSuccessResponse<PageResponse<ProductOption>>
  >(
    `${ordersUrl}/lookups/distributors/${distributorUuid}/suppliers/${supplierUuid}/products`,
    {
      params: {
        ...queryParams({ q: params?.q }),
        page: params?.page ?? 0,
        size: Math.min(params?.size ?? 20, 100),
      },
    }
  )
  return data.data
}

// ── Supplier mappings ────────────────────────────────────────────────────────

function mappingsUrl(companyUuid: string, distributorUuid: string) {
  return `/api/v1/companies/${companyUuid}/distributors/${distributorUuid}/supplier-mappings`
}

export async function getSupplierMappings(
  companyUuid: string,
  distributorUuid: string
) {
  const { data } = await apiClient.get<ApiSuccessResponse<SupplierMapping[]>>(
    mappingsUrl(companyUuid, distributorUuid)
  )
  return data.data
}

export async function addSupplierMapping(
  companyUuid: string,
  distributorUuid: string,
  supplierUuid: string
) {
  const { data } = await apiClient.post<ApiSuccessResponse<SupplierMapping>>(
    mappingsUrl(companyUuid, distributorUuid),
    { supplierUuid }
  )
  return data.data
}

export async function removeSupplierMapping(
  companyUuid: string,
  distributorUuid: string,
  supplierUuid: string
) {
  const { data } = await apiClient.delete<ApiSuccessResponse<unknown>>(
    `${mappingsUrl(companyUuid, distributorUuid)}/${supplierUuid}`
  )
  return data.data
}
