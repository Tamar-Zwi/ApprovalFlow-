export interface AutonomyConfig {
  autonomyCeiling: number;
  autonomyConfidence: number;
}

const autonomyCeiling = Number(process.env.AUTONOMY_CEILING ?? 250);
const autonomyConfidence = Number(process.env.AUTONOMY_CONFIDENCE ?? 0.8);

export function getAutonomyConfig(): AutonomyConfig {
  return { autonomyCeiling, autonomyConfidence };
}
