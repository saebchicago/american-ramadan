import { Resvg } from "@resvg/resvg-js";
import type { Card } from "@workspace/db";
import type { BilingualFixedLabels } from "./bilingual";
import { deriveTrustStatus, getGatheringTypeLabel } from "./trust";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function formatDateInTz(iso: Date | string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: timezone,
      timeZoneName: "short",
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toUTCString();
  }
}

const AUDIENCE_LABELS: Record<string, string> = {
  everyone: "Everyone",
  muslims: "Muslims",
  newcomers: "Newcomers and first-timers",
  all_faiths: "Neighbors of all faiths",
  families: "Families",
  students: "Students",
  women: "Women",
  converts: "New Muslims",
};

export function getShareImageAudienceText(whoIsWelcome: readonly string[] | null | undefined): string {
  if (!whoIsWelcome || whoIsWelcome.length === 0) return "Not yet confirmed";
  return whoIsWelcome.map((key) => AUDIENCE_LABELS[key] ?? key).join(" / ");
}

/** Plain-language trust line for the generated share image. */
export function getShareImageStatusText(card: Card, now = new Date()): string {
  const trust = deriveTrustStatus(card, now);
  switch (trust) {
    case "previous_ramadan":
      return "Previous Ramadan. Not a current invitation.";
    case "cancelled_expired":
      return card.status === "cancelled" ? "Gathering canceled." : "This gathering has ended.";
    case "public_source":
      return "Public source. Not yet confirmed by host.";
    case "needs_reconfirmation":
      return "Check current details with the host.";
    case "sample":
      return "Sample gathering.";
    case "host_confirmed": {
      const confirmedAt = card.confirmedAt ? new Date(card.confirmedAt) : null;
      if (!confirmedAt || Number.isNaN(confirmedAt.getTime())) return "Host-confirmed";
      try {
        const date = new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: card.timezone || "UTC",
        }).format(confirmedAt);
        return `Host-confirmed ${date}`;
      } catch {
        return "Host-confirmed";
      }
    }
    default:
      return "Not yet confirmed by host.";
  }
}

export function getShareImageVenueText(
  card: Pick<Card, "venueName" | "venueType" | "city" | "region" | "publicAddress">,
): string {
  const area = [card.city, card.region].filter(Boolean).join(", ");
  const destination = card.venueType === "private_home" ? area : card.publicAddress;
  return [card.venueName, destination].filter(Boolean).join(" - ");
}

