const DAPR_HTTP_PORT = process.env.API_GATEWAY_DAPR_HTTP_PORT ?? "3500";
const TARGET_APP_ID = "decision";

export interface ProxyResponse {
  status: number;
  body: unknown;
}

export async function invokeDecision(method: string, path: string, body: unknown): Promise<ProxyResponse> {
  const url = `http://localhost:${DAPR_HTTP_PORT}/v1.0/invoke/${TARGET_APP_ID}/method${path}`;
  const hasBody = method !== "GET" && method !== "HEAD";

  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: hasBody ? JSON.stringify(body ?? {}) : undefined,
  });

  const responseBody = await response.json().catch(() => undefined);

  return { status: response.status, body: responseBody };
}
