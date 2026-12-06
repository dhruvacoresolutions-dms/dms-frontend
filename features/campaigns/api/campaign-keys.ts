export const campaignKeys = {
  all: (companyUuid: string) =>
    ["companies", companyUuid, "campaigns"] as const,
  lists: (companyUuid: string) => [...campaignKeys.all(companyUuid), "list"] as const,
  list: (companyUuid: string, params?: Record<string, unknown>) =>
    [...campaignKeys.lists(companyUuid), params] as const,
  details: (companyUuid: string) =>
    [...campaignKeys.all(companyUuid), "detail"] as const,
  detail: (companyUuid: string, campaignUuid: string) =>
    [...campaignKeys.details(companyUuid), campaignUuid] as const,
} as const
