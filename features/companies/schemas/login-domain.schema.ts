import { z } from "zod"

/**
 * Mirrors the backend hostname rule (TenantDomainManagementService.hostname):
 * trimmed, lowercased, DNS-safe, max 253 chars.
 */
export const loginDomainHostnameSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Hostname is required")
      .max(253, "Hostname must not exceed 253 characters")
      .regex(
        /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/,
        "Enter a valid hostname (e.g. luman-dev.microlence.com)"
      )
  )

export const loginDomainSchema = z.object({
  hostname: loginDomainHostnameSchema,
  primary: z.boolean(),
})

export type LoginDomainFormValues = z.infer<typeof loginDomainSchema>
