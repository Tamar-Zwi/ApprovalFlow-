const DAPR_HTTP_PORT = process.env.DECISION_DAPR_HTTP_PORT ?? "3500";
const PUBSUB_NAME = "pubsub";

export async function publishEvent(topic: string, payload: unknown): Promise<void> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/publish/${PUBSUB_NAME}/${topic}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Dapr publish failed: ${response.status} ${await response.text()}`);
  }
}
