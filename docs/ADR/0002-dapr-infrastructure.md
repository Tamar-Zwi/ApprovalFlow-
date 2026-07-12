# ADR-0002: Dapr-based infrastructure and messaging

## Context

- Why is Dapr the right choice for service invocation, pub/sub, state management, and secrets in this project?
- Which services must share Redis, Dapr sidecars, placement, and local secret storage?
- What operational constraints matter for local development and the final Docker Compose setup?

## Decision

- [ ] Record which Dapr building blocks are used for sync calls, async events, state, and secrets.
- [ ] Record the chosen Redis and Dapr component names for the local environment.
- [ ] Record how configuration changes should be made without rebuilding the containers.

## Consequences

- [ ] What developer learning overhead comes from introducing Dapr to this stack?
- [ ] What debugging or observability challenges appear when the flow crosses services?
- [ ] Which failures become easier to reason about because of Dapr, and which become harder?