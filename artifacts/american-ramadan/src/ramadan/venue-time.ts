// Times are entered and shown in the venue's time zone, never the browser's.
function zoneParts(ms: number, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms));
  const get = (k: string) => Number(parts.find((x) => x.type === k)?.value);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour") % 24, mi: get("minute") };
}
export function toLocalInput(iso: string | null | undefined, tz: string) {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  if (isNaN(ms)) return "";
  try {
    const z = zoneParts(ms, tz);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${z.y}-${p(z.mo)}-${p(z.d)}T${p(z.h)}:${p(z.mi)}`;
  } catch { return ""; }
}
/** "2027-02-24T16:00" in Europe/London becomes 2027-02-24T16:00:00Z. */
export function localToUtc(local: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return null;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  try {
    const offset = (ms: number) => { const z = zoneParts(ms, tz); return Date.UTC(z.y, z.mo - 1, z.d, z.h, z.mi) - ms; };
    let guess = wall - offset(wall);
    guess = wall - offset(guess);
    return new Date(guess);
  } catch { return null; }
}
