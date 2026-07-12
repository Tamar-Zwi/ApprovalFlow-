# ADR-0004: Payment saga, compensation, and idempotency

## Context

- Why must payment handling be modeled as a saga rather than as a single atomic transaction?
- What business invariants must hold when a reservation, payment execution, or compensation step fails?
- How should duplicate or retried events avoid double payment or orphaned reservations?

## Decision

- [ ] Record the order of reserve → execute → compensate steps inside the payment service.
- [ ] Record the idempotency key strategy and how duplicate events are recognized.
- [ ] Record what should happen on payment failure and how the budget is restored.

## Consequences

- [ ] What are the benefits of using optimistic concurrency and ETags for budget state?
- [ ] Which failure modes remain difficult to recover from without stronger infrastructure?
- [ ] What audit and operational expectations follow from the compensation path?