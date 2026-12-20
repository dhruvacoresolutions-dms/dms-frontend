export const PLATFORM_ADMIN_ROLE = "PLATFORM_ADMINISTRATOR"
export const COMPANY_CONTEXT_HEADER = "X-Company-Context"

type CompanyContextRequest = {
  roles: readonly string[]
  requestedCompanyUuid?: string | null
  url?: string
}

/**
 * Company context is supplied by the scoped API service (public UUID only) and
 * is valid only for platform administrators. Login is always context-free.
 */
export function resolveCompanyContextHeader({
  roles,
  requestedCompanyUuid,
  url,
}: CompanyContextRequest): string | undefined {
  const isLogin = url?.split("?")[0].endsWith("/api/v1/auth/login") ?? false

  if (
    isLogin ||
    !roles.includes(PLATFORM_ADMIN_ROLE) ||
    !requestedCompanyUuid ||
    requestedCompanyUuid === "current"
  ) {
    return undefined
  }

  return requestedCompanyUuid
}
