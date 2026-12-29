# dms-frontend

A Next.js frontend app for distributor management system

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org) 5
- [Tailwind CSS](https://tailwindcss.com) 4
- [shadcn/ui](https://ui.shadcn.com) + [Base UI](https://base-ui.com)
- [lucide-react](https://lucide.dev) icons

## Prerequisites

- Node.js **22 LTS** (see `.nvmrc` / `engines` in `package.json`)
- npm **10+**

## Setup

```bash
# Install dependencies
npm install

# (Recommended) copy environment variables if provided:
# cp .env.example .env.local
```

See [Environment variables](#environment-variables) below for the expected keys.

## Environment variables

The template is in `.env.example`. Copy it to `.env.local` and fill in real values:

```bash
cp .env.example .env.local
```

| Variable              | Required             | Description                                                                                                                                             |
| --------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Local development only | Optional absolute backend URL override used only when `NODE_ENV=development` (for example `http://localhost:8000`). Ignored in UAT and production builds. |

> Env vars are only read once backend/auth is wired up — the app builds and runs today without any of them.

## Dynamic API routing

All browser API requests resolve their backend origin from the current frontend hostname:

| Env  | Frontend hostname          | Backend API URL                      |
| ---- | -------------------------- | ------------------------------------ |
| Dev  | `luman-dev.microlence.com` | `https://api-luman-dev.microlence.com` |
| UAT  | `luman-uat.microlence.com` | `https://api-luman-uat.microlence.com` |
| PROD | `luman.microlence.com`     | `https://api-luman.microlence.com`   |
| Dev  | `app-dev.microlence.com`   | `https://api-app-dev.microlence.com` |
| UAT  | `app-uat.microlence.com`   | `https://api-app-uat.microlence.com` |
| PROD | `app.microlence.com`       | `https://api-app.microlence.com`     |

Every `*.microlence.com` hostname resolves to the backend by simply prefixing `api-` to the frontend hostname. Unsupported hostnames fail safely instead of falling back to a same-origin `/api` path or an arbitrary API host. Because API routing is runtime hostname-based, adding a new company that follows this convention requires no frontend code change, rebuild, or redeployment.

Infrastructure still required when onboarding a company or environment:

1. Add the frontend custom domain to Vercel.
2. Create the matching Cloudflare DNS record with proxy disabled (DNS Only / grey cloud).
3. Ensure the matching `https://api-{frontend-hostname}` hostname resolves to the backend.
4. Configure the tenant in the backend.

## Running the app

```bash
# Start the development server
npm run dev
# Open http://localhost:3000

# Production build
npm run build

# Start the production server (after build)
npm start
```

## Other scripts

| Command             | Description                  |
| ------------------- | ---------------------------- |
| `npm run lint`      | Run ESLint                   |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run format`    | Format code with Prettier    |

## Project structure

```
app/                # Next.js App Router routes (/, /dashboard, ...)
components/         # React components
configs/            # App configuration
hooks/              # Shared hooks
lib/                # Utilities
types/              # Shared TypeScript types
```

## Running with Docker

Prerequisites: [Docker](https://docs.docker.com/get-docker/) 24+ (includes `docker compose`).

The image is a multi-stage build (see `Dockerfile`): dependencies → `next build` → minimal `node:22-alpine` runner using Next.js [`standalone`](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) output. It serves on port `3000` as non-root user `nextjs`.

> `NEXT_PUBLIC_*` vars are baked into the client bundle at **build time**, not runtime. `NEXT_PUBLIC_API_URL` is a local-development override only; the production image resolves API hosts dynamically from the browser hostname (`*.microlence.com`), so opening it at `http://localhost:3000` will fail with `Unsupported application hostname: localhost`. To test locally, either run `npm run dev` with `NEXT_PUBLIC_API_URL` set, or map a `*.microlence.com` hostname to `127.0.0.1` and point its `api-` counterpart to your backend.

```bash
# 1. Build the image
docker build -t dms-frontend .

# 2. Run it
docker run --rm -p 3000:3000 dms-frontend
# Open via a configured *.microlence.com domain (see Dynamic API routing)
```

Custom port:

```bash
docker run --rm -p 8080:3000 dms-frontend
```

### Docker Compose

`compose.yaml` wires up the port from your environment:

```bash
# Default: PORT=3000
docker compose up --build

# With a custom port
PORT=8080 docker compose up --build

# Detached + teardown
docker compose up --build -d
docker compose logs -f web
docker compose down
```

### Notes

- `.env*` files are excluded via `.dockerignore` (only `.env.example` ships), so don't rely on them inside the image. Production API routing comes from the browser hostname, not `NEXT_PUBLIC_API_URL`.
- No volumes are configured; the container is stateless. `restart: unless-stopped` is set in `compose.yaml`.

## Deploying to Vercel

The app is a standard Next.js project, so it can be deployed to [Vercel](https://vercel.com) with zero configuration:

1. Push this repo to GitHub.
2. In Vercel, **Add New → Project** and import the repository.
3. Vercel auto-detects Next.js and defaults to `npm run build` (no build/install overrides needed).
4. Add each frontend custom domain to the Vercel project (one deployment can serve all company and platform domains). Do not set `NEXT_PUBLIC_API_URL` for UAT or production.
5. Deploy. Production builds run with Node 22 LTS (see `.nvmrc` / `engines` in `package.json`); local development should use Node 22 too.
6. For each domain, create a Cloudflare DNS record with proxy disabled (DNS Only / grey cloud) and ensure the corresponding API hostname resolves. See [Dynamic API routing](#dynamic-api-routing).

Local CLI alternative:

```bash
npm i -g vercel
vercel
vercel --prod
```

## CI/CD

GitHub Actions runs lint, typecheck, and build on every push/PR to `main`.
See `.github/workflows/ci.yml`.
