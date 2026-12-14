const DEFAULT_DESCRIPTION =
  "How Ramadan is kept, past and present, across 1,000+ sourced records from nearly 100 countries, and where to join in near you.";
const DEFAULT_IMAGE_PATH = "/og/default.jpg?v=1";
const MAX_SHARE_IMAGE_BYTES = 600 * 1024;

const STREET_ADDRESS_PATTERN =
  /\b\d{1,6}\s+(?:[A-Za-z0-9.'#-]+\s+){0,6}(?:street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|lane|ln|court|ct|circle|cir|way|place|pl|parkway|pkwy|terrace|ter|trail|trl|highway|hwy)\b\.?(?:\s+(?:north|south|east|west|n|s|e|w|ne|nw|se|sw))?(?:\s+(?:apt|apartment|unit|suite|ste|#)\s*[A-Za-z0-9-]+)?/gi;

function cleanText(value, limit = 300) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(STREET_ADDRESS_PATTERN, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const escapes = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return escapes[character];
  });
}

function safeOrigin(headers) {
  const forwardedHost = headers["x-forwarded-host"];
  const rawHost = String(forwardedHost || headers.host || "")
    .split(",")[0]
    .trim();
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/i.test(rawHost)) {
    return "https://localhost";
  }
  return `https://${rawHost}`;
}

function formatCardDescription(card) {
  const startsAt = new Date(card.startsAt);
  if (Number.isNaN(startsAt.getTime())) return "";

  let timezone = card.timezone || "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    timezone = "UTC";
  }

  const dayAndDate = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: timezone,
  }).format(startsAt);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
    timeZoneName: "short",
  }).format(startsAt);
  const area = [card.city, card.region].map((part) => cleanText(part, 40)).filter(Boolean).join(", ");
  return [dayAndDate, time, area].filter(Boolean).join(", ").slice(0, 80);
}

async function isShareImageUnderLimit(apiOrigin, slug) {
  const imageUrl = `${apiOrigin}/api/cards/${encodeURIComponent(slug)}/image?format=og`;
  try {
    const response = await fetch(imageUrl, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok || !response.body) return false;

    const declaredSize = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredSize) && declaredSize >= MAX_SHARE_IMAGE_BYTES) {
      await response.body.cancel();
      return false;
    }

    const reader = response.body.getReader();
    let byteLength = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) return byteLength < MAX_SHARE_IMAGE_BYTES;
      byteLength += value.byteLength;
      if (byteLength >= MAX_SHARE_IMAGE_BYTES) {
        await reader.cancel();
        return false;
      }
    }
  } catch {
    return false;
  }
}

function metaTags({ title, description, canonical, image, imageAlt }) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeCanonical = escapeHtml(canonical);
  const safeImage = escapeHtml(image);
  const safeImageAlt = escapeHtml(imageAlt);
  return [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDescription}">`,
    `<link rel="canonical" href="${safeCanonical}">`,
    `<meta property="og:title" content="${safeTitle}">`,
    `<meta property="og:description" content="${safeDescription}">`,
    `<meta property="og:url" content="${safeCanonical}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Ramadan Map">`,
    `<meta property="og:image" content="${safeImage}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${safeImageAlt}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${safeTitle}">`,
    `<meta name="twitter:description" content="${safeDescription}">`,
    `<meta name="twitter:image" content="${safeImage}">`,
    `<meta name="twitter:image:alt" content="${safeImageAlt}">`,
  ].join("\n    ");
}

export function replaceHeadMetadata(html, tags) {
  const withoutPreviousTags = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+[^>]*(?:property|name)=["'](?:og:[^"']+|twitter:[^"']+|description)["'][^>]*>\s*/gi, "")
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, "");
  // A function replacer: a "$" in a card title (a price, say) must not be read as a replacement pattern.
  return withoutPreviousTags.replace(/<head([^>]*)>/i, (_match, attrs) => `<head${attrs}>\n    ${tags}\n`);
}

export async function renderRequestHtml({
  html,
  pathname,
  headers,
  apiOrigin = process.env.RAMADAN_API_ORIGIN || "http://127.0.0.1:8080",
}) {
  let cleanPathname = "/";
  try {
    cleanPathname = new URL(pathname || "/", "https://american-ramadan.invalid").pathname;
  } catch {
    cleanPathname = "/";
  }
  const origin = safeOrigin(headers);
  const canonical = new URL(cleanPathname, origin).toString();
  const defaultImage = new URL(DEFAULT_IMAGE_PATH, origin).toString();
  const cardMatch = cleanPathname.match(/^\/ramadan\/c\/([^/]+)\/?$/);

  if (!cardMatch) {
    const tags = metaTags({
      title: "Ramadan Map",
      description: DEFAULT_DESCRIPTION,
      canonical,
      image: defaultImage,
      imageAlt: "Ramadan Map Welcome Card",
    });
    return replaceHeadMetadata(html, tags);
  }

  const slug = decodeURIComponent(cardMatch[1]);
  let card;
  try {
    const response = await fetch(`${apiOrigin}/api/cards/${encodeURIComponent(slug)}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) card = await response.json();
  } catch {
    card = undefined;
  }

  if (!card || typeof card !== "object") {
    const tags = metaTags({
      title: "Welcome Card",
      description: DEFAULT_DESCRIPTION,
      canonical,
      image: defaultImage,
      imageAlt: "Ramadan Map Welcome Card",
    });
    return replaceHeadMetadata(html, tags);
  }

  const title = cleanText(card.title, 180) || "Welcome Card";
  const description = formatCardDescription(card) || DEFAULT_DESCRIPTION.slice(0, 80);
  const useShareImage = await isShareImageUnderLimit(apiOrigin, slug);
  const image = useShareImage
    ? new URL(`/api/cards/${encodeURIComponent(slug)}/image?format=og`, origin).toString()
    : defaultImage;
  const tags = metaTags({
    title,
    description,
    canonical,
    image,
    imageAlt: `Welcome Card for ${title}`,
  });
  return replaceHeadMetadata(html, tags);
}
