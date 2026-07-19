
# ApprovalFlow

ApprovalFlow is an AI-assisted invoice and expense approval platform built as a TypeScript microservice monorepo. It accepts invoices, evaluates them against policy, routes low-risk cases for automatic approval, escalates risky or unclear cases to a human reviewer, and records every decision with a correlation id for auditability.

## What is in the repo

- `services/api-gateway` - external entry point that proxies API and UI traffic.
- `services/intake` - invoice submission, idempotency, status tracking, and dashboard counters.
- `services/decision` - deterministic checks, LLM recommendation, routing, and review queue handling.
- `services/payment` - payment saga with budget reservation, execution, and compensation.
- `ui` - a minimal browser UI for submit, status lookup, review, and dashboard views.
- `dapr/` - Dapr components for state, pub/sub, and secrets.
- `scripts/verify.ts` - end-to-end verification script for the acceptance journeys.

## Tech Stack

- TypeScript
- Fastify
- Dapr
- Redis
- Docker and Docker Compose
- Vitest
- ESLint

## Getting Started

### Prerequisites

- Node.js 20+
- npm
- Docker Desktop with Docker Compose

### Run the system

Start the full stack with:

```bash
docker compose up --build
```

This starts the services, Redis, and the Dapr sidecars used for service invocation, state, and pub/sub.

### Run checks locally

```bash
npm run lint
npm run typecheck
npm test
npm run verify
```

### Secrets Setup (Local Only)

This repository never commits real secrets.

1. Copy `dapr/components/secrets.example.json` to `dapr/components/secrets.json`.
2. Put your local API key values in `dapr/components/secrets.json`.
3. Keep `dapr/components/secrets.json` untracked (it is already in `.gitignore`).

If a secret was committed by mistake, rotate it immediately and remove the file from Git tracking.

### Run the frontend

You can start the UI in either of these ways:

```bash
cd UI
npm run dev
```

Or from the repository root:

```bash
npm run dev -w ui
```

The Vite dev server usually opens on `http://localhost:5173`.

## Main Flow

```mermaid
flowchart LR
  UI[UI] --> GW[api-gateway]
  GW --> IN[intake]
  IN --> DP[(Dapr pub/sub)]
  DP --> DE[decision]
  DE --> DP
  DP --> PM[payment]
  PM --> DP
  DE -->|auto-approve or human approval| PM
  DE -->|escalate| HUMAN[Human review]
```

## Local Development Credentials

Default admin credentials for the local environment only — **never use these in production**:

| Role  | Username | Password  |
|-------|----------|-----------|
| Admin | admin    | admin123  |

---

## Git Workflow

This project follows **GitHub Flow** — each feature lives on its own branch and is merged to `main` via a pull request. `main` is always in a deployable state.

```mermaid
gitGraph
   commit id: "init: monorepo + tooling"

   branch feature/skeleton
   checkout feature/skeleton
   commit id: "pnpm workspaces, eslint, vitest"
   commit id: "docker-compose + Redis + Dapr"
   commit id: "hello-world service + /healthz"
   commit id: "CI skeleton"
   checkout main
   merge feature/skeleton id: "PR #1: skeleton"

   branch feature/intake-gateway
   checkout feature/intake-gateway
   commit id: "api-gateway: rate-limit + proxy"
   commit id: "intake: POST /invoices (202)"
   commit id: "intake: idempotency check"
   commit id: "intake: GET /invoices/:id"
   commit id: "pub/sub: invoice.submitted"
   checkout main
   merge feature/intake-gateway id: "PR #2: intake + gateway"

   branch feature/decision-happy-path
   checkout feature/decision-happy-path
   commit id: "deterministic pre-checks"
   commit id: "StubLlmProvider + interface"
   commit id: "deterministic router"
   commit id: "auto_approve flow end-to-end"
   checkout main
   merge feature/decision-happy-path id: "PR #3: decision happy path"

   branch feature/llm-provider
   checkout feature/llm-provider
   commit id: "real LLM provider (Groq/Gemini)"
   commit id: "structured JSON validation"
   commit id: "loud failure → human_review"
   checkout main
   merge feature/llm-provider id: "PR #4: real LLM provider"

   branch feature/payment-saga
   checkout feature/payment-saga
   commit id: "reserveBudget (ETag/optimistic)"
   commit id: "executePayment (simulated)"
   commit id: "compensate: releaseBudget"
   commit id: "payment idempotency"
   checkout main
   merge feature/payment-saga id: "PR #5: payment saga"

   branch feature/hitl
   checkout feature/hitl
   commit id: "durable pause in Dapr state"
   commit id: "GET /review/queue"
   commit id: "POST /review/:id/decision"
   commit id: "audit log per trackingId"
   checkout main
   merge feature/hitl id: "PR #6: HITL"

   branch feature/ui
   checkout feature/ui
   commit id: "submit form"
   commit id: "status lookup (polling)"
   commit id: "approver queue + 3 actions"
   commit id: "dashboard counters"
   checkout main
   merge feature/ui id: "PR #7: UI"

   branch feature/verify-script
   checkout feature/verify-script
   commit id: "verify.ts: 4 acceptance journeys"
   commit id: "anti-cheese guards"
   commit id: "CI: vitest with stub LLM"
   checkout main
   merge feature/verify-script id: "PR #8: verify + tests"

   branch feature/hardening
   checkout feature/hardening
   commit id: "pino logging + correlationId"
   commit id: "healthchecks in compose"
   commit id: "OpenAPI / swagger"
   commit id: "README + ARCHITECTURE.md"
   commit id: "ADR skeletons"
   checkout main
   merge feature/hardening id: "PR #9: hardening + docs"
```

---

## Notes

- `policy.md` contains the enforced approval policy.
- `sample-invoices.json` contains labeled fixtures for verification.
- The repository is still evolving, so some docs and journeys may be incomplete while the build-out continues.