export function renderShareImagePng(
  card: Card,
  format: "social" | "og",
  bilingual?: BilingualFixedLabels | null,
): Buffer {
  const width = format === "og" ? 1200 : 1080;
  const height = format === "og" ? 630 : 1350;
  const status = getShareImageStatusText(card);
  const typeLabel = getGatheringTypeLabel(card.gatheringType).toUpperCase();
  const dateLabel = formatDateInTz(card.startsAt, card.timezone);
  const welcomeText = getShareImageAudienceText(card.whoIsWelcome);
  const costLabel =
    card.costType === "free"
      ? "Free"
      : card.costType === "suggested_donation" || card.costType === "donation"
        ? "Suggested donation"
        : card.costType === "paid" || card.costType === "ticketed"
          ? "Ticketed"
          : "Not yet confirmed";
  const regLabel =
    card.registrationType === "none"
      ? "No registration needed"
      : card.registrationType === "required_link" || card.registrationType === "link"
        ? "Registration link on card"
        : card.registrationType === "request_a_place" || card.registrationType === "requests"
          ? "Request a place on card"
          : "Not yet confirmed";

  const arrivalText = card.arrivalNote || "Not yet confirmed";
  const contactText = card.welcomeContactRole || "Not yet confirmed";

  let svg: string;

  if (format === "social") {
    const titleLines = wrapText(card.title, 26, 3);
    const addressLines = wrapText(getShareImageVenueText(card), 42, 2);
    const arrivalLines = wrapText(arrivalText, 44, 2);

    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#F7F8F7"/>
      <rect x="44" y="44" width="992" height="1262" fill="none" stroke="#B0B8BD" stroke-width="2"/>
      <rect x="56" y="56" width="968" height="1238" fill="none" stroke="#D5DBDE" stroke-width="1"/>

      <!-- Top bar -->
      <text x="96" y="128" font-family="sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#1B5554">RAMADAN MAP</text>
      <text x="96" y="180" font-family="sans-serif" font-size="17" font-weight="600" fill="#43515A">${escapeXml(status)}</text>

      <!-- Gathering type & Title -->
      <text x="96" y="256" font-family="sans-serif" font-size="18" font-weight="700" letter-spacing="2" fill="#43515A">${escapeXml(typeLabel)}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="96" y="${324 + idx * 72}" font-family="DejaVu Serif" font-size="58" font-weight="700" fill="#202A31">${escapeXml(line)}</text>`,
        )
        .join("")}

      <text x="96" y="${350 + titleLines.length * 72}" font-family="sans-serif" font-size="26" fill="#43515A">Hosted by ${escapeXml(card.hostOrganization)}</text>

      <line x1="96" y1="600" x2="984" y2="600" stroke="#B0B8BD" stroke-width="2"/>

      <!-- Three First-Timer Questions -->
      <text x="96" y="660" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#1B5554">WHEN &amp; WHERE${bilingual ? `  /  ${escapeXml(`${bilingual.when} · ${bilingual.where}`)}` : ""}</text>
      <text x="96" y="704" font-family="sans-serif" font-size="28" font-weight="700" fill="#202A31">${escapeXml(dateLabel)}</text>
      ${addressLines
        .map(
          (line, idx) =>
            `<text x="96" y="${748 + idx * 36}" font-family="sans-serif" font-size="24" fill="#43515A">${escapeXml(line)}</text>`,
        )
        .join("")}

      <rect x="96" y="832" width="888" height="126" rx="14" fill="#E9F1EF"/>
      <text x="128" y="874" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#1B5554">CAN I COME?${bilingual ? `  /  ${escapeXml(bilingual.canICome)}` : ""}</text>
      <text x="128" y="914" font-family="sans-serif" font-size="24" font-weight="600" fill="#202A31">${escapeXml(welcomeText)}</text>
      <text x="128" y="944" font-family="sans-serif" font-size="20" fill="#43515A">${escapeXml(costLabel)}  |  ${escapeXml(regLabel)}</text>

      <rect x="96" y="982" width="888" height="126" rx="14" fill="#E9F1EF"/>
      <text x="128" y="1024" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#1B5554">WHAT HAPPENS WHEN I ARRIVE?${bilingual ? `  /  ${escapeXml(bilingual.whenThere)}` : ""}</text>
      ${arrivalLines
        .map(
          (line, idx) =>
            `<text x="128" y="${1060 + idx * 30}" font-family="sans-serif" font-size="21" fill="#202A31">${escapeXml(line)}</text>`,
        )
        .join("")}

      <text x="96" y="1164" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#1B5554">WHO CAN HELP ME?${bilingual ? `  /  ${escapeXml(bilingual.whoHelps)}` : ""}</text>
      <text x="96" y="1202" font-family="sans-serif" font-size="24" font-weight="600" fill="#202A31">${escapeXml(contactText)}</text>

      <line x1="96" y1="1238" x2="984" y2="1238" stroke="#B0B8BD" stroke-width="1"/>
      <text x="96" y="1276" font-family="sans-serif" font-size="18" fill="#43515A">Full Welcome Card, accessibility &amp; calendar: /ramadan/c/${escapeXml(card.slug)}</text>
    </svg>`;
  } else {
    const titleLines = wrapText(card.title, 34, 2);
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#F7F8F7"/>
      <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#B0B8BD" stroke-width="2"/>

      <text x="72" y="92" font-family="sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="#1B5554">RAMADAN MAP  |  WELCOME CARD</text>
      <text x="72" y="133" font-family="sans-serif" font-size="15" font-weight="600" fill="#43515A">${escapeXml(status)}</text>

      <text x="72" y="186" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="2" fill="#43515A">${escapeXml(typeLabel)}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="72" y="${244 + idx * 62}" font-family="DejaVu Serif" font-size="50" font-weight="700" fill="#202A31">${escapeXml(line)}</text>`,
        )
        .join("")}
      <text x="72" y="${262 + titleLines.length * 62}" font-family="sans-serif" font-size="24" fill="#43515A">Hosted by ${escapeXml(card.hostOrganization)}</text>

      <line x1="72" y1="418" x2="1128" y2="418" stroke="#B0B8BD" stroke-width="1.5"/>
      <text x="72" y="464" font-family="sans-serif" font-size="24" font-weight="700" fill="#202A31">${escapeXml(dateLabel)}</text>
      <text x="72" y="502" font-family="sans-serif" font-size="21" fill="#43515A">${escapeXml(getShareImageVenueText(card).slice(0, 72))}</text>
      <text x="72" y="556" font-family="sans-serif" font-size="18" fill="#1B5554">${escapeXml(costLabel)}  |  ${escapeXml(regLabel)}  |  Welcome: ${escapeXml(welcomeText.slice(0, 40))}</text>
    </svg>`;
  }

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
  });
  return Buffer.from(resvg.render().asPng());
}
