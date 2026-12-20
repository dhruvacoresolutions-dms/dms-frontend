import { describe, expect, it } from "vitest"

import {
  PLATFORM_ADMIN_ROLE,
  resolveCompanyContextHeader,
} from "./company-context-header"

describe("resolveCompanyContextHeader", () => {
  it("does not attach company context for company users", () => {
    expect(
      resolveCompanyContextHeader({
        roles: ["COMPANY_ADMIN"],
        requestedCompanyUuid: "company-public-uuid",
        url: "/api/v1/companies/company-public-uuid/users",
      })
    ).toBeUndefined()
  })

  it("attaches the explicitly selected public UUID for platform admins", () => {
    expect(
      resolveCompanyContextHeader({
        roles: [PLATFORM_ADMIN_ROLE],
        requestedCompanyUuid: "selected-company-public-uuid",
        url: "/api/v1/companies/selected-company-public-uuid/users",
      })
    ).toBe("selected-company-public-uuid")
  })

  it("reflects a changed company selection on the next request", () => {
    const roles = [PLATFORM_ADMIN_ROLE]
    const request = (requestedCompanyUuid: string) =>
      resolveCompanyContextHeader({ roles, requestedCompanyUuid })

    expect(request("company-one-public-uuid")).toBe("company-one-public-uuid")
    expect(request("company-two-public-uuid")).toBe("company-two-public-uuid")
  })

  it("never attaches company context to login", () => {
    expect(
      resolveCompanyContextHeader({
        roles: [PLATFORM_ADMIN_ROLE],
        requestedCompanyUuid: "company-public-uuid",
        url: "/api/v1/auth/login",
      })
    ).toBeUndefined()
  })

  it("does not infer a selected company when no UUID was supplied", () => {
    expect(
      resolveCompanyContextHeader({ roles: [PLATFORM_ADMIN_ROLE] })
    ).toBeUndefined()
  })
})
