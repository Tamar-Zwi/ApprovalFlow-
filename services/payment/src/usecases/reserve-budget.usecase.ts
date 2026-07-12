import { readBudget, writeBudgetWithEtag, BudgetConflictError } from "../repositories/budget.repository.js";

const MAX_ATTEMPTS = 5;

export class InsufficientBudgetError extends Error {}
export class BudgetNotFoundError extends Error {}

async function adjustBudget(department: string, delta: number, requireSufficient: boolean): Promise<void> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const current = await readBudget(department);
    if (!current) {
      throw new BudgetNotFoundError("Unknown department");
    }
    const newAmount = current.amount + delta;

    if (requireSufficient && newAmount < 0) {
      throw new InsufficientBudgetError(
        `Department "${department}" has insufficient budget: $${current.amount.toFixed(2)} available, $${(-delta).toFixed(2)} requested.`,
      );
    }

    try {
      await writeBudgetWithEtag(department, newAmount, current.etag);
      return;
    } catch (err) {
      if (err instanceof BudgetConflictError && attempt < MAX_ATTEMPTS) {
        console.log(
          JSON.stringify({
            level: "warn",
            msg: "Budget ETag conflict - retrying",
            department,
            attempt,
          }),
        );
        continue;
      }
      throw err;
    }
  }
}

export async function reserveBudget(department: string, amount: number): Promise<void> {
  return adjustBudget(department, -amount, true);
}

export async function releaseBudget(department: string, amount: number): Promise<void> {
  return adjustBudget(department, amount, false);
}
