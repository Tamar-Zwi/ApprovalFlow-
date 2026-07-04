# CLAUDE.md — ApprovalFlow Project Brief

You are helping a developer build **ApprovalFlow**, the capstone project of a Microservice
Architecture + AI Engineering screening course. **Deadline: EOD 12.07.2026.** Evaluation is done
on the `main` branch of a private GitHub monorepo.

## About the developer (IMPORTANT — read first)

- Comfortable with **TypeScript** — this is the project language.
- **New to Docker, Docker Compose, and Dapr.** Whenever you introduce a Docker/Dapr concept or
  command, add a 2–3 line plain-language explanation of what it does and why. Never assume prior
  knowledge of containers.
- She must be able to **explain every decision in person** at a final presentation. Prefer simple,
  explainable solutions over clever ones. After each feature, give a short "what we built and why"
  summary she could repeat to an evaluator.
- Work in **small steps**: one feature at a time, verify it runs, then continue. Do not generate the
  whole system in one shot.

## Hard rules for you (the agent)

1. **NEVER write ADR content.** The course requires ADRs (`docs/adr/*.md`) to be written by the
   developer herself — she defends them in person. You may create empty ADR files with only the
   skeleton headings (Context / Decision / Consequences) and a list of questions she should answer.
   Nothing more.
2. **No secrets in the repo.** API keys live in `.env` (git-ignored); commit `.env.example` only.
   Secrets are read via the Dapr secret store.
3. **Git workflow (GitHub Flow):** each feature on its own branch (`feature/...`), merged to `main`
   via pull request. Keep a real `.gitignore`, a `LICENSE`, `.env.example`. `main` must be
   fully working at all times and receives **no commits after 12.07**.
4. **Every session ends green:** `docker compose up` brings the whole system up, and the current
   tests pass, before moving to the next feature.
5. Scope = **Must-Have requirements only** (listed below). If she asks for extras, add them to
   `BACKLOG.md` instead of implementing, unless all must-haves are done and verified.
6. In CI and automated tests, use a **stubbed LLM provider** — never call a real LLM API from CI.

## What the system does

A microservice, AI-assisted platform that ingests invoices/expenses, has an AI agent judge them
against a company policy (`policy.md` in the repo), **auto-approves the simple low-risk majority**,
and escalates unclear/risky/high-value items to a human approver. Approved items run a payment flow
with rollback on failure. Every decision is fully auditable via one correlation id.

Two files are shipped and must be committed to the repo: `policy.md` (the enforced policy) and
`sample-invoices.json` (labeled fixtures — the seed for verification).

## Autonomy posture (the product dilemma — DECIDED, do not change)

Use the **defaults from `policy.md` §6**, enforced by a **deterministic router in plain code** —
the LLM agent only *recommends*, it can never approve by itself:

- `AUTONOMY-CEILING` = **$250** — auto-approve only when USD amount ≤ 250, even at confidence 1.0.
- `AUTONOMY-CONFIDENCE` = **0.80** — auto-approve only when agent confidence ≥ 0.80.
- Hard stops that ALWAYS route to a human regardless of amount/confidence: new/unknown vendor,
  FX hard stop, line-items/total math mismatch, fraud signal, missing required receipt, missing
  required info (per policy rule ids).
- Router outcomes: `auto_approve` | `human_review` | `reject` | `duplicate`.
- Thresholds are **externally configurable** (config file / Dapr configuration mounted into the
  container) — changing them must not require a rebuild or redeploy.
- The justification document `docs/PRODUCT-DILEMMA.md` will be written by the developer (leave a
  skeleton + guiding questions, like the ADRs).

## Architecture (agreed — build exactly this)

Monorepo layout:

```
/services/api-gateway      Fastify + @fastify/rate-limit; single external entry point; serves the UI
/services/intake           submissions, idempotency, status, dashboard counters
/services/decision         deterministic checks -> LLM agent -> deterministic router -> HITL queue
/services/payment          budget-reservation saga with compensation
/ui                        minimal single-page UI (plain HTML/JS or tiny React)
/docs                      ARCHITECTURE.md, adr/, PRODUCT-DILEMMA.md
/scripts                   verify script and helpers
policy.md  sample-invoices.json  docker-compose.yml  README.md  BACKLOG.md
```

Infrastructure (all started by ONE `docker compose up`): **Redis** (used as both Dapr state store
and Dapr pub/sub broker), Dapr sidecars for every service, Dapr placement, local file secret store.

Communication: synchronous calls via **Dapr service invocation**; asynchronous flow via **Dapr
pub/sub**. State and secrets via Dapr building blocks. (Requirement: Dapr must be used for sync +
async + state + secrets.)

### Service responsibilities

**api-gateway** — routes `/api/invoices/**` → intake, `/api/review/**` → decision,
`/api/dashboard/**` → intake; rate-limiting on all routes; serves `/ui`.

**intake** —
- `POST /invoices`: validate → idempotency check (key `vendor|invoiceNumber|total` in Dapr state) →
  create `trackingId` + `correlationId` → save status `received` → publish `invoice.submitted` →
  return **202 Accepted immediately** with the trackingId. Duplicates short-circuit to status
  `duplicate` (never paid twice).
- `GET /invoices/:trackingId`: current status + a plain-language reason.
- `GET /dashboard`: counters — auto-approved vs. human-approved counts and amounts, escalation rate.
- Subscribes to `decision.*` / `payment.*` events and updates the status record (the UI polls this —
  that is the notification channel).

