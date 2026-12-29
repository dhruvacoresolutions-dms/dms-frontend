import { afterEach, describe, expect, it, vi } from "vitest"

import { getBrowserApiBaseUrl, resolveApiBaseUrl } from "./api-url"

const productionOptions = {
  nodeEnv: "production",
  localApiUrl: "",
}

describe("resolveApiBaseUrl", () => {
  it.each([
    ["luman-dev.microlence.com", "https://api-luman-dev.microlence.com"],
    ["luman-uat.microlence.com", "https://api-luman-uat.microlence.com"],
    ["luman.microlence.com", "https://api-luman.microlence.com"],
    ["allied-nippon-dev.microlence.com", "https://api-allied-nippon-dev.microlence.com"],
    ["app-dev.microlence.com", "https://api-app-dev.microlence.com"],
    ["app-uat.microlence.com", "https://api-app-uat.microlence.com"],
    ["app.microlence.com", "https://api-app.microlence.com"],
    ["luman-staging.microlence.com", "https://api-luman-staging.microlence.com"],
    ["luman-dev.extra.microlence.com", "https://api-luman-dev.extra.microlence.com"],
    ["www.microlence.com", "https://api-www.microlence.com"],
    ["Luman-Uat.Microlence.com.", "https://api-luman-uat.microlence.com"],
  ])("maps %s to %s", (hostname, expected) => {
    expect(resolveApiBaseUrl(hostname, productionOptions)).toBe(expected)
  })

  it.each([
    "microlence.com",
    "random.example.com",
    "-luman-dev.microlence.com",
    "luman-dev-.microlence.com",
    "luman_dev.microlence.com",
    "luman..microlence.com",
  ])("rejects unsupported hostname %s", (hostname) => {
    expect(() => resolveApiBaseUrl(hostname, productionOptions)).toThrow(
      "Unsupported application hostname"
    )
  })

  it("uses NEXT_PUBLIC_API_URL only in local development", () => {
    expect(
      resolveApiBaseUrl("localhost", {
        nodeEnv: "development",
        localApiUrl: "http://localhost:8000/",
      })
    ).toBe("http://localhost:8000")

    expect(
      resolveApiBaseUrl("luman-dev.microlence.com", {
        nodeEnv: "production",
        localApiUrl: "http://localhost:8000",
      })
    ).toBe("https://api-luman-dev.microlence.com")
  })

  it("rejects an invalid local override", () => {
    expect(() =>
      resolveApiBaseUrl("localhost", {
        nodeEnv: "development",
        localApiUrl: "/api",
      })
    ).toThrow("NEXT_PUBLIC_API_URL must be a valid absolute URL")
  })
})

describe("getBrowserApiBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it("uses NEXT_PUBLIC_API_URL when the browser hostname is unavailable", () => {
    vi.stubGlobal("window", undefined)
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api-dev.microlence.com")

    expect(getBrowserApiBaseUrl()).toBe("https://api-dev.microlence.com")
  })

  it("rejects an invalid NEXT_PUBLIC_API_URL on the server", () => {
    vi.stubGlobal("window", undefined)
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/api")

    expect(() => getBrowserApiBaseUrl()).toThrow(
      "NEXT_PUBLIC_API_URL must be a valid absolute URL"
    )
  })

  it("throws when neither window nor NEXT_PUBLIC_API_URL is available", () => {
    vi.stubGlobal("window", undefined)
    vi.stubEnv("NEXT_PUBLIC_API_URL", "")

    expect(() => getBrowserApiBaseUrl()).toThrow(
      "NEXT_PUBLIC_API_URL is required when the browser hostname is unavailable"
    )
  })
})
