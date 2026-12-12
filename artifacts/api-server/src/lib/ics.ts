import type { Card } from "@workspace/db";
import { deriveTrustStatus } from "./trust";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatUtcTimestamp(date: Date): string {
  const iso = date.toISOString();
  return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildEventBlock(card: Card, baseUrl: string): string {
  const start = new Date(card.startsAt);
  // No end time is invented: without one, the entry marks the start only.
  const end = card.endsAt ? new Date(card.endsAt) : null;
  const cardUrl = `${baseUrl}/ramadan/c/${card.slug}`;
  const trust = deriveTrustStatus(card);
  const trustLine =
    trust === "public_source" ? "From the organizer's public announcement. Not yet confirmed by the host."
    : trust === "previous_ramadan" ? "A past program, kept as a record. Not a current invitation."
    : trust === "host_confirmed" ? ""
    : "Not confirmed by the host. Check the Welcome Card before you go.";

  const descLines = [
    trustLine,
    card.recurrenceOption === "every_friday_ramadan" ? "Repeats every Friday of Ramadan. This entry is the first date; check the card for the rest." : "",
    card.recurrenceOption === "nightly" ? "Repeats nightly in Ramadan. This entry is the first night; check the card for the rest." : "",
    card.recurrenceOption === "weekly" ? "Repeats weekly. This entry is the first date; check the card for the rest." : "",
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
    ...(end ? [`DTEND:${formatUtcTimestamp(end)}`] : []),
    `SUMMARY:${escapeIcsText(card.title)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join("\n"))}`,
    `URL:${cardUrl}`,
    card.status === "cancelled" ? "STATUS:CANCELLED" : trust === "host_confirmed" ? "STATUS:CONFIRMED" : "STATUS:TENTATIVE",
    "END:VEVENT",
  ].join("\r\n");
}

export function generateCardIcs(card: Card, baseUrl: string): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ramadan Map//Welcome Card//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(card.title)}`,
    `X-WR-TIMEZONE:${card.timezone.replace(/[\r\n]/g, "")}`,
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
    "PRODID:-//Ramadan Map//Host Feed//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${hostName} Gatherings`)}`,
    events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
