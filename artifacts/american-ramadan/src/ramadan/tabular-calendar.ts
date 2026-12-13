/** First day of Ramadan for a Hijri year in the tabular (arithmetic) Islamic calendar. Modeled: the observed start can differ by a day or two. */
export function tabularRamadanStart(hijriYear: number): Date {
  const jd = 1 + Math.ceil(29.5 * 8) + (hijriYear - 1) * 354 + Math.floor((3 + 11 * hijriYear) / 30) + 1948439.5 - 1;
  const z = Math.floor(jd + 0.5);
  const alpha = Math.floor((z - 1867216.25) / 36524.25);
  const a = z + 1 + alpha - Math.floor(alpha / 4);
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  return new Date(Date.UTC(year, month - 1, day));
}
