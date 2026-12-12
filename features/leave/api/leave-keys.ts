/** Query keys for admin leave. Company-scoped like attendance. */
export const leaveKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "leave-admin"] as const,
  types: (companyUuid: string, status?: string) =>
    [...leaveKeys.all(companyUuid), "types", status ?? "ALL"] as const,
  type: (companyUuid: string, typeUuid: string) =>
    [...leaveKeys.all(companyUuid), "type", typeUuid] as const,
  requests: (companyUuid: string, params?: Record<string, unknown>) =>
    [...leaveKeys.all(companyUuid), "requests", params] as const,
  request: (companyUuid: string, requestUuid: string) =>
    [...leaveKeys.all(companyUuid), "request", requestUuid] as const,
  balances: (companyUuid: string, params?: Record<string, unknown>) =>
    [...leaveKeys.all(companyUuid), "balances", params] as const,
} as const
