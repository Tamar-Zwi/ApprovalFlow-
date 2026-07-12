import { readInvoiceIndex } from "../repositories/invoice-index.repository.js";
import { readInvoiceStatus } from "../repositories/invoice-status.repository.js";

export interface DashboardInvoiceRecord {
  trackingId: string;
  correlationId: string;
  status: string;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt: string;
  reason?: string;
  duplicateOfTrackingId?: string;
}

export async function getDashboardInvoices(): Promise<DashboardInvoiceRecord[]> {
  const trackingIds = await readInvoiceIndex();

  const records = await Promise.all(
    trackingIds.map(async (trackingId) => {
      const record = await readInvoiceStatus(trackingId);
      if (!record) {
        return null;
      }

      return {
        trackingId: record.trackingId,
        correlationId: record.correlationId,
        status: record.status,
        vendor: record.vendor,
        invoiceNumber: record.invoiceNumber,
        total: record.total,
        currency: record.currency,
        category: record.category,
        department: record.department,
        receivedAt: record.receivedAt,
        reason: record.reason,
        duplicateOfTrackingId: record.duplicateOfTrackingId,
      } satisfies DashboardInvoiceRecord;
    }),
  );

  return records.filter((record): record is DashboardInvoiceRecord => record !== null);
}
