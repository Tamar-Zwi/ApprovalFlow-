import { getSeedBudget } from "./budget-seed.repository.js";

const DAPR_HTTP_PORT = process.env.PAYMENT_DAPR_HTTP_PORT ?? "3500";
const STATE_STORE_NAME = "statestore";

function budgetKey(department: string): string {
  return `budget:${department}`;
}

export interface BudgetReadResult {
  amount: number;
  etag: string;
}

export class BudgetConflictError extends Error {}

export async function readBudget(department: string): Promise<BudgetReadResult> {
  const response = await fetch(
    `http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}/${encodeURIComponent(budgetKey(department))}`,
  );

  if (response.status === 204) {
    const seedAmount = getSeedBudget(department);
    if (seedAmount === undefined) {
      throw new Error(`No seed budget configured for department "${department}" in sample-invoices.json.`);
    }
    // etag "" signals "this key must not already exist" on the first write below.
    return { amount: seedAmount, etag: "" };
  }

  if (!response.ok) {
    throw new Error(`Dapr budget read failed: ${response.status} ${await response.text()}`);
  }

  const etag = response.headers.get("etag") ?? "";
  const value = (await response.json()) as { amount: number };
  return { amount: value.amount, etag };
}

export async function writeBudgetWithEtag(department: string, amount: number, etag: string): Promise<void> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([
      {
        key: budgetKey(department),
        value: { amount },
        etag,
        options: { concurrency: "first-write" },
      },
    ]),
  });

  if (response.ok) {
    return;
  }

  const body = await response.text();

  // Dapr's Redis state store reports an ETag conflict as 409 (stale-but-valid
  // etag) or, for the "create new key" case (etag ""), sometimes as 500 with
  // the same errorCode - verified empirically against the running stack.
  if (response.status === 409 || (response.status === 500 && body.includes("ERR_STATE_SAVE"))) {
    throw new BudgetConflictError(`ETag conflict writing budget for "${department}".`);
  }

  throw new Error(`Dapr budget write failed: ${response.status} ${body}`);
}
