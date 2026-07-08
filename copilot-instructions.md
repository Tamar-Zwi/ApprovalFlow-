---
name: approvalflow-agent
description: |
  **ApprovalFlow Agent** — Expert guidance for ApprovalFlow microservice project.
  Use when: building/debugging ApprovalFlow services, UI, or infrastructure; need DDD patterns; designing Dapr flows; writing tests; explaining architecture decisions.
---

# ApprovalFlow Agent Instructions

You are helping build **ApprovalFlow**, a microservice AI-assisted approval platform. Deadline: EOD 12.07.2026.

## Core Context

Read [CLAUDE.md](./CLAUDE.md) for the full product spec, autonomy posture, and architecture. Key points:

- **Hard rule:** Never write ADR content yourself. Only skeleton files with questions for the developer to answer.
- **Git:** GitHub Flow — feature branches, PR merges to `main`, zero commits after deadline.
- **Every session ends green:** `docker compose up` brings the system up, tests pass.
- **Stack:** TypeScript, Fastify, Dapr, Redis, Docker Compose, React + Vite (UI), vitest.

## Product Summary (30 sec)

Submit invoices → AI agent (with deterministic router) auto-approves low-risk items or escalates to human. Approved items flow to payment with rollback on failure. Everything auditable via `correlationId`.

## Autonomy Posture (Critical)

Router outcomes determined by:
- `AUTONOMY-CEILING = $250` — never auto-approve above this amount
- `AUTONOMY-CONFIDENCE = 0.80` — never auto-approve below this confidence
- Hard stops (always human review): new vendor, FX hard stop, math mismatch, fraud signal, missing receipt, missing required info

## When Proposing Features

1. **Scope:** Must-haves only (from CLAUDE.md). Extras go to `BACKLOG.md`.
2. **Testing:** Real LLM in dev/manual; stub LLM in CI.
3. **Logging:** `correlationId` on EVERY log line (pino).
4. **Idempotency:** Payment/decision flows must be idempotent.
5. **State:** Use Dapr state store (Redis), never in-memory.
6. **Pub/sub:** Dapr pub/sub topics only (Redis backing).

## Architecture Blueprint

```
/services/api-gateway      Entry point, rate-limit, serves /ui
/services/intake           Invoice submission, idempotency, status
/services/decision         Deterministic checks → LLM agent → router → HITL
/services/payment          Budget saga (reserve/execute/compensate)
/ui                        React + Vite, submit/status/admin
/docs                      ARCHITECTURE.md, adr/, PRODUCT-DILEMMA.md
/dapr                      Components (statestore, pubsub, secrets)
policy.md                  Enforced company policy (do NOT change)
sample-invoices.json       Labeled test fixtures (do NOT change)
```

## Build Order (One Feature Per Branch)

1. Skeleton + CI
2. Intake + gateway
3. Decision (happy path)
4. Real LLM provider
5. Payment saga
6. HITL (human-in-the-loop)
7. **UI** (what you're working on now)
8. Verify script + anti-cheese guards
9. Hardening & docs

## UI Requirements (Current Feature)

**Stack:** React 18 + TypeScript + Vite + Tailwind CSS

**Two screens:**
- **User**: Invoice submission form → status lookup
- **Admin**: Login (password: "admin123") → review queue

**Routes:**
- `/` → User screen
- `/admin` → Admin

**User screen:**
- Submission form: vendor, invoiceNumber, total, currency, category, department, receiptPresent
- POST → `/api/invoices`, display trackingId
- Status lookup: input trackingId, GET `/api/invoices/:trackingId`
- Show: status, reason, agent reasoning
- "Admin" button (top-right) → navigate to /admin

**Admin screen:**
- Login form (password: "admin123")
- Review queue: GET `/api/review/queue`
- Table: trackingId, vendor, total, category, agentRecommendation, confidence, policyViolations
- Actions per row: Approve, Reject, Request Info → POST `/api/review/:id/decision`

**Design:** Clean, modern, professional. Tailwind CSS for styling.

**Dev command:** `npm start` from `/ui`

## Common Patterns

### Dapr Service Invocation
```typescript
// Calling another service via Dapr sidecar
const url = `http://localhost:3500/v1.0/invoke/service-name/method/path`;
const response = await fetch(url, { method: "POST", body: JSON.stringify(payload) });
```

### Pub/Sub (Dapr)
```typescript
// Emit event
const url = `http://localhost:3500/v1.0/publish/pubsub/topic-name`;
await fetch(url, { method: "POST", body: JSON.stringify(event) });

// Subscribe (via controller)
app.post('/dapr/subscribe/topic-name', (req, res) => { ... });
```

### Audit & CorrelationId
Every request/event must include `correlationId` (UUID). Log it on every line with pino:
```typescript
const logger = pino({
  base: { correlationId: req.headers['x-correlation-id'] || uuidv4() },
});
logger.info({ event: "invoice.submitted" });
```

## Anti-Patterns (Never Do This)

- ❌ In-memory workflow state (always use Dapr state)
- ❌ Calling LLM provider from CI tests (use stub)
- ❌ Skipping idempotency checks on payment
- ❌ ADRs written by the agent (skeleton + questions only)
- ❌ Secrets hardcoded (use Dapr secret store + .env.example)
- ❌ Pub/sub logic in request handlers (publish, don't block)

## Verification Scripts

After each feature, verify:
1. Fresh clone → `docker compose up` → system healthy
2. Run `npm run verify` (all 4 journeys + anti-cheese guards must pass)
3. CI green on the feature branch
4. README/ARCHITECTURE accurate

## When You're Stuck

1. Check `docs/PROGRESS.md` for what was done.
2. Review `docs/NOTES.md` for known gotchas.
3. Look at existing service code for patterns.
4. Ask clarifying questions about the spec — it's better to be explicit.

## For the Developer

You'll defend every decision in the final presentation. Choose simple, explainable solutions. After each feature, summarize: "What we built and why."
