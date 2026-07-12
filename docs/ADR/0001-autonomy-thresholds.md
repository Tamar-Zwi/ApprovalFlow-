# ADR-0001: Autonomy thresholds (the product dilemma)

## Context

- What business rule must the router enforce for low-risk, medium-risk, and high-risk invoices?
- Which thresholds must remain externally configurable without rebuild or redeploy?
- What should happen when the LLM output is invalid, missing, or unavailable?

## Decision

- [ ] Record the chosen default values for AUTONOMY-CEILING and AUTONOMY-CONFIDENCE.
- [ ] Record whether the deterministic router or the LLM is the source of truth for the final approval decision.
- [ ] Record the exact hard-stop conditions that always send an invoice to human review.

## Consequences

- [ ] What trade-offs come from enforcing a deterministic ceiling and confidence threshold?
- [ ] Which verification journeys must prove that the policy is enforced correctly?
- [ ] What operational or compliance risks remain if thresholds change or the provider behaves unexpectedly?