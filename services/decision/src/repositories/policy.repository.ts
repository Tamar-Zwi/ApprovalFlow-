import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const POLICY_PATH = resolve(__dirname, "../../../../policy.md");

let cached: string | undefined;

export function getPolicyText(): string {
  if (!cached) {
    cached = readFileSync(POLICY_PATH, "utf-8");
  }
  return cached;
}
