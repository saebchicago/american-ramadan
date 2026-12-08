import type { Card } from "@workspace/db";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatUtcTimestamp(date: Date): string {
  const iso = date.toISOString();
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildEventBlock(card: Card, baseUrl: string): string {
  const start = new Date(card.startsAt);
  const end = card.endsAt ? new Date(card.endsAt) : new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const cardUrl = `${baseUrl}/ramadan/c/${card.slug}`;

  const descLines = [
    `Hosted by ${card.hostOrganization}`,
    card.arrivalNote ? `Arrival: ${card.arrivalNote}` : "Arrival: Not yet confirmed",
    card.entranceNote ? `Entrance: ${card.entranceNote}` : "Entrance: Not yet confirmed",
    card.comingAloneNote ? `Coming alone: ${card.comingAloneNote}` : "",
    card.welcomeContactRole ? `Welcome contact: ${card.welcomeContactRole}` : "",
    `Welcome Card: ${cardUrl}`,
  ].filter(Boolean);

  const location = [card.venueName, card.venueType === "private_home" ? "" : card.publicAddress].filter(Boolean).join(", ");

  return [
    "BEGIN:VEVENT",
    `UID:${card.id}@americanramadan`,
    `DTSTAMP:${formatUtcTimestamp(new Date())}`,
    `DTSTART:${formatUtcTimestamp(start)}`,
    `DTEND:${formatUtcTimestamp(end)}`,
    ...(card.recurrenceOption === "every_friday_ramadan" ? ["RRULE:FREQ=WEEKLY;BYDAY=FR"] : []),
    `SUMMARY:${escapeIcsText(card.title)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join("\n"))}`,
    `URL:${cardUrl}`,
    card.status === "cancelled" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    "END:VEVENT",
  ].join("\r\n");
}

export function generateCardIcs(card: Card, baseUrl: string): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//American Ramadan//Welcome Card//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(card.title)}`,
    `X-WR-TIMEZONE:${card.timezone}`,
    buildEventBlock(card, baseUrl),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function generateHostIcs(hostName: string, cards: Card[], baseUrl: string): string {
  const events = cards.map((c) => buildEventBlock(c, baseUrl)).join("\r\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//American Ramadan//Host Feed//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${hostName} Gatherings`)}`,
    events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
