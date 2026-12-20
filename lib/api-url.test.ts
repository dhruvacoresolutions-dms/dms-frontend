import { describe, expect, it } from "vitest"

import { resolveApiBaseUrl } from "./api-url"

describe("resolveApiBaseUrl", () => {
  it.each([
    ["luman-dev.microlence.com", "https://luman-api-dev.microlence.com"],
    [
      "alliednippon-dev.microlence.com",
      "https://alliednippon-api-dev.microlence.com",
    ],
    ["app.dev.microlence.com", "https://api-dev.microlence.com"],
    ["tata-staging.microlence.com", "https://tata-api-staging.microlence.com"],
    ["app.staging.microlence.com", "https://api-staging.microlence.com"],
    ["app.prod.microlence.com", "https://api-prod.microlence.com"],
    ["reliance-staging.microlence.com", "https://reliance-api-staging.microlence.com"],
  ])("maps %s to %s", (hostname, expected) => {
    expect(
      resolveApiBaseUrl(hostname, { nodeEnv: "production", localApiUrl: "https://ignored.example" })
    ).toBe(expected)
  })

  it.each([
    "microlence.com",
    "www.microlence.com",
    "random.example.com",
    "unknown.microlence.com",
    "app.microlence.com",
    "app-dev.microlence.com",
    "app.unknown.microlence.com",
    "luman.microlence.com",
    "luman-dev.extra.microlence.com",
    "-luman-dev.microlence.com",
    "luman-dev-.microlence.com",
  ])("rejects unsupported hostname %s", (hostname) => {
    expect(() =>
      resolveApiBaseUrl(hostname, { nodeEnv: "production", localApiUrl: "https://ignored.example" })
    ).toThrow("Unsupported application hostname")
  })

  it("uses NEXT_PUBLIC_API_URL only in local development", () => {
    expect(
      resolveApiBaseUrl("localhost", {
        nodeEnv: "development",
        localApiUrl: "http://localhost:8000/",
      })
    ).toBe("http://localhost:8000")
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
