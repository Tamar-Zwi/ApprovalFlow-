import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  submitReviewDecision,
  InvoiceNotFoundError,
  InvoiceNotPendingReviewError,
} from "./submit-review-decision.usecase.js";
import * as statusRepo from "../repositories/invoice-status.repository.js";
import * as pubsubRepo from "../repositories/pubsub.repository.js";
import * as queueUsecase from "./review-queue.usecase.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

vi.mock("../repositories/invoice-status.repository.js");
vi.mock("../repositories/pubsub.repository.js");
vi.mock("./review-queue.usecase.js");

const pendingInvoice: InvoiceStatusRecord = {
  trackingId: "t1",
  correlationId: "c1",
  status: "pending_review",
  vendor: "City Cabs",
  invoiceNumber: "CC-1",
  total: 900,
  currency: "USD",
  category: "travel",
  department: "sales-2026Q2",
  receivedAt: "2026-01-01T00:00:00.000Z",
};

describe("submitReviewDecision", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("approve: saves auto_approved, removes from queue, publishes decision.approved", async () => {
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(pendingInvoice);

    const result = await submitReviewDecision("t1", "approve", "jane");

    expect(result.status).toBe("auto_approved");
    expect(result.reviewedBy).toBe("jane");
    expect(statusRepo.saveInvoiceStatus).toHaveBeenCalledWith("t1", expect.objectContaining({ status: "auto_approved" }));
    expect(queueUsecase.removeFromQueue).toHaveBeenCalledWith("t1");
    expect(pubsubRepo.publishEvent).toHaveBeenCalledWith("decision.approved", { trackingId: "t1", correlationId: "c1" });
  });

  it("reject: saves rejected, removes from queue, does not publish", async () => {
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(pendingInvoice);

    const result = await submitReviewDecision("t1", "reject", "jane");

    expect(result.status).toBe("rejected");
    expect(queueUsecase.removeFromQueue).toHaveBeenCalledWith("t1");
    expect(pubsubRepo.publishEvent).not.toHaveBeenCalled();
  });

  it("request_info: saves needs_info, removes from queue, does not publish", async () => {
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(pendingInvoice);

    const result = await submitReviewDecision("t1", "request_info", "jane");

    expect(result.status).toBe("needs_info");
    expect(queueUsecase.removeFromQueue).toHaveBeenCalledWith("t1");
    expect(pubsubRepo.publishEvent).not.toHaveBeenCalled();
  });

  it("throws InvoiceNotFoundError when the invoice does not exist", async () => {
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(null);

    await expect(submitReviewDecision("missing", "approve", "jane")).rejects.toThrow(InvoiceNotFoundError);
    expect(statusRepo.saveInvoiceStatus).not.toHaveBeenCalled();
  });

  it("throws InvoiceNotPendingReviewError when the invoice is not pending review", async () => {
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue({ ...pendingInvoice, status: "paid" });

    await expect(submitReviewDecision("t1", "approve", "jane")).rejects.toThrow(InvoiceNotPendingReviewError);
    expect(statusRepo.saveInvoiceStatus).not.toHaveBeenCalled();
    expect(queueUsecase.removeFromQueue).not.toHaveBeenCalled();
  });
});
