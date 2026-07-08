import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAMPLE_INVOICES_PATH = resolve(__dirname, "../../../../sample-invoices.json");

interface SampleFixture {
  vendor: string;
  vendorKnown: boolean;
}

interface SampleInvoicesFile {
  fxRates: Record<string, number>;
  fixtures: SampleFixture[];
}

let cached: SampleInvoicesFile | undefined;

function loadSampleInvoices(): SampleInvoicesFile {
  if (!cached) {
    const raw = readFileSync(SAMPLE_INVOICES_PATH, "utf-8");
    cached = JSON.parse(raw) as SampleInvoicesFile;
  }
  return cached;
}

export function getKnownVendors(): Set<string> {
  const data = loadSampleInvoices();
  return new Set(data.fixtures.filter((fixture) => fixture.vendorKnown).map((fixture) => fixture.vendor));
}

export function getFxRates(): Record<string, number> {
  return loadSampleInvoices().fxRates;
}
