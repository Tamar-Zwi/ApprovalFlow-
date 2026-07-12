export async function getBackendErrorMessage(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const body = (await response.json()) as Record<string, unknown>;
      if (typeof body.error === "string" && body.error.trim().length > 0) {
        return `${fallback}: ${body.error}`;
      }
      if (typeof body.message === "string" && body.message.trim().length > 0) {
        return `${fallback}: ${body.message}`;
      }
    } catch {
      // ignore parse failures and fall back to text
    }
  }

  const bodyText = await response.text().catch(() => "");
  if (bodyText.trim().length > 0) {
    return `${fallback}: ${bodyText.trim()}`;
  }

  return `${fallback}: ${response.status} ${response.statusText}`;
}
