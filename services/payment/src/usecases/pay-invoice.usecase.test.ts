import { describe, it, expect, vi, beforeEach } from "vitest";
import { payInvoice } from "./pay-invoice.usecase.js";
import * as idempotencyRepo from "../repositories/payment-idempotency.repository.js";
import * as statusRepo from "../repositories/invoice-status.repository.js";
import * as pubsubRepo from "../repositories/pubsub.repository.js";
import * as reserveBudgetUsecase from "./reserve-budget.usecase.js";
import * as executePaymentUsecase from "./execute-payment.usecase.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

vi.mock("../repositories/payment-idempotency.repository.js");
vi.mock("../repositories/invoice-status.repository.js");
vi.mock("../repositories/pubsub.repository.js");
vi.mock("./reserve-budget.usecase.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./reserve-budget.usecase.js")>();
  return { ...actual, reserveBudget: vi.fn(), releaseBudget: vi.fn() };
});
vi.mock("./execute-payment.usecase.js");

const baseInvoice: InvoiceStatusRecord = {
  trackingId: "t1",
  correlationId: "c1",
  status: "auto_approved",
  vendor: "Atlassian",
  invoiceNumber: "NW-INV-1",
  total: 100,
  currency: "USD",
  category: "saas",
  department: "engineering-2026Q2",
  receivedAt: "2026-01-01T00:00:00.000Z",
};

describe("payInvoice", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("happy path: reserves, pays, saves 'paid', publishes payment.completed", async () => {
    vi.mocked(idempotencyRepo.claimForProcessing).mockResolvedValue(true);
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(baseInvoice);
    vi.mocked(reserveBudgetUsecase.reserveBudget).mockResolvedValue(undefined);
    vi.mocked(executePaymentUsecase.executePayment).mockReturnValue({ success: true });

    await payInvoice({ trackingId: "t1", correlationId: "c1" });

    expect(statusRepo.saveInvoiceStatus).toHaveBeenCalledWith("t1", expect.objectContaining({ status: "paid" }));
    expect(pubsubRepo.publishEvent).toHaveBeenCalledWith("payment.completed", {
      trackingId: "t1",
      correlationId: "c1",
    });
    expect(reserveBudgetUsecase.releaseBudget).not.toHaveBeenCalled();
  });

  it("failure + compensation: releases the budget and saves 'payment_failed'", async () => {
    vi.mocked(idempotencyRepo.claimForProcessing).mockResolvedValue(true);
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(baseInvoice);
    vi.mocked(reserveBudgetUsecase.reserveBudget).mockResolvedValue(undefined);
    vi.mocked(reserveBudgetUsecase.releaseBudget).mockResolvedValue(undefined);
    vi.mocked(executePaymentUsecase.executePayment).mockReturnValue({ success: false });

    await payInvoice({ trackingId: "t1", correlationId: "c1" });

    expect(reserveBudgetUsecase.releaseBudget).toHaveBeenCalledWith("engineering-2026Q2", 100);
    expect(statusRepo.saveInvoiceStatus).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ status: "payment_failed" }),
    );
    expect(pubsubRepo.publishEvent).toHaveBeenCalledWith("payment.failed", { trackingId: "t1", correlationId: "c1" });
  });

  it("duplicate event: a redelivered decision.approved has no effect", async () => {
    vi.mocked(idempotencyRepo.claimForProcessing).mockResolvedValue(false);

    await payInvoice({ trackingId: "t1", correlationId: "c1" });

    expect(statusRepo.readInvoiceStatus).not.toHaveBeenCalled();
    expect(reserveBudgetUsecase.reserveBudget).not.toHaveBeenCalled();
    expect(statusRepo.saveInvoiceStatus).not.toHaveBeenCalled();
    expect(pubsubRepo.publishEvent).not.toHaveBeenCalled();
  });

  it("insufficient budget: escalates to pending_review without paying, no reservation left behind", async () => {
    vi.mocked(idempotencyRepo.claimForProcessing).mockResolvedValue(true);
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(baseInvoice);
    vi.mocked(reserveBudgetUsecase.reserveBudget).mockRejectedValue(
      new reserveBudgetUsecase.InsufficientBudgetError("not enough"),
    );

    await payInvoice({ trackingId: "t1", correlationId: "c1" });

    expect(executePaymentUsecase.executePayment).not.toHaveBeenCalled();
    expect(reserveBudgetUsecase.releaseBudget).not.toHaveBeenCalled();
    expect(statusRepo.saveInvoiceStatus).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ status: "pending_review" }),
    );
    expect(pubsubRepo.publishEvent).not.toHaveBeenCalled();
  });

  it("unknown department budget: marks invoice as payment_failed with an explicit error", async () => {
    vi.mocked(idempotencyRepo.claimForProcessing).mockResolvedValue(true);
    vi.mocked(statusRepo.readInvoiceStatus).mockResolvedValue(baseInvoice);
    vi.mocked(reserveBudgetUsecase.reserveBudget).mockRejectedValue(
      new reserveBudgetUsecase.BudgetNotFoundError("Unknown department"),
    );

    await payInvoice({ trackingId: "t1", correlationId: "c1" });

    expect(executePaymentUsecase.executePayment).not.toHaveBeenCalled();
    expect(reserveBudgetUsecase.releaseBudget).not.toHaveBeenCalled();
    expect(statusRepo.saveInvoiceStatus).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ status: "payment_failed", error: "Unknown department" }),
    );
    expect(pubsubRepo.publishEvent).toHaveBeenCalledWith("payment.failed", {
      trackingId: "t1",
      correlationId: "c1",
    });
  });
});
