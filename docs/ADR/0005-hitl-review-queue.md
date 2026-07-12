# ADR-0005: Human-in-the-loop review queue and durable pause/resume

## Context

- Why is a durable pause needed for escalated invoices instead of keeping the state in memory?
- What information must be preserved when an invoice is paused for human review?
- How should the queue API let an approver resume the flow safely and explicitly?

## Decision

- [ ] Record how paused invoices are persisted and later resumed.
- [ ] Record which reviewer actions are allowed: approve, reject, or request information.
- [ ] Record how the resumed flow publishes the correct outcome event and updates the audit trail.

## Consequences

- [ ] What are the benefits of making the pause durable across service restarts?
- [ ] What new operational risks appear for review queue management and replayed events?
- [ ] How does the queue design affect the user experience and auditability?