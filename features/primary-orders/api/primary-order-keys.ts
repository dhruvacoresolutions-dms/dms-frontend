/** Query keys for primary orders. Company-scoped like attendance. */
export const primaryOrderKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "primary-orders"] as const,
  lists: (companyUuid: string) =>
    [...primaryOrderKeys.all(companyUuid), "list"] as const,
  list: (companyUuid: string, params?: Record<string, unknown>) =>
    [...primaryOrderKeys.lists(companyUuid), params] as const,
  detail: (companyUuid: string, orderUuid: string) =>
    [...primaryOrderKeys.all(companyUuid), "detail", orderUuid] as const,
  status: (companyUuid: string, orderUuid: string) =>
    [...primaryOrderKeys.all(companyUuid), "status", orderUuid] as const,
  distributorOptions: (companyUuid: string, q?: string) =>
    [
      ...primaryOrderKeys.all(companyUuid),
      "lookup-distributors",
      q ?? "",
    ] as const,
  supplierOptions: (companyUuid: string, distributorUuid: string) =>
    [
      ...primaryOrderKeys.all(companyUuid),
      "lookup-suppliers",
      distributorUuid,
    ] as const,
  productOptions: (companyUuid: string, params?: Record<string, unknown>) =>
    [...primaryOrderKeys.all(companyUuid), "lookup-products", params] as const,
  supplierMappings: (companyUuid: string, distributorUuid: string) =>
    [
      ...primaryOrderKeys.all(companyUuid),
      "supplier-mappings",
      distributorUuid,
    ] as const,
} as const
