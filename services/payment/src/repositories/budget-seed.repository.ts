import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAMPLE_INVOICES_PATH = resolve(__dirname, "../../../../sample-invoices.json");

interface SampleInvoicesFile {
  budgets: Record<string, number>;
}

let cached: SampleInvoicesFile | undefined;

function loadSampleInvoices(): SampleInvoicesFile {
  if (!cached) {
    const raw = readFileSync(SAMPLE_INVOICES_PATH, "utf-8");
    cached = JSON.parse(raw) as SampleInvoicesFile;
  }
  return cached;
}

export function getSeedBudget(department: string): number | undefined {
  return loadSampleInvoices().budgets[department];
}
