const DAPR_HTTP_PORT = process.env.PAYMENT_DAPR_HTTP_PORT ?? "3500";
const STATE_STORE_NAME = "statestore";

function claimKey(trackingId: string): string {
  return `payment-claim:${trackingId}`;
}

export async function claimForProcessing(trackingId: string): Promise<boolean> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([
      {
        key: claimKey(trackingId),
        value: { claimedAt: new Date().toISOString() },
        etag: "",
        options: { concurrency: "first-write" },
      },
    ]),
  });

  if (response.ok) {
    return true;
  }

  const body = await response.text();
  if (response.status === 409 || (response.status === 500 && body.includes("ERR_STATE_SAVE"))) {
    return false;
  }

  throw new Error(`Dapr payment claim failed: ${response.status} ${body}`);
}
