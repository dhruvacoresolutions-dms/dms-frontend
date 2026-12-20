const BASE_DOMAIN = "microlence.com"
const SUPPORTED_ENVIRONMENTS = ["dev", "staging", "prod"] as const

export type ApiEnvironment = (typeof SUPPORTED_ENVIRONMENTS)[number]

type ApiUrlOptions = {
  nodeEnv?: string
  localApiUrl?: string
}

function isApiEnvironment(value: string): value is ApiEnvironment {
  return SUPPORTED_ENVIRONMENTS.some((environment) => environment === value)
}

function validateLocalOverride(apiUrl: string): string {
  let parsed: URL

  try {
    parsed = new URL(apiUrl)
  } catch {
    throw new Error("NEXT_PUBLIC_API_URL must be a valid absolute URL")
  }

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error("NEXT_PUBLIC_API_URL must be an HTTP(S) base URL")
  }

  return parsed.toString().replace(/\/$/, "")
}

/**
 * Resolve an API origin only for the explicitly supported Microlence hosts.
 * The public env override is intentionally honored only in local development.
 */
export function resolveApiBaseUrl(
  hostname: string,
  options: ApiUrlOptions = {}
): string {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV
  const localApiUrl = options.localApiUrl ?? process.env.NEXT_PUBLIC_API_URL

  if (nodeEnv === "development" && localApiUrl) {
    return validateLocalOverride(localApiUrl)
  }

  const normalizedHostname = hostname.toLowerCase().replace(/\.$/, "")
  const platformMatch = normalizedHostname.match(
    new RegExp(`^app\\.(${SUPPORTED_ENVIRONMENTS.join("|")})\\.${BASE_DOMAIN}$`)
  )

  if (platformMatch && isApiEnvironment(platformMatch[1])) {
    return `https://api-${platformMatch[1]}.${BASE_DOMAIN}`
  }

  const companyMatch = normalizedHostname.match(
    new RegExp(
      `^([a-z0-9]+(?:-[a-z0-9]+)*)-(${SUPPORTED_ENVIRONMENTS.join("|")})\\.${BASE_DOMAIN}$`
    )
  )

  if (
    companyMatch &&
    companyMatch[1] !== "app" &&
    isApiEnvironment(companyMatch[2])
  ) {
    return `https://${companyMatch[1]}-api-${companyMatch[2]}.${BASE_DOMAIN}`
  }

  throw new Error(`Unsupported application hostname: ${hostname}`)
}

/** Resolve the current browser's host without touching browser globals on the server. */
export function getBrowserApiBaseUrl(): string {
  if (typeof window === "undefined") {
    throw new Error("Browser hostname is unavailable for API URL resolution")
  }

  return resolveApiBaseUrl(window.location.hostname)
}
