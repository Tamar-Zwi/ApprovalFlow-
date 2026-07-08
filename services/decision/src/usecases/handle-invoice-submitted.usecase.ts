import { checkInvoice } from "./check-invoice.usecase.js";
import { saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import type { InvoiceSubmittedEventData } from "./invoice-submitted.event.js";
import type { InvoiceCheckResult } from "./check-invoice.types.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

function describeFindings(result: InvoiceCheckResult): string {
  if (result.violations.length === 0) {
    return "Deterministic checks passed with no issues.";
  }
  const ruleIds = result.violations.map((violation) => violation.ruleId).join(", ");
  return `Deterministic checks found ${result.violations.length} issue(s): ${ruleIds}.`;
}

export async function handleInvoiceSubmitted(event: InvoiceSubmittedEventData): Promise<InvoiceCheckResult> {
  const result = checkInvoice(event);

  const record: InvoiceStatusRecord = {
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
    policyViolations: result.violations,
    hardStop: result.hardStop,
    reason: describeFindings(result),
  };

  await saveInvoiceStatus(event.trackingId, record);

  return result;
}
