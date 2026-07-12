import { checkInvoice } from "./check-invoice.usecase.js";
import { routeInvoice } from "./route-invoice.usecase.js";
import { convertToUsd } from "./currency.js";
import { getAutonomyConfig } from "./autonomy-config.js";
import { getFxRates } from "../repositories/sample-fixtures.repository.js";
import { getLlmProvider } from "../repositories/llm/llm-provider.factory.js";
import { saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import { publishEvent } from "../repositories/pubsub.repository.js";
import { addToQueue } from "./review-queue.usecase.js";
import {
  DECISION_APPROVED_TOPIC,
  DECISION_ESCALATED_TOPIC,
  DECISION_REJECTED_TOPIC,
  type DecisionEventPayload,
} from "./decision-events.js";
import type { InvoiceSubmittedEventData } from "./invoice-submitted.event.js";
import type { InvoiceStatusRecord, InvoiceStatus } from "./invoice-status.types.js";
import type { PolicyViolation } from "./check-invoice.types.js";
import type { RouteInvoiceResult, RouteOutcome } from "./route-invoice.types.js";
import type { AgentRecommendation, LlmProvider, AgentInvoiceInput } from "../repositories/llm/llm-provider.js";

const OUTCOME_TO_STATUS: Record<RouteOutcome, InvoiceStatus> = {
  auto_approved: "auto_approved",
  pending_review: "pending_review",
  rejected: "rejected",
};

const OUTCOME_TO_TOPIC: Record<RouteOutcome, string> = {
  auto_approved: DECISION_APPROVED_TOPIC,
  pending_review: DECISION_ESCALATED_TOPIC,
  rejected: DECISION_REJECTED_TOPIC,
};

function buildReason(routeResult: RouteInvoiceResult, violations: PolicyViolation[], agentFailed: boolean): string {
  const base =
    violations.length === 0
      ? routeResult.reason
      : `${routeResult.reason} Cited rule(s): ${violations.map((violation) => violation.ruleId).join(", ")}.`;

  return agentFailed ? `Agent unavailable - escalated to human review as a precaution. ${base}` : base;
}

async function getAgentRecommendationSafely(
  llmProvider: LlmProvider,
  input: AgentInvoiceInput,
  trackingId: string,
  correlationId: string,
): Promise<{ recommendation: AgentRecommendation; agentFailed: boolean }> {
  try {
    const recommendation = await llmProvider.getRecommendation(input);
    return { recommendation, agentFailed: false };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      JSON.stringify({
        level: "error",
        msg: "AGENT CALL FAILED - escalating to human review as a precaution, never approving blindly",
        trackingId,
        correlationId,
        error: message,
      }),
    );
    return {
      recommendation: {
        recommendation: "approve",
        confidence: 0,
        policy_violations: [],
        reasoning: `Agent unavailable: ${message}`,
      },
      agentFailed: true,
    };
  }
}

export interface HandleInvoiceSubmittedResult {
  violations: PolicyViolation[];
  hardStop: boolean;
  outcome: RouteOutcome;
}

export async function handleInvoiceSubmitted(
  event: InvoiceSubmittedEventData,
): Promise<HandleInvoiceSubmittedResult> {
  const checkResult = checkInvoice(event);
 
  await saveInvoiceStatus(event.trackingId, {
    trackingId: event.trackingId,
    correlationId: event.correlationId,
    status: "checking",
    vendor: event.vendor,
    invoiceNumber: event.invoiceNumber,
    total: event.total,
    currency: event.currency,
    category: event.category,
    department: event.department,
    receivedAt: event.receivedAt,
    reason: "Invoice is being evaluated against approval policy.",
  });
 
  const llmProvider = getLlmProvider();
  const { recommendation: agentRecommendation, agentFailed } = await getAgentRecommendationSafely(
    llmProvider,
    event,
    event.trackingId,
    event.correlationId,
  );

  const fxRates = getFxRates();
  const totalUsd = convertToUsd(event.total, event.currency, fxRates);
  const { autonomyCeiling, autonomyConfidence } = getAutonomyConfig();

  const routeResult = routeInvoice({
    totalUsd,
    hardStop: checkResult.hardStop,
    agentRecommendation,
    autonomyCeiling,
    autonomyConfidence,
  });

  const record: InvoiceStatusRecord = {
    trackingId: event.trackingId,
    correlationId: event.correlationId,
    status: OUTCOME_TO_STATUS[routeResult.outcome],
    vendor: event.vendor,
    invoiceNumber: event.invoiceNumber,
    total: event.total,
    currency: event.currency,
    category: event.category,
    department: event.department,
    receivedAt: event.receivedAt,
    policyViolations: checkResult.violations,
    hardStop: checkResult.hardStop,
    reason: buildReason(routeResult, checkResult.violations, agentFailed),
    agentRecommendation: agentRecommendation.recommendation,
    agentConfidence: agentRecommendation.confidence,
    agentReasoning: agentRecommendation.reasoning,
  };

  await saveInvoiceStatus(event.trackingId, record);

  if (routeResult.outcome === "pending_review") {
    await addToQueue(event.trackingId);
  }

  const eventPayload: DecisionEventPayload = {
    trackingId: event.trackingId,
    correlationId: event.correlationId,
  };

  try {
    await publishEvent(OUTCOME_TO_TOPIC[routeResult.outcome], eventPayload);
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: `FAILED TO PUBLISH ${OUTCOME_TO_TOPIC[routeResult.outcome]} - status was saved but no downstream service will be notified automatically`,
        trackingId: event.trackingId,
        correlationId: event.correlationId,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }

  return { violations: checkResult.violations, hardStop: checkResult.hardStop, outcome: routeResult.outcome };
}
