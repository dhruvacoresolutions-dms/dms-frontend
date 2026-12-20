import { describe, expect, it } from "vitest"

import { loginDomainSchema } from "./login-domain.schema"

describe("loginDomainSchema", () => {
  it("accepts a valid hostname and lowercases it", () => {
    expect(
      loginDomainSchema.parse({
        hostname: "  LumaN-Dev.Microlence.COM  ",
        primary: true,
      })
    ).toEqual({ hostname: "luman-dev.microlence.com", primary: true })
  })

  it("accepts a multi-label company hostname", () => {
    expect(
      loginDomainSchema.parse({
        hostname: "alliednippon-staging.microlence.com",
        primary: false,
      }).hostname
    ).toBe("alliednippon-staging.microlence.com")
  })

  it.each([
    "",
    "   ",
    "-luman-dev.microlence.com",
    "luman-dev.microlence.com-",
    "bad host.microlence.com",
    "bad_host.microlence.com",
    "luman/dev.microlence.com",
  ])("rejects invalid hostname %j", (hostname) => {
    expect(() =>
      loginDomainSchema.parse({ hostname, primary: false })
    ).toThrow()
  })

  it("rejects hostnames over 253 characters", () => {
    expect(() =>
      loginDomainSchema.parse({
        hostname: `${"a".repeat(250)}.com`,
        primary: false,
      })
    ).toThrow()
  })
})
