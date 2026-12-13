// Run the tests with: pnpm --filter @workspace/american-ramadan run test
const SYNODIC_DAYS = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
export type MoonPhase = "new" | "waxingCrescent" | "firstQuarter" | "waxingGibbous" | "full" | "waningGibbous" | "lastQuarter" | "waningCrescent";
/**
 * Approximate moon phase from the mean lunar cycle. Modeled, good to about a day;
 * it does not predict a crescent sighting.
 */
export function moonPhase(at: Date = new Date()): { fraction: number; lit: number; waxing: boolean; phase: MoonPhase } {
  const age = ((((at.getTime() - REF_NEW_MOON) / 86_400_000) % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
  const fraction = age / SYNODIC_DAYS;
  const lit = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
  const names: MoonPhase[] = ["new", "waxingCrescent", "firstQuarter", "waxingGibbous", "full", "waningGibbous", "lastQuarter", "waningCrescent"];
  const edges = [0.034, 0.216, 0.284, 0.466, 0.534, 0.716, 0.784, 0.966];
  const i = edges.findIndex((e) => fraction < e);
  return { fraction, lit, waxing: fraction < 0.5, phase: names[i === -1 ? 0 : i] };
}
