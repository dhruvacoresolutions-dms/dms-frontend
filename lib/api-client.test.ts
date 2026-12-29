import { AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { apiClient } from "./api-client"
import { PLATFORM_ADMIN_ROLE } from "./company-context-header"
import { useAuthStore } from "@/stores/auth-store"

const originalAdapter = apiClient.defaults.adapter
let lastConfig: InternalAxiosRequestConfig | null = null

const captureAdapter: AxiosAdapter = async (config) => {
  lastConfig = config
  return {
    data: { success: true, timestamp: "2026-12-20T10:00:00Z", data: {} },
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

function setSession(roles: string[], companyUuid: string | null = null) {
  useAuthStore.setState({
    session: {
      accessToken: "test-token",
      tokenType: "Bearer",
      expiresIn: 3600,
      expiresAt: Date.now() + 3_600_000,
      renewedAt: Date.now(),
      mustChangePassword: false,
      user: {
        userUuid: "user-public-uuid",
        username: "tester",
        displayName: "Tester",
        companyUuid,
        companyCode: null,
        roles,
      },
    },
  })
}

describe("apiClient dynamic routing and company context", () => {
  beforeEach(() => {
    lastConfig = null
    useAuthStore.setState({ session: null })
    apiClient.defaults.adapter = captureAdapter
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
    useAuthStore.setState({ session: null })
  })

  it("resolves the company API host and strips company context for company users", async () => {
    setHostname("luman-dev.microlence.com")
    setSession(["COMPANY_ADMIN"], "luman-company-uuid")

    await apiClient.get("/api/v1/me/access", {
      headers: { "X-Company-Context": "luman-company-uuid" },
    })

    expect(lastConfig?.baseURL).toBe("https://api-luman-dev.microlence.com")
    expect(lastConfig?.headers.get("X-Company-Context")).toBeUndefined()
  })

  it("sends the explicitly selected public UUID for platform admins", async () => {
    setHostname("app-dev.microlence.com")
    setSession([PLATFORM_ADMIN_ROLE])

    await apiClient.get("/api/v1/companies/company-public-uuid/users", {
      headers: { "X-Company-Context": "company-public-uuid" },
    })

    expect(lastConfig?.baseURL).toBe("https://api-app-dev.microlence.com")
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(
      "company-public-uuid"
    )
  })

  it("updates company context when the selected company changes", async () => {
    setHostname("app-dev.microlence.com")
    setSession([PLATFORM_ADMIN_ROLE])

    await apiClient.get("/api/v1/companies/company-one/users", {
      headers: { "X-Company-Context": "company-one-public-uuid" },
    })
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(
      "company-one-public-uuid"
    )

    await apiClient.get("/api/v1/companies/company-two/users", {
      headers: { "X-Company-Context": "company-two-public-uuid" },
    })
    expect(lastConfig?.headers.get("X-Company-Context")).toBe(
      "company-two-public-uuid"
    )
  })

  it("never sends company context or bearer tokens on login", async () => {
    setHostname("luman-dev.microlence.com")
    setSession([PLATFORM_ADMIN_ROLE])

    await apiClient.post(
      "/api/v1/auth/login",
      { username: "tester", password: "secret", channel: "ADMIN_WEB" },
      { headers: { "X-Company-Context": "company-public-uuid" } }
    )

    expect(lastConfig?.baseURL).toBe("https://api-luman-dev.microlence.com")
    expect(lastConfig?.headers.get("X-Company-Context")).toBeUndefined()
    expect(lastConfig?.headers.get("Authorization")).toBeUndefined()
  })

  it("fails safely before sending a request from an unsupported hostname", async () => {
    setHostname("random.example.com")

    await expect(apiClient.get("/api/v1/auth/me")).rejects.toThrow(
      "Unsupported application hostname"
    )
    expect(lastConfig).toBeNull()
  })
})
