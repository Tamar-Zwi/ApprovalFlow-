# ADR-0003: Service boundaries and communication patterns

## Context

- Which responsibilities belong to the API gateway, intake, decision, and payment services?
- Why should synchronous calls use Dapr service invocation while asynchronous steps use Dapr pub/sub?
- How should the services preserve separation of concerns and avoid hidden coupling?

## Decision

- [ ] Record the API routes and responsibilities assigned to each service.
- [ ] Record the event topics and the service that publishes or subscribes to each topic.
- [ ] Record how the gateway should proxy requests without becoming a business-logic bottleneck.

## Consequences

- [ ] What are the benefits of keeping each service small and purpose-focused?
- [ ] Which integration points are most likely to become brittle as the system grows?
- [ ] What trade-offs appear in terms of latency, complexity, and testability?