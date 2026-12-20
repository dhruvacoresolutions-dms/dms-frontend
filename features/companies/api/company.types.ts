export type CompanyStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED"

export type BusinessDomain = "FMCG" | "AUTOMOTIVE"

export type CompanyType =
  | "MANUFACTURER"
  | "DISTRIBUTOR"
  | "DEALER"
  | "RETAILER"
  | "SERVICE_PROVIDER"
  | "OTHER"

export type SubscriptionPlan = "TRIAL" | "BASIC" | "STANDARD" | "PROFESSIONAL" | "ENTERPRISE"

export type FinancialYear = "APR_MAR" | "JAN_DEC" | "JUL_JUN"

export type ErpSystemType = "SAP" | "ORACLE" | "DYNAMICS" | "OTHER" | "NONE"

export type PrimaryAddressRequest = {
  addressType: string
  line1: string
  line2?: string
  city: string
  state: string
  district?: string
  postalCode: string
  countryCode: string
  primary: boolean
}

export type PrimaryContactRequest = {
  name: string
  mobile: string
  email: string
}

export type CreateCompanyRequest = {
  companyCode: string
  companyName: string
  legalName?: string
  companyType: CompanyType
  businessDomain: BusinessDomain
  gstin?: string
  pan?: string
  cin?: string
  primaryAddress: PrimaryAddressRequest
  primaryContact: PrimaryContactRequest
  website?: string
  financialYear: FinancialYear
  currency: string
  timeZone: string
  subscriptionPlan: SubscriptionPlan
  erpSystem: ErpSystemType
  externalCompanyCode?: string
  enabledFeatures: string[]
}

export type CompanySummaryResponse = {
  publicId: string
  companyCode: string
  companyName: string
  legalName?: string
  status: string
  businessDomain: string
  erpSystem: ErpSystemType
  externalCompanyCode?: string
  enabledFeatures?: string[]
  // Detail fields returned by GET /companies/{uuid}
  companyType?: CompanyType
  gstin?: string
  pan?: string
  cin?: string
  website?: string
  financialYear?: FinancialYear
  currency?: string
  timeZone?: string
  subscriptionPlan?: SubscriptionPlan
  primaryAddress?: PrimaryAddressRequest
  primaryContact?: PrimaryContactRequest
}

/** PUT /companies/{uuid} — mirrors create minus code/type/features. */
export type UpdateCompanyRequest = {
  companyName: string
  legalName?: string
  businessDomain: BusinessDomain
  gstin?: string
  pan?: string
  cin?: string
  primaryAddress: PrimaryAddressRequest
  primaryContact: PrimaryContactRequest
  website?: string
  financialYear: FinancialYear
  currency: string
  timeZone: string
  subscriptionPlan: SubscriptionPlan
  erpSystem: ErpSystemType
  externalCompanyCode?: string
}

/** PATCH /companies/{uuid}/status — company lifecycle transition. */
export type UpdateCompanyStatusRequest = {
  status: CompanyStatus
}

export type CreateCompanyResponse = {
  company: CompanySummaryResponse
  bootstrapAdmin: {
    username: string
    temporaryPassword: string
    mustChangePassword: boolean
  }
}

export type AddressResponse = {
  addressUuid: string
  addressType: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  countryCode: string
  isPrimary: boolean
}

export type CreateAddressRequest = {
  addressType: string
  line1: string
  line2?: string
  city: string
  state?: string
  postalCode?: string
  countryCode: string
  primary?: boolean
}

export type FeatureEntitlementRequest = {
  enabledFeatures: string[]
}

/** Backend `TenantDomainResponse` (login-domain endpoints). */
export type LoginDomainApplication =
  | "ADMIN_WEB"
  | "SFA_MOBILE"
  | "LOYALTY_MOBILE"

export type TenantDomainResponse = {
  publicId: string
  hostname: string
  application: LoginDomainApplication | string
  primary: boolean
  status: string
}

export type CreateTenantDomainRequest = {
  hostname: string
  application: LoginDomainApplication
  primary: boolean
}

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type CompanyListParams = {
  search?: string
  query?: string
  page?: number
  size?: number
}

/** Query params for listing a company's addresses. */
export type CompanyAddressListParams = {
  search?: string
}
