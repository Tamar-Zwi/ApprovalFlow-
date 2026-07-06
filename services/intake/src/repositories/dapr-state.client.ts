const DAPR_HTTP_PORT = process.env.INTAKE_DAPR_HTTP_PORT ?? "3500";
const STATE_STORE_NAME = "statestore";

function stateUrl(key?: string): string {
  const base = `http://localhost:${DAPR_HTTP_PORT}/v1.0/state/${STATE_STORE_NAME}`;
  return key ? `${base}/${encodeURIComponent(key)}` : base;
}

export async function saveState(key: string, value: unknown): Promise<void> {
  const response = await fetch(stateUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([{ key, value }]),
  });

  if (!response.ok) {
    throw new Error(`Dapr state save failed: ${response.status} ${await response.text()}`);
  }
}

export async function readState<T>(key: string): Promise<T | null> {
  const response = await fetch(stateUrl(key));

  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Dapr state read failed: ${response.status} ${await response.text()}`);
  }

  return (await response.json()) as T;
}
