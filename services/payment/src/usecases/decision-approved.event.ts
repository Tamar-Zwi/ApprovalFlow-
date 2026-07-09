export const DECISION_APPROVED_TOPIC = "decision.approved";

export interface DecisionApprovedEventData {
  trackingId: string;
  correlationId: string;
}
