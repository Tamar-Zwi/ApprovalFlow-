const DAPR_HTTP_PORT = process.env.DECISION_DAPR_HTTP_PORT ?? "3500";
const STATE_STORE_NAME = "statestore";
const QUEUE_KEY = "review-queue-index";

export interface QueueReadResult {
  trackingIds: string[];
  etag: string;
}

export class QueueConflictError extends Error {}

export async function readQueue(): Promise<QueueReadResult> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}/${QUEUE_KEY}`);

  if (response.status === 204) {
    return { trackingIds: [], etag: "" };
  }

  if (!response.ok) {
    throw new Error(`Dapr review-queue read failed: ${response.status} ${await response.text()}`);
  }

  const etag = response.headers.get("etag") ?? "";
  const value = (await response.json()) as { trackingIds: string[] };
  return { trackingIds: value.trackingIds, etag };
}

export async function writeQueue(trackingIds: string[], etag: string): Promise<void> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([
      { key: QUEUE_KEY, value: { trackingIds }, etag, options: { concurrency: "first-write" } },
    ]),
  });

  if (response.ok) {
    return;
  }

  const body = await response.text();
  if (response.status === 409 || (response.status === 500 && body.includes("ERR_STATE_SAVE"))) {
    throw new QueueConflictError("ETag conflict writing review queue index.");
  }

  throw new Error(`Dapr review-queue write failed: ${response.status} ${body}`);
}