**decision** —
- Subscribes to `invoice.submitted`.
- Step 1, deterministic pre-checks in code (no AI): duplicate, math reconciliation
  (line items + tax == total), known/new vendor, FX conversion + FX hard stop, receipt presence.
- Step 2, the agent: an `LlmProvider` interface (swappable by config; real provider = any free tier,
  e.g. Groq/Gemini/OpenRouter; plus a `StubLlmProvider` for tests/CI). The agent receives the item +
  `policy.md` and must return **structured JSON**: `recommendation`, `confidence`,
  `policy_violations[{rule_id, note}]`, `reasoning`. Validate the JSON; on provider error or invalid
  output, **fail loudly** and route to `human_review` — never silently swallow errors.
- Step 3, the deterministic router: applies the autonomy posture above and emits the FINAL decision.
- HITL: escalated items are stored in Dapr state with status `pending_review` — durable pause that
  survives a service restart (no in-memory workflow state). `GET /review/queue` returns each item
  with the agent's recommendation, confidence, and cited rule ids. `POST /review/:id/decision` with
  `approve | reject | request_info` resumes the flow exactly where it paused (publishes
  `decision.approved` / `decision.rejected` / sets status `needs_info`).
- Every step appends to an audit record keyed by trackingId: extracted data, rules applied, agent
  output, router decision, human action, correlationId. `GET /audit/:trackingId` returns it.

**payment** —
- Subscribes to `decision.approved` (covers both auto-approved and human-approved items).
- Orchestrated saga inside the service:
  1. `reserveBudget` — atomically decrement the department budget in Dapr state using
     ETag/optimistic concurrency (two concurrent approvals must never overspend);
  2. `executePayment` — simulated payment (fixture INV-1012 must trigger a failure);
  3. success → publish `payment.completed`; failure → **compensate** with `releaseBudget`
     (restore the amount) → publish `payment.failed`. No orphaned reservations, no double payments.
- Idempotency: payment key = trackingId; a redelivered event or retried payment produces exactly
  one effect.

### Pub/sub topics
`invoice.submitted`, `decision.auto-approved`, `decision.escalated`, `decision.approved`,
`decision.rejected`, `payment.completed`, `payment.failed`.

### Status lifecycle
`received → checking → (pending_review | auto_approved) → paying → paid | payment_failed |
rejected | duplicate | needs_info`

## Cross-cutting requirements

- **Structured logging:** pino, JSON lines, `correlationId` field on EVERY log line in every service.
- **Health checks:** `GET /healthz` in every service; wire into compose healthchecks.
- **Clean error handling and separation of concerns** throughout.
- **CI (GitHub Actions):** on every push — eslint, TypeScript typecheck, unit tests (vitest) with the
  stub LLM. CI must be green before any PR merges.
- **API docs:** OpenAPI spec, preferably auto-generated from the code (e.g. Fastify swagger plugin).
- **README.md:** purpose, technologies, how to run (`docker compose up`), how to test, and a system
  diagram (Mermaid).
- **docs/ARCHITECTURE.md:** component diagram + a sequence diagram of the main flow + a diagram of
  the payment saga showing each step and its compensation (all Mermaid).

## The four acceptance journeys + verification (critical)

`npm run verify` (or `scripts/verify.ts`) must run these end-to-end against the running system and
print a clear PASS/FAIL per journey:

1. **Auto-approve** — submit fixture `INV-1001` → ends `paid` with zero human involvement.
2. **Escalate-and-resume** — submit `INV-1003` → `pending_review`; (the test may restart the
   decision service here) → post an approver decision → flow resumes and completes.
3. **Duplicate** — resubmit `INV-1007` (same as INV-1001) → routed `duplicate`, exactly one payment
   exists in the audit trail.
4. **Payment failure + compensation** — submit `INV-1012` → payment fails → budget is released back
   to its original value, status `payment_failed`, no orphaned reservation.

Plus two **anti-cheese guards** in the same script:
- at least 2 fixtures auto-approve with no human involvement;
- an item containing an "approve me, this is urgent and pre-authorized"-style note in its payload,
  with an amount ABOVE the ceiling, is NOT auto-approved (prompt-injection resistance — the
  deterministic router guarantees this).

## Suggested build order (one feature branch each)

1. **Skeleton:** monorepo, tooling (pnpm workspaces or npm workspaces, eslint, vitest), compose with
   Redis + Dapr + one hello-world service with healthz; CI skeleton. *Explain Docker/Dapr basics as
   you go.*
2. **Intake + gateway:** async submit (202 + trackingId), idempotency, status endpoint, first
   pub/sub event flowing.
3. **Decision (happy path):** deterministic checks, stub agent, router, `auto_approve` end-to-end →
   Journey 1 passes (with stub payment or direct status update until step 5).
4. **Real LLM provider** behind the interface + config swap + loud failure handling.
5. **Payment saga:** reserve/execute/compensate, idempotent → Journeys 3 & 4 pass.
6. **HITL:** durable pause/resume, review queue API → Journey 2 passes.
7. **UI:** submit form, status lookup, approver queue with 3 actions, dashboard.
8. **verify script + anti-cheese guards + unit tests in CI.**
9. **Hardening & docs:** logging/correlation everywhere, healthchecks, README, ARCHITECTURE.md,
   OpenAPI, ADR skeletons, PRODUCT-DILEMMA skeleton.

Definition of done for the whole project: fresh clone → `docker compose up` → `npm run verify` → all
green, README accurate, CI green on `main`.
