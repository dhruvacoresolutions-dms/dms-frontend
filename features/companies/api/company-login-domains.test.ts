import {
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "@/lib/api-client"
import {
  addCompanyLoginDomain,
  getCompanyLoginDomains,
  setCompanyLoginDomainStatus,
  setPrimaryCompanyLoginDomain,
} from "./company.api"
import { useAuthStore } from "@/stores/auth-store"
import { PLATFORM_ADMIN_ROLE } from "@/lib/company-context-header"

const COMPANY_UUID = "11111111-1111-4111-8111-111111111111"
const DOMAIN_UUID = "22222222-2222-4222-8222-222222222222"

const originalAdapter = apiClient.defaults.adapter
let lastConfig: InternalAxiosRequestConfig | null = null

const captureAdapter: AxiosAdapter = async (config) => {
  lastConfig = config
  return {
    data: {
      success: true,
      code: "SUCCESS",
      message: "ok",
      correlationId: null,
      timestamp: "2026-12-21T10:00:00Z",
      data: config.method === "get" ? [] : {},
    },
    status: 200,
    statusText: "OK",
    headers: new AxiosHeaders(),
    config,
  }
}

function setHostname(hostname: string) {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { hostname },
  })
}

const companiesBase = `/api/v1/companies/${COMPANY_UUID}/login-domains`

describe("company login-domain API", () => {
  beforeEach(() => {
    lastConfig = null
    apiClient.defaults.adapter = captureAdapter
    setHostname("app-dev.microlence.com")
    useAuthStore.setState({
      session: {
        accessToken: "platform-token",
        tokenType: "Bearer",
        expiresIn: 3600,
        expiresAt: Date.now() + 3_600_000,
        renewedAt: Date.now(),
        mustChangePassword: false,
        user: {
          userUuid: "platform-user-uuid",
          username: "root",
          displayName: "Root",
          companyUuid: null,
          companyCode: null,
          roles: [PLATFORM_ADMIN_ROLE],
        },
      },
    })
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
    useAuthStore.setState({ session: null })
  })

  it("lists login domains for the company", async () => {
    await getCompanyLoginDomains(COMPANY_UUID)

    expect(lastConfig?.method).toBe("get")
    expect(lastConfig?.url).toBe(companiesBase)
    expect(lastConfig?.baseURL).toBe("https://api-app-dev.microlence.com")
    // BusinessAuthorizationInterceptor rejects company-scoped paths without a
    // verified X-Company-Context matching the path companyUuid.
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(COMPANY_UUID)
  })

  it("adds a login domain with the ADMIN_WEB application", async () => {
    await addCompanyLoginDomain(COMPANY_UUID, {
      hostname: "luman-dev.microlence.com",
      application: "ADMIN_WEB",
      primary: true,
    })

    expect(lastConfig?.method).toBe("post")
    expect(lastConfig?.url).toBe(companiesBase)
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(COMPANY_UUID)
    expect(JSON.parse(String(lastConfig?.data))).toEqual({
      hostname: "luman-dev.microlence.com",
      application: "ADMIN_WEB",
      primary: true,
    })
  })

  it("sets a domain as primary", async () => {
    await setPrimaryCompanyLoginDomain(COMPANY_UUID, DOMAIN_UUID)

    expect(lastConfig?.method).toBe("patch")
    expect(lastConfig?.url).toBe(`${companiesBase}/${DOMAIN_UUID}/primary`)
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(COMPANY_UUID)
  })

  it("toggles domain status via the active query param", async () => {
    await setCompanyLoginDomainStatus(COMPANY_UUID, DOMAIN_UUID, false)

    expect(lastConfig?.method).toBe("patch")
    expect(lastConfig?.url).toBe(`${companiesBase}/${DOMAIN_UUID}/status`)
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(COMPANY_UUID)
    expect(lastConfig?.params).toEqual({ active: false })
  })
})
