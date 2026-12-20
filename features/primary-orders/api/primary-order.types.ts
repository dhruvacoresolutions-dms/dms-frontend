/** Primary orders (DMS admin): distributor purchase orders on mapped suppliers. No SAP yet. */

export type PrimaryOrderStatus =
  | "SUBMITTED"
  | "SYNC_PENDING"
  | "SYNCED"
  | "UNDER_PROCESSING"
  | "CONFIRMED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "MODIFICATION_REQUESTED"
  | "CANCELLATION_REQUESTED"
  | "MODIFIED"
  | "CANCELLED"
  | "REJECTED"
  | "SYNC_FAILED"

export type PrimaryOrderSourceChannel = "SFA_MOBILE" | "ADMIN_WEB"

export type ChangeRequestType = "MODIFICATION" | "CANCELLATION"

export type ChangeRequestStatus = "OPEN" | "RESOLVED" | "REJECTED"

export type ChangeDecision = "APPROVE" | "REJECT"

export type OrderLineInput = {
  productUuid: string
  quantity: number
}

export type CreatePrimaryOrderRequest = {
  clientReference: string
  distributorUuid: string
  supplierUuid: string
  remarks?: string
  items: OrderLineInput[]
}

export type ModificationRequestInput = {
  details: string
  items?: OrderLineInput[]
}

export type CancellationRequestInput = {
  details: string
}

export type StatusChangeRequest = {
  status: PrimaryOrderStatus
  reason?: string
  version?: number
}

export type ModifyPrimaryOrderRequest = {
  items: OrderLineInput[]
  reason: string
  version?: number
}

export type CancelPrimaryOrderRequest = {
  reason: string
  version?: number
}

export type ResolveChangeRequestInput = {
  decision: ChangeDecision
  resolutionNote: string
  items?: OrderLineInput[]
}

export type PrimaryOrderParty = {
  uuid: string
  code: string
  name: string
}

export type SupplierParty = PrimaryOrderParty & {
  addressLine1: string | null
  addressLine2: string | null
  addressLine3: string | null
  pincode: string | null
}

export type PrimaryOrderRow = {
  orderUuid: string
  orderNumber: string
  orderDate: string
  distributor: PrimaryOrderParty
  supplier: SupplierParty
  totalQuantity: number
  itemCount: number
  totalAmount: number
  status: PrimaryOrderStatus
  sapSyncStatus: string
  createdBy?: string | null
  createdAt: string
  version: number
}

export type PrimaryOrderItem = {
  lineNo: number
  productUuid: string
  productCode: string
  productName: string
  orderedQuantity: number
  unitPrice: number
  discount: number
  taxRate: number | null
  taxAmount: number
  lineTotal: number
}

export type PrimaryOrderHistoryEntry = {
  previousStatus: PrimaryOrderStatus | null
  currentStatus: PrimaryOrderStatus
  changedBy?: string | null
  reason?: string | null
  changedAt: string
}

export type PrimaryOrderChangeRequest = {
  changeRequestUuid: string
  orderUuid: string
  type: ChangeRequestType
  status: ChangeRequestStatus
  requestedBy?: string | null
  details: string
  requestedItems: OrderLineInput[] | null
  resolvedBy: string | null
  resolutionNote: string | null
  createdAt: string
  resolvedAt: string | null
}

export type PrimaryOrderDetail = PrimaryOrderRow & {
  grossAmount: number
  discountAmount: number
  taxAmount: number
  sapOrderReference: string | null
  clientReference: string
  remarks: string | null
  sourceChannel: PrimaryOrderSourceChannel
  updatedAt: string
  items: PrimaryOrderItem[]
  statusHistory: PrimaryOrderHistoryEntry[]
  changeRequests: PrimaryOrderChangeRequest[]
}

export type PrimaryOrderCreated = PrimaryOrderDetail & {
  replayed: boolean
}

export type PrimaryOrderStatusView = {
  orderUuid: string
  orderNumber: string
  status: PrimaryOrderStatus
  sapSyncStatus: string
  sapOrderReference: string | null
  updatedAt: string
  version: number
  history: PrimaryOrderHistoryEntry[]
}

export type PrimaryOrderListParams = {
  orderNumber?: string
  supplierUuid?: string
  distributorUuid?: string
  fromDate?: string
  toDate?: string
  status?: PrimaryOrderStatus
  page?: number
  size?: number
}

/** Admin web lookups (`/primary-orders/lookups/**`). */
export type DistributorOption = {
  distributorUuid: string
  distributorCode: string
  name: string
  mappedSuppliers: number
}

export type SupplierOption = {
  supplierUuid: string
  supplierCode: string
  name: string
  addressLine1: string | null
  addressLine2: string | null
  addressLine3: string | null
  pincode: string | null
}

export type ProductOption = {
  productUuid: string
  productCode: string
  name: string
  purchaseRate: number | null
  taxRate: number | null
  orderable: boolean
  size?: string | null
  brandUuid?: string | null
  brandName?: string | null
  oemPartNumber?: string | null
}

/** Distributor → supplier mapping (company-scoped routes). */
export type SupplierMapping = {
  mappingUuid: string
  distributorUuid: string
  supplierUuid: string
  supplierCode: string
  supplierName: string
  supplierStatus: string
  status: string
  createdAt?: string | null
}

/** Admin status moves allowed by the backend policy (status endpoint only). */
export const ADMIN_STATUS_MOVES: Partial<
  Record<PrimaryOrderStatus, PrimaryOrderStatus[]>
> = {
  SUBMITTED: ["SYNC_PENDING", "UNDER_PROCESSING", "CONFIRMED", "REJECTED"],
  SYNC_PENDING: ["SYNCED", "SYNC_FAILED"],
  SYNC_FAILED: ["SYNC_PENDING", "REJECTED"],
  SYNCED: ["UNDER_PROCESSING", "CONFIRMED", "REJECTED"],
  UNDER_PROCESSING: ["CONFIRMED", "REJECTED"],
  CONFIRMED: ["PARTIALLY_FULFILLED", "FULFILLED"],
  PARTIALLY_FULFILLED: ["FULFILLED"],
  MODIFIED: ["SYNC_PENDING", "UNDER_PROCESSING", "CONFIRMED", "REJECTED"],
}

export const MODIFIABLE_STATUSES: PrimaryOrderStatus[] = [
  "SUBMITTED",
  "SYNC_PENDING",
  "SYNC_FAILED",
  "SYNCED",
  "UNDER_PROCESSING",
  "MODIFIED",
]

export const CANCELLABLE_STATUSES: PrimaryOrderStatus[] = [
  "SUBMITTED",
  "SYNC_PENDING",
  "SYNC_FAILED",
  "SYNCED",
  "UNDER_PROCESSING",
  "MODIFIED",
  "CONFIRMED",
]

export const ALL_ORDER_STATUSES: PrimaryOrderStatus[] = [
  "SUBMITTED",
  "SYNC_PENDING",
  "SYNCED",
  "UNDER_PROCESSING",
  "CONFIRMED",
  "PARTIALLY_FULFILLED",
  "FULFILLED",
  "MODIFICATION_REQUESTED",
  "CANCELLATION_REQUESTED",
  "MODIFIED",
  "CANCELLED",
  "REJECTED",
  "SYNC_FAILED",
]
