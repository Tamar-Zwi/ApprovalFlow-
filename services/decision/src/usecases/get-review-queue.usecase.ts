import { getQueueTrackingIds } from "./review-queue.usecase.js";
import { readInvoiceStatus } from "../repositories/invoice-status.repository.js";
import type { ReviewQueueItem } from "./review-queue-item.types.js";

export async function getReviewQueue(): Promise<ReviewQueueItem[]> {
  const trackingIds = await getQueueTrackingIds();

  const items = await Promise.all(
    trackingIds.map(async (trackingId): Promise<ReviewQueueItem | null> => {
      const invoice = await readInvoiceStatus(trackingId);
      if (!invoice) {
        return null;
      }

      return {
        id: invoice.trackingId,
        trackingId: invoice.trackingId,
        vendor: invoice.vendor,
        total: invoice.total,
        category: invoice.category,
        agentRecommendation: invoice.agentRecommendation,
        confidence: invoice.agentConfidence,
        policyViolations: invoice.policyViolations?.map((violation) => ({
          rule_id: violation.ruleId,
          note: violation.note,
        })),
      };
    }),
  );

  return items.filter((item): item is ReviewQueueItem => item !== null);
}
