const BASE_DOMAIN = "microlence.com"

type ApiUrlOptions = {
  nodeEnv?: string
  localApiUrl?: string
}

function validateApiOverride(apiUrl: string): string {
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

// Every supported frontend host maps to the backend by prefixing "api-":
// Env  - FE Domain                - BE Domain
// Dev  - luman-dev.microlence.com - api-luman-dev.microlence.com
// UAT  - luman-uat.microlence.com - api-luman-uat.microlence.com
// PROD - luman.microlence.com     - api-luman.microlence.com
// Dev  - app-dev.microlence.com   - api-app-dev.microlence.com
// UAT  - app-uat.microlence.com   - api-app-uat.microlence.com
// PROD - app.microlence.com       - api-app.microlence.com
const HOST_PATTERN = new RegExp(
  `^[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)*\\.${BASE_DOMAIN}$`
)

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
    return validateApiOverride(localApiUrl)
  }

  const normalizedHostname = hostname.toLowerCase().replace(/\.$/, "")

  if (HOST_PATTERN.test(normalizedHostname)) {
    return `https://api-${normalizedHostname}`
  }

  throw new Error(`Unsupported application hostname: ${hostname}`)
}

/** Resolve the browser hostname, or NEXT_PUBLIC_API_URL when running on the server. */
export function getBrowserApiBaseUrl(): string {
  if (typeof window === "undefined") {
    const serverApiUrl = process.env.NEXT_PUBLIC_API_URL

    if (serverApiUrl) {
      return validateApiOverride(serverApiUrl)
    }

    throw new Error(
      "NEXT_PUBLIC_API_URL is required when the browser hostname is unavailable"
    )
  }

  return resolveApiBaseUrl(window.location.hostname)
}
