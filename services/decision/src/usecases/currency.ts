export function convertToUsd(total: number, currency: string, fxRates: Record<string, number>): number {
  if (currency === "USD") {
    return total;
  }

  const rate = fxRates[currency];
  return rate ? total * rate : total;
}
