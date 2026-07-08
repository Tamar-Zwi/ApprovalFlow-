export const DECISION_APPROVED_TOPIC = "decision.approved";
export const DECISION_ESCALATED_TOPIC = "decision.escalated";
export const DECISION_REJECTED_TOPIC = "decision.rejected";

export interface DecisionEventPayload {
  trackingId: string;
  correlationId: string;
}
