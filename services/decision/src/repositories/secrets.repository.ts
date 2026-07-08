const DAPR_HTTP_PORT = process.env.DECISION_DAPR_HTTP_PORT ?? "3500";
const SECRET_STORE_NAME = "local-secret-store";

export async function getSecret(secretName: string): Promise<string> {
  const response = await fetch(`http://localhost:${DAPR_HTTP_PORT}/v1.0/secrets/${SECRET_STORE_NAME}/${secretName}`);

  if (!response.ok) {
    throw new Error(`Dapr secret read failed: ${response.status} ${await response.text()}`);
  }

  const data = (await response.json()) as Record<string, string>;
  const value = data[secretName];

  if (!value) {
    throw new Error(`Secret "${secretName}" was not found in the secret store response.`);
  }

  return value;
}
