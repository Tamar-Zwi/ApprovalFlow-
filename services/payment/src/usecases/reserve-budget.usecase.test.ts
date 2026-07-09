import { describe, it, expect, vi, beforeEach } from "vitest";
import { reserveBudget, releaseBudget, InsufficientBudgetError } from "./reserve-budget.usecase.js";
import * as budgetRepo from "../repositories/budget.repository.js";

vi.mock("../repositories/budget.repository.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../repositories/budget.repository.js")>();
  return {
    ...actual,
    readBudget: vi.fn(),
    writeBudgetWithEtag: vi.fn(),
  };
});

describe("reserveBudget", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("happy path: reserves the requested amount on the first attempt", async () => {
    vi.mocked(budgetRepo.readBudget).mockResolvedValue({ amount: 1000, etag: "1" });
    vi.mocked(budgetRepo.writeBudgetWithEtag).mockResolvedValue(undefined);

    await reserveBudget("engineering-2026Q2", 100);

    expect(budgetRepo.writeBudgetWithEtag).toHaveBeenCalledTimes(1);
    expect(budgetRepo.writeBudgetWithEtag).toHaveBeenCalledWith("engineering-2026Q2", 900, "1");
  });

  it("throws InsufficientBudgetError and never writes when funds are too low", async () => {
    vi.mocked(budgetRepo.readBudget).mockResolvedValue({ amount: 50, etag: "1" });

    await expect(reserveBudget("marketing-2026Q2", 100)).rejects.toThrow(InsufficientBudgetError);
    expect(budgetRepo.writeBudgetWithEtag).not.toHaveBeenCalled();
  });

  it("retries on ETag conflict and succeeds on the second attempt", async () => {
    vi.mocked(budgetRepo.readBudget)
      .mockResolvedValueOnce({ amount: 1000, etag: "1" })
      .mockResolvedValueOnce({ amount: 900, etag: "2" });
    vi.mocked(budgetRepo.writeBudgetWithEtag)
      .mockRejectedValueOnce(new budgetRepo.BudgetConflictError("conflict"))
      .mockResolvedValueOnce(undefined);

    await reserveBudget("sales-2026Q2", 100);

    expect(budgetRepo.writeBudgetWithEtag).toHaveBeenCalledTimes(2);
    expect(budgetRepo.writeBudgetWithEtag).toHaveBeenNthCalledWith(2, "sales-2026Q2", 800, "2");
  });

  it("gives up after repeated conflicts", async () => {
    vi.mocked(budgetRepo.readBudget).mockResolvedValue({ amount: 1000, etag: "1" });
    vi.mocked(budgetRepo.writeBudgetWithEtag).mockRejectedValue(new budgetRepo.BudgetConflictError("conflict"));

    await expect(reserveBudget("engineering-2026Q2", 100)).rejects.toThrow(budgetRepo.BudgetConflictError);
  });
});

describe("releaseBudget", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("restores the exact amount that was reserved", async () => {
    vi.mocked(budgetRepo.readBudget).mockResolvedValue({ amount: 900, etag: "5" });
    vi.mocked(budgetRepo.writeBudgetWithEtag).mockResolvedValue(undefined);

    await releaseBudget("engineering-2026Q2", 100);

    expect(budgetRepo.writeBudgetWithEtag).toHaveBeenCalledWith("engineering-2026Q2", 1000, "5");
  });
});
