import { checkMathReconciliation } from "./checks/math-reconciliation.check.js";
import { checkKnownVendor } from "./checks/known-vendor.check.js";
import { checkReceiptRequired } from "./checks/receipt-required.check.js";
import { checkFxHardStop } from "./checks/fx-hard-stop.check.js";
import { checkMealAttendeeCount } from "./checks/meal-attendee-count.check.js";
import { checkMealClientEntertainment } from "./checks/meal-client-entertainment.check.js";
import { convertToUsd } from "./currency.js";
import { getKnownVendors, getFxRates } from "../repositories/sample-fixtures.repository.js";
import type { InvoiceCheckInput, InvoiceCheckResult, PolicyViolation } from "./check-invoice.types.js";

export function checkInvoice(input: InvoiceCheckInput): InvoiceCheckResult {
  const fxRates = getFxRates();
  const knownVendors = getKnownVendors();
  const totalUsd = convertToUsd(input.total, input.currency, fxRates);

  const violations = [
    checkMathReconciliation(input.total, input.lineItems, input.taxAmount),
    checkKnownVendor(input.vendor, knownVendors),
    checkReceiptRequired(totalUsd, input.receiptPresent),
    checkFxHardStop(input.currency, totalUsd),
    checkMealAttendeeCount(input.category, input.attendees),
    checkMealClientEntertainment(input.category, totalUsd, input.businessJustification, input.clientName),
  ].filter((violation): violation is PolicyViolation => violation !== null);

  return {
    violations,
    hardStop: violations.length > 0,
  };
}
