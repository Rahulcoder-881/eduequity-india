# EduEquity India

### Every child's right to learn is India's path to progress.

An interactive, full-stack education-equity platform that brings India's education indicators, demographic barriers, state-level disparities, open-access research, post-independence case studies, and higher-education directories together in one accessible web application.

## Dashboard Preview

![EduEquity India dashboard showing education demographics and dropout-rate comparisons](screenshots/education-dashboard-overview.jpg)

## What You Can Explore

- **Overview & Education Indicators (`/overview`):** Enrollment trends, dropout rates by demographic group, and source references displayed alongside each visualization (UDISE+ 2024–25, NFHS-5, ASER 2024, NEP 2020).
- **Open-Access Research Library (`/research`):** 18 peer-reviewed, open-access studies indexed via [OpenAlex](https://openalex.org/) across 6 themes — foundational learning & TaRL, caste & social equity, gender parity & retention, RTE Act & quotas, nutrition & midday meals, and the digital divide — with search, category filters, citation sorting, and one-click APA citation copy.
- **25 Post-Independence Case Studies (`/case-studies`):** Landmark initiatives spanning 1947–2026 across 5 historical eras, each paired with verified official or archival links (UNESCO, World Bank, ISRO, Government of India) and an interactive **In-Depth Case Brief** modal covering historical context, delivery model, challenges overcome, and systemic legacy.
- **Interactive State Map (`/state-map`, `/india-map`):** Compare dropout rates, literacy, primary/secondary GER, and out-of-school children across Indian states and UTs.
- **Barriers, Interventions, Funding & Policy (`/barriers`, `/interventions`, `/funding`, `/policy`):** Browse 14 structural barriers, 10 evidence-backed interventions, 6 funding mechanisms, and policy recommendations.
- **Government Colleges & Universities (`/colleges`, `/institutions`, `/colleges/:id`):** Search 406 verified institutions with multi-token search, NAAC/NIRF/state/type filters, saved shortlist, and dedicated profile pages with matched entrance exams — also accessible from any page via **`⌘K` / `Ctrl+K`**.
- **Entrance Examinations (`/exams`):** Browse 24 major national exams with schedules, eligibility, seat counts, modes, and accepted institutions.
- **Take Action (`/get-involved`):** Direct donation links to verified NGOs plus donation-pledge and contact/volunteer inquiry forms.
- **Account Portal:** Sign in, register, or explore with instant demo profiles (`researcher`, `educator`, `student`) in development mode, backed by secure `HttpOnly` cookie sessions.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Radix UI, Framer Motion, Recharts, `react-simple-maps`, TanStack Query, Wouter, React Hook Form + Zod 4
- **Backend:** Express 5, TypeScript, `esbuild`, Helmet, CORS, `express-rate-limit`, `cookie-parser`, `compression`, Pino logger, Zod 4
- **Workspace:** PNPM monorepo (`artifacts/*`, `lib/*`, `scripts`)

## Repository Structure

```text
eduequity-india/
├── artifacts/
│   ├── api-server/          # Express 5 REST API (auth, stats, research, case studies, colleges, exams)
│   ├── edu-india/           # React + Vite web frontend
│   ├── mockup-sandbox/      # UI preview sandbox
│   └── stitch/              # Google Stitch dashboard design assets
├── lib/
│   ├── api-client-react/    # Generated React Query hooks & typed fetch client
│   ├── api-spec/            # OpenAPI / Orval codegen config
│   ├── api-zod/             # Shared Zod schemas & TypeScript types
│   └── db/                  # Drizzle ORM database package
├── scripts/                 # Workspace utility scripts
├── screenshots/             # Preview images
├── .licenses/               # OpenAlex CC0 metadata attribution notice
├── DESIGN.md                # Design system documentation
└── pnpm-workspace.yaml      # Catalog & security dependency overrides
```

## API Endpoints

All endpoints are mounted under `/api`:

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/healthz` | Service health check |
| `GET` | `/api/stats/summary` | National education summary statistics |
| `GET` | `/api/stats/dropout-rates` | Dropout rates by demographic group |
| `GET` | `/api/stats/enrollment-trends` | Multi-year enrollment trends |
| `GET` | `/api/stats/states` | State- and UT-level education indicators |
| `GET` | `/api/barriers` | Structural barriers to education (14) |
| `GET` | `/api/interventions` | Evidence-based interventions (10) |
| `GET` | `/api/case-studies` | Historical case studies with verified links & briefs (25) |
| `GET` | `/api/funding/mechanisms` | Funding mechanisms (6) |
| `GET` | `/api/research/papers` | Open-access papers with `category` & `search` filters (18) |
| `GET` | `/api/institutions` | Government colleges & universities directory (407) |
| `GET` | `/api/exams` | Major entrance examinations directory (24) |
| `POST` | `/api/donate` | Record a donation pledge (rate-limited, validated) |
| `POST` | `/api/contact` | Submit a contact / volunteer inquiry (rate-limited, validated) |
| `POST` | `/api/auth/register` | Register a new account (sets `HttpOnly` session cookie) |
| `POST` | `/api/auth/login` | Sign in with email & password |
| `POST` | `/api/auth/demo` | Demo sign-in (enabled in dev or when `ENABLE_DEMO_ACCOUNTS=true`) |
| `GET` | `/api/auth/me` | Fetch the currently authenticated user |
| `POST` | `/api/auth/logout` | Revoke session and clear session cookie |

## Security

- **Dependency Hygiene:** Patched via PNPM overrides in [`pnpm-workspace.yaml`](pnpm-workspace.yaml) (`zod`, `cross-spawn`, `semver`, `minimatch`, `postcss`, `vite`, `proxy-addr`, `compression`, `body-parser`, etc.) — `pnpm audit` reports **0 known vulnerabilities**.
- **HTTP & Network Hardening:** Helmet with strict CSP, production HSTS, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`, disabled `X-Powered-By`, explicit `CORS_ORIGIN` allowlisting, `TRUST_PROXY` opt-in, and explicit Vite `allowedHosts`.
- **Authentication:** `HttpOnly; SameSite=Lax` cookies (`Secure` in production), async `crypto.scrypt` password hashing, `crypto.timingSafeEqual` verification, dummy-hash timing protection, SHA-256 hashed session keys with automatic expiry cleanup, capacity caps, and `Cache-Control: no-store` on auth routes.
- **Input & Email Protection:** Request size limits (`100kb`), global / auth / submission rate limiting, Zod validation, currency & category allowlists, HTML/CRLF header-injection sanitization, `AbortSignal.timeout(10000)` on outbound email requests, and sensitive-field redaction in Pino logs.
- **Production Note:** User and session stores currently run in memory. For multi-instance or persistent deployments, back authentication with PostgreSQL via `@workspace/db`.

## Run & Build

Requires **Node.js** and **PNPM** (the workspace `preinstall` check works cross-platform on Windows, macOS, and Linux).

### 1. Install dependencies

```bash
pnpm install
```

### 2. Typecheck & build

```bash
pnpm run typecheck
pnpm run build
```

### 3. Run in development

Start both the API server (`:8080`) and frontend (`:3000`). Vite proxies `/api` requests to `http://127.0.0.1:8080`.

**macOS / Linux (Bash):**

```bash
# Terminal 1 — API Server
PORT=8080 pnpm --filter @workspace/api-server run dev

# Terminal 2 — Web Frontend
PORT=3000 pnpm --filter @workspace/edu-india run dev
```

**Windows (PowerShell):**

```powershell
# Terminal 1 — API Server
$env:PORT=8080; pnpm --filter @workspace/api-server run dev

# Terminal 2 — Web Frontend
$env:PORT=3000; pnpm --filter @workspace/edu-india run dev
```

### 4. Security audit

```bash
pnpm audit
```

## Environment Variables

All environment variables are optional in local development except `PORT` for the API server.

| Variable | Service | Default | Description |
| --- | --- | --- | --- |
| `PORT` | API / Web | required (API), `3000` (Web) | Server port |
| `NODE_ENV` | API | `development` | Enables HSTS, `Secure` cookies, and strict CORS in `production` |
| `CORS_ORIGIN` | API | localhost dev origins | Comma-separated allowed origins for cross-origin requests |
| `TRUST_PROXY` | API | unset | Set to hop count (e.g. `1`) or `true` when behind a reverse proxy |
| `ENABLE_DEMO_ACCOUNTS` | API | `true` in dev, `false` in prod | Set to `true` to enable `/api/auth/demo` in production |
| `LOG_LEVEL` | API | `info` | Pino log level |
| `RESEND_API_KEY` | API | unset | Optional Resend API key for donation/contact email notifications |
| `NOTIFICATION_EMAIL` | API | unset | Recipient email for form notifications |
| `EMAIL_FROM` | API | `EduEquity India <onboarding@resend.dev>` | Sender address for notifications |
| `VITE_ALLOWED_HOSTS` | Web | `localhost,127.0.0.1` | Comma-separated allowed hosts for Vite dev/preview servers |
| `APP_URL` / `SITE_URL` | Web | `http://localhost:3000` | Base URL used when generating `robots.txt` and `sitemap.xml` |
| `BASE_PATH` | Web | `/` | Public base path for the Vite build |

## Data Sources & Attribution

- Education statistics and program records reference **UDISE+**, **NFHS-5**, **ASER**, **AISHE**, **Ministry of Education**, **World Bank**, **UNESCO**, and **ISRO** public documentation.
- Scholarly paper metadata in the Research library is sourced from [OpenAlex](https://openalex.org/) under CC0 metadata terms — see [`.licenses/literature_search_openalex_LICENSE.txt`](.licenses/literature_search_openalex_LICENSE.txt).

## License

Licensed under the **MIT License**.
