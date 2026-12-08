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

function trustBadgeLabel(status: string): string {
  switch (status) {
    case "sample":
      return "SAMPLE CARD";
    case "host_confirmed":
      return "HOST-CONFIRMED";
    case "needs_reconfirmation":
      return "NEEDS RECONFIRMATION";
    case "cancelled_expired":
      return "CANCELLED OR EXPIRED";
    case "draft":
      return "DRAFT";
    default:
      return "WELCOME CARD";
  }
}

export function renderShareImagePng(
  card: Card,
  format: "social" | "og",
  bilingual?: BilingualFixedLabels | null,
): Buffer {
  const width = format === "og" ? 1200 : 1080;
  const height = format === "og" ? 630 : 1350;
  const trust = deriveTrustStatus(card);
  const typeLabel = getGatheringTypeLabel(card.gatheringType).toUpperCase();
  const dateLabel = formatDateInTz(card.startsAt, card.timezone);
  const welcomeText =
    card.whoIsWelcome.length > 0
      ? card.whoIsWelcome.join(" / ")
      : "Not yet confirmed";
  const costLabel =
    card.costType === "free"
      ? "Free"
      : card.costType === "suggested_donation" || card.costType === "donation"
        ? "Suggested donation"
        : "Ticketed";
  const regLabel =
    card.registrationType === "none"
      ? "No registration needed"
      : card.registrationType === "required_link" || card.registrationType === "link"
        ? "Registration link on card"
        : "Request a place on card";

  const arrivalText = card.arrivalNote || "Not yet confirmed";
  const contactText = card.welcomeContactRole || "Not yet confirmed";

  let svg: string;

  if (format === "social") {
    const titleLines = wrapText(card.title, 26, 3);
    const addressLines = wrapText(`${card.venueName} - ${card.venueType === "private_home" ? [card.city, card.region].filter(Boolean).join(", ") : card.publicAddress}`, 42, 2);
    const arrivalLines = wrapText(arrivalText, 44, 2);

    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#F8F4EC"/>
      <rect x="44" y="44" width="992" height="1262" fill="none" stroke="#D5C8B3" stroke-width="2"/>
      <rect x="56" y="56" width="968" height="1238" fill="none" stroke="#E5DCCB" stroke-width="1"/>
      <!-- Subtle geometric corner accent (8-point star linework, no crescent clip art) -->
      <g transform="translate(950, 128)" stroke="#B88746" stroke-width="1.5" fill="none" opacity="0.65">
        <rect x="-26" y="-26" width="52" height="52"/>
        <rect x="-26" y="-26" width="52" height="52" transform="rotate(45)"/>
        <circle cx="0" cy="0" r="8"/>
      </g>

      <!-- Top bar -->
      <text x="96" y="128" font-family="Georgia, serif" font-size="22" font-weight="700" letter-spacing="3" fill="#8C5A2B">AMERICAN RAMADAN</text>
      <rect x="96" y="156" width="260" height="36" rx="18" fill="${trust === "sample" ? "#8C5A2B" : "#1C3542"}"/>
      <text x="226" y="180" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" letter-spacing="1.5" fill="#F8F4EC">${escapeXml(trustBadgeLabel(trust))}</text>
      ${bilingual?.trustLabels[trust] ? `<text x="372" y="180" font-family="sans-serif" font-size="16" font-weight="600" fill="#6B5B4A">${escapeXml(bilingual.trustLabels[trust])}</text>` : ""}

      <!-- Gathering type & Title -->
      <text x="96" y="256" font-family="sans-serif" font-size="18" font-weight="700" letter-spacing="2" fill="#6B5B4A">${escapeXml(typeLabel)}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="96" y="${324 + idx * 72}" font-family="Georgia, serif" font-size="58" font-weight="700" fill="#18252E">${escapeXml(line)}</text>`,
        )
        .join("")}

      <text x="96" y="${350 + titleLines.length * 72}" font-family="sans-serif" font-size="26" fill="#465661">Hosted by ${escapeXml(card.hostOrganization)}</text>

      <line x1="96" y1="600" x2="984" y2="600" stroke="#D5C8B3" stroke-width="2"/>

      <!-- Three First-Timer Questions -->
      <text x="96" y="660" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#8C5A2B">WHEN &amp; WHERE${bilingual ? `  /  ${escapeXml(`${bilingual.when} · ${bilingual.where}`)}` : ""}</text>
      <text x="96" y="704" font-family="sans-serif" font-size="28" font-weight="700" fill="#18252E">${escapeXml(dateLabel)}</text>
      ${addressLines
        .map(
          (line, idx) =>
            `<text x="96" y="${748 + idx * 36}" font-family="sans-serif" font-size="24" fill="#3B4B56">${escapeXml(line)}</text>`,
        )
        .join("")}

      <rect x="96" y="832" width="888" height="126" rx="14" fill="#EFE8DA"/>
      <text x="128" y="874" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#8C5A2B">CAN I COME?${bilingual ? `  /  ${escapeXml(bilingual.canICome)}` : ""}</text>
      <text x="128" y="914" font-family="sans-serif" font-size="24" font-weight="600" fill="#18252E">${escapeXml(welcomeText)}</text>
      <text x="128" y="944" font-family="sans-serif" font-size="20" fill="#465661">${escapeXml(costLabel)}  |  ${escapeXml(regLabel)}</text>

      <rect x="96" y="982" width="888" height="126" rx="14" fill="#EFE8DA"/>
      <text x="128" y="1024" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#8C5A2B">WHAT HAPPENS WHEN I ARRIVE?${bilingual ? `  /  ${escapeXml(bilingual.whenThere)}` : ""}</text>
      ${arrivalLines
        .map(
          (line, idx) =>
            `<text x="128" y="${1060 + idx * 30}" font-family="sans-serif" font-size="21" fill="#18252E">${escapeXml(line)}</text>`,
        )
        .join("")}

      <text x="96" y="1164" font-family="sans-serif" font-size="15" font-weight="700" letter-spacing="2" fill="#8C5A2B">WHO CAN HELP ME?${bilingual ? `  /  ${escapeXml(bilingual.whoHelps)}` : ""}</text>
      <text x="96" y="1202" font-family="sans-serif" font-size="24" font-weight="600" fill="#18252E">${escapeXml(contactText)}</text>

      <line x1="96" y1="1238" x2="984" y2="1238" stroke="#D5C8B3" stroke-width="1"/>
      <text x="96" y="1276" font-family="sans-serif" font-size="18" fill="#5A6770">Full Welcome Card, accessibility &amp; calendar: /ramadan/c/${escapeXml(card.slug)}</text>
    </svg>`;
  } else {
    const titleLines = wrapText(card.title, 34, 2);
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#F8F4EC"/>
      <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#D5C8B3" stroke-width="2"/>
      <g transform="translate(1100, 96)" stroke="#B88746" stroke-width="1.5" fill="none" opacity="0.65">
        <rect x="-22" y="-22" width="44" height="44"/>
        <rect x="-22" y="-22" width="44" height="44" transform="rotate(45)"/>
      </g>

      <text x="72" y="92" font-family="Georgia, serif" font-size="20" font-weight="700" letter-spacing="3" fill="#8C5A2B">AMERICAN RAMADAN  |  WELCOME CARD</text>
      <rect x="72" y="112" width="230" height="32" rx="16" fill="${trust === "sample" ? "#8C5A2B" : "#1C3542"}"/>
      <text x="187" y="133" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="1.5" fill="#F8F4EC">${escapeXml(trustBadgeLabel(trust))}</text>

      <text x="72" y="186" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="2" fill="#6B5B4A">${escapeXml(typeLabel)}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="72" y="${244 + idx * 62}" font-family="Georgia, serif" font-size="50" font-weight="700" fill="#18252E">${escapeXml(line)}</text>`,
        )
        .join("")}
      <text x="72" y="${262 + titleLines.length * 62}" font-family="sans-serif" font-size="24" fill="#465661">Hosted by ${escapeXml(card.hostOrganization)}</text>

      <line x1="72" y1="418" x2="1128" y2="418" stroke="#D5C8B3" stroke-width="1.5"/>
      <text x="72" y="464" font-family="sans-serif" font-size="24" font-weight="700" fill="#18252E">${escapeXml(dateLabel)}</text>
      <text x="72" y="502" font-family="sans-serif" font-size="21" fill="#3B4B56">${escapeXml(`${card.venueName} - ${card.venueType === "private_home" ? [card.city, card.region].filter(Boolean).join(", ") : card.publicAddress}`.slice(0, 72))}</text>
      <text x="72" y="556" font-family="sans-serif" font-size="18" fill="#8C5A2B">${escapeXml(costLabel)}  |  ${escapeXml(regLabel)}  |  Welcome: ${escapeXml(welcomeText.slice(0, 40))}</text>
    </svg>`;
  }

  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
  });
  return Buffer.from(resvg.render().asPng());
}
