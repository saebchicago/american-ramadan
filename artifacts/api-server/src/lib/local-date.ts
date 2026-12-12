export function dateInTimeZone(date: Date, timeZone: string): string {
  const format = (zone: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  try {
    return format(timeZone);
  } catch {
    // A bad stored zone must not break every search. Fall back to UTC.
    return format("UTC");
  }
}
