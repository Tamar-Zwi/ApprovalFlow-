import { invokeDecision, type ProxyResponse } from "../repositories/decision-client.repository.js";

export async function forwardToDecision(method: string, path: string, body: unknown): Promise<ProxyResponse> {
  return invokeDecision(method, path, body);
}
