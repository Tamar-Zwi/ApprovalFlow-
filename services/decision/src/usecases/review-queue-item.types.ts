export interface ReviewQueuePolicyViolation {
  rule_id: string;
  note: string;
}

export interface ReviewQueueItem {
  id: string;
  trackingId: string;
  vendor: string;
  total: number;
  category: string;
  agentRecommendation?: string;
  confidence?: number;
  policyViolations?: ReviewQueuePolicyViolation[];
}
