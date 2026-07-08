# ApprovalFlow — Progress Log

A running technical summary of what has been built so far, step by step. This is a factual log
(not an ADR / not the product-dilemma doc) — safe to read back if a chat session is lost.ג

## Where things stand (git)

- `main` has two merged PRs: #1 (tooling) and #2 (intake service skeleton + Docker + Dapr).
- A third PR (this CI pipeline, branch `feature/ci-pipeline`) is in progress / awaiting merge.
- Repo: `https://github.com/Tamar-Zwi/ApprovalFlow-`

## Step 1 — Monorepo skeleton

- Root `package.json`: npm workspaces (`services/*`, `ui`), single shared `typescript` devDependency.
- Root `tsconfig.json`: shared strict TS config (ES2022, NodeNext modules), inherited by every service.
- `.gitignore`: excludes `node_modules`, `dist`, `.env`, logs.
- Verified: `npm install` + `npx tsc --version` work.

## Step 2 — Lint, test, env tooling

- `eslint.config.mjs`: flat config, ESLint recommended + `typescript-eslint` recommended rules.
- `vitest.config.ts`: node test environment, `passWithNoTests: true` (so CI doesn't fail with zero
  tests until real tests exist).
- `.env.example`: documents every env var the system will need (ports per service, Dapr HTTP ports,
  Redis host/port, LLM provider/key/model, autonomy thresholds) — all values empty, no secrets.
- Root scripts added: `npm run lint`, `npm test`, `npm run typecheck`.

## Step 3 — `services/intake` skeleton

- Layered structure: `controllers/` (HTTP in/out) → `usecases/` (business logic) → `repositories/`
  (storage access, currently empty — will hold Dapr state-store access once `POST /invoices` exists).
- `GET /healthz` → `{"status":"ok"}`, Fastify server, port `3001` (via `INTAKE_PORT` env var).
- Runs with `tsx` (runs TypeScript directly, no separate build step in dev) — `npm run dev` (root
  shortcut) or `npm run dev -w intake`.
- Clear startup banner added: `>>> SERVER IS RUNNING ON PORT 3001 - http://localhost:3001/healthz`.

## Step 4 — Containerize with Docker

- `services/intake/Dockerfile`: `node:22-alpine` base, copies config first (cache-friendly), then
  `npm install`, then copies `src/`, `EXPOSE 3001`, runs `npm run start -w intake`.
- `.dockerignore`: keeps `node_modules`, `.git`, `.env` out of the build context.
- `docker-compose.yml` (root): `intake` service (built from the Dockerfile, port 3001 published) +
  `redis` service (`redis:alpine`). Redis has **no** ports published to the host — reachable only on
  the internal compose network, by service name (`redis:6379`).
- Verified: `docker compose up --build` → `/healthz` responds `200 OK` from inside a container.

## Step 5 — Dapr infrastructure (no business logic yet)

- `dapr/components/statestore.yaml`: Dapr state-store component (`state.redis`), backed by the
  `redis` service.
- `dapr/components/pubsub.yaml`: Dapr pub/sub component (`pubsub.redis`), same Redis.
- `docker-compose.yml` extended:
  - `intake-dapr`: the Dapr sidecar (`daprio/daprd`) for `intake`. Uses
    `network_mode: "service:intake"` so the sidecar shares `intake`'s network namespace (the
    standard Dapr-on-Compose pattern) — reachable at `http://localhost:3500`.
  - `placement`: Dapr's placement service (required infrastructure, not very active with one service).
- Verified end-to-end: saved a value to the state store through the sidecar's HTTP API
  (`POST /v1.0/state/statestore`) and read it back (`GET /v1.0/state/statestore/hello` → `"world"`).
- Redis still not exposed to the host.

## Step 6 — CI skeleton

- `.github/workflows/ci.yml`: on every `push` and `pull_request`, runs on `ubuntu-latest` with
  Node 20 — `npm install` → `npm run lint` → `npm run typecheck` → `npm test`.
- No Docker in CI yet (deliberately deferred).
- Verified all three scripts pass locally before wiring them into CI.

## Not built yet (per CLAUDE.md build order)

- Real `POST /invoices` logic in `intake`: validation, idempotency check, `trackingId`/`correlationId`,
  publish `invoice.submitted`, `GET /invoices/:trackingId`, `GET /dashboard`.
- `decision` service: deterministic pre-checks, `LlmProvider` interface + stub, deterministic router,
  HITL queue.
- `payment` service: budget-reservation saga (reserve/execute/compensate).
- `api-gateway` service and the `ui`.
- `scripts/verify.ts` + the 4 acceptance journeys + anti-cheese guards.
- Structured logging with `correlationId` on every line, OpenAPI docs, README, `docs/ARCHITECTURE.md`,
  ADR skeletons, `docs/PRODUCT-DILEMMA.md` skeleton, `LICENSE`, `BACKLOG.md`.
