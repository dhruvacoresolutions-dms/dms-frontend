/** Query keys for sales (secondary) orders, scoped by company + distributor. */
export const salesOrderKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "sales-orders"] as const,
  lists: (companyUuid: string, distributorUuid: string) =>
    [...salesOrderKeys.all(companyUuid), distributorUuid, "list"] as const,
  list: (
    companyUuid: string,
    distributorUuid: string,
    params?: Record<string, unknown>
  ) => [...salesOrderKeys.lists(companyUuid, distributorUuid), params] as const,
  detail: (companyUuid: string, distributorUuid: string, orderUuid: string) =>
    [
      ...salesOrderKeys.all(companyUuid),
      distributorUuid,
      "detail",
      orderUuid,
    ] as const,
  cancelReasons: (companyUuid: string, distributorUuid: string) =>
    [
      ...salesOrderKeys.all(companyUuid),
      distributorUuid,
      "cancel-reasons",
    ] as const,
} as const
