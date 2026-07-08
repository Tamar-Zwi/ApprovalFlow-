import { invokeIntake, type ProxyResponse } from "../repositories/intake-client.repository.js";

export async function forwardToIntake(method: string, path: string, body: unknown): Promise<ProxyResponse> {
  return invokeIntake(method, path, body);
}
