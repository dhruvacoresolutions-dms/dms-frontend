/** Secondary (sales) orders booked per distributor, incl. SFA-created ones. */

export type SalesOrderStatus = "PENDING" | "SERVICED" | "CANCELLED"

export type SalesOrderType = "SALES" | "PURCHASE"

export type SalesOrderSource = "MANUAL" | "SFA"

export type SalesOrderTier = "PRIMARY" | "SECONDARY"

export type SalesOrderLineInput = {
  productUuid: string
  orderedQty: number
}

export type CreateSalesOrderRequest = {
  customerUuid: string
  salesmanEmployeeUuid: string
  poReference?: string
  /** Idempotency key: replaying the same key returns the stored order. */
  clientRequestId: string
  items: SalesOrderLineInput[]
}

export type EditSalesOrderLineInput = {
  productUuid: string
  quantity: number
}

export type EditSalesOrderRequest = {
  items: EditSalesOrderLineInput[]
  salesmanEmployeeUuid: string
  poReference?: string
  version: number
}

export type CancelSalesOrderRequest = {
  reasonCode: string
  remarks?: string
  version: number
}

export type SalesOrderCancelReason = {
  code: string
  label: string
}

export type SalesOrderRow = {
  orderUuid: string
  orderNumber: string
  orderDate: string
  status: SalesOrderStatus
  orderType: SalesOrderType
  source: SalesOrderSource
  customerUuid: string
  customerCode: string
  shopName: string
  territoryUuid?: string | null
  salesmanEmployeeUuid?: string | null
  poReference?: string | null
  skuCount: number
  totalQty: number
  totalAmount: number
  createdAt: string
  version: number
  cancelReasonCode?: string | null
  cancelRemarks?: string | null
  cancelledAt?: string | null
  cancelledBy?: string | null
  createdBy?: string | null
  updatedBy?: string | null
  updatedAt?: string | null
  canEdit: boolean
  canCancel: boolean
}

export type SalesOrderItem = {
  lineNo: number
  productUuid: string
  productCode: string
  productName: string
  uom?: string | null
  orderedQty: number
  billedQty: number
  rate: number
  gstPercent: number
  hsn?: string | null
  discountAmount: number
  taxAmount: number
  lineTotal: number
  isFreeGoods: boolean
  mrp?: number | null
}

export type SalesOrderShippingAddress = {
  uuid: string
  label: string
  addressLine1?: string | null
  addressLine2?: string | null
  city?: string | null
  state?: string | null
  pincode?: string | null
  latitude?: number | null
  longitude?: number | null
}

export type SalesOrderDetail = {
  orderUuid: string
  orderNumber: string
  orderDate: string
  status: SalesOrderStatus
  orderType: SalesOrderType
  source: SalesOrderSource
  distributorUuid: string
  distributorBranchUuid?: string | null
  customerUuid: string
  customerCode: string
  shopName: string
  territoryUuid?: string | null
  salesmanEmployeeUuid?: string | null
  poReference?: string | null
  clientRequestId?: string | null
  grossAmount: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  items: SalesOrderItem[]
  createdBy?: string | null
  createdAt: string
  updatedBy?: string | null
  updatedAt?: string | null
  version: number
  companyUuid?: string | null
  visitUuid?: string | null
  sfaReference?: string | null
  cancelReasonCode?: string | null
  cancelRemarks?: string | null
  cancelledAt?: string | null
  cancelledBy?: string | null
  orderTier?: SalesOrderTier | null
  shippingAddress?: SalesOrderShippingAddress | null
  canEdit: boolean
  canCancel: boolean
}

export type SalesOrderListParams = {
  fromDate?: string
  toDate?: string
  territoryUuid?: string
  customerUuid?: string
  status?: SalesOrderStatus
  orderType?: SalesOrderType
  source?: SalesOrderSource
  salesmanEmployeeUuid?: string
  q?: string
  page?: number
  size?: number
}
