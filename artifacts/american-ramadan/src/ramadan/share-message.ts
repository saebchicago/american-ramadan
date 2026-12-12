type ShareCard = {
  title: string;
  startsAt: string;
  timezone: string;
  iftarTime?: { maghribTime: string } | null;
  venueName: string;
  venueType: string;
  publicAddress: string;
  city?: string | null;
  region?: string | null;
  whoIsWelcome: string[];
  helpNeeded?: string | null;
};

export function buildWhatsAppMessage(card: ShareCard, link: string, welcomeLabels: Record<string, string>, statusLine?: string): string {
  const clip = (value: string, limit: number) =>
    value.length > limit ? `${value.slice(0, Math.max(0, limit - 1)).trimEnd()}…` : value;
  const date = new Date(card.startsAt);
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: card.timezone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const timeLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: card.timezone,
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
  const maghrib = card.iftarTime?.maghribTime.match(/\b\d{1,2}:\d{2}\b/)?.[0];
  const venue =
    card.venueType === "private_home"
      ? [card.venueName, card.city, card.region].filter(Boolean).join(", ")
      : [card.venueName, card.publicAddress].filter(Boolean).join(", ");
  const lines = [
    clip(card.title, 110),
    ...(statusLine ? [clip(statusLine, 80)] : []),
    clip(`${dateLabel}, ${timeLabel}`, 80),
    maghrib ? `Iftar about ${maghrib}, confirm with host` : "Iftar time not listed, confirm with host",
    clip(`Venue: ${venue}`, 140),
    clip(`Who is welcome: ${card.whoIsWelcome.map((key) => welcomeLabels[key] ?? key).join(", ") || "Ask the host"}`, 100),
    ...(card.helpNeeded?.trim() ? [clip(`Help needed: ${card.helpNeeded.trim()}`, 110)] : []),
  ];
  const cardLine = `Card: ${link}`;
  const maxBodyLength = 700 - cardLine.length - 1;
  let body = lines.join("\n");
  if (body.length > maxBodyLength) {
    const excess = body.length - maxBodyLength;
    const helpIndex = lines.length - 1;
    if (helpIndex >= 0 && lines[helpIndex].startsWith("Help needed:")) {
      lines[helpIndex] = clip(lines[helpIndex], Math.max("Help needed:".length + 1, lines[helpIndex].length - excess));
    }
    body = lines.join("\n");
    if (body.length > maxBodyLength) {
      const venueIndex = lines.findIndex((line) => line.startsWith("Venue:"));
      if (venueIndex >= 0) lines[venueIndex] = clip(lines[venueIndex], Math.max("Venue:".length + 1, lines[venueIndex].length - (body.length - maxBodyLength)));
      body = lines.join("\n");
    }
  }
  return `${body}\n${cardLine}`;
}
