import { logger } from "./logger";

const MAX_CONCURRENT = 3;
let activeRequests = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (activeRequests < MAX_CONCURRENT) {
    activeRequests += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      activeRequests += 1;
      resolve();
    });
  });
}

function releaseSlot(): void {
  activeRequests = Math.max(0, activeRequests - 1);
  const next = waitQueue.shift();
  if (next) next();
}

export function getWikimediaUserAgent(): string {
  const publicAppUrl = (process.env.PUBLIC_APP_URL || "https://Ramadanmap.replit.app").trim();
  const contactEmail = (process.env.CONTACT_EMAIL || "").trim();
  if (!contactEmail) {
    throw new Error("CONTACT_EMAIL secret is required for Wikimedia requests.");
  }
  return `AmericanRamadan/0.1 (${publicAppUrl}; ${contactEmail}) node/${process.versions.node}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function parseRetryAfterMs(headerVal: string | null): number | null {
  if (!headerVal) return null;
  const seconds = Number(headerVal);
  if (!Number.isNaN(seconds) && seconds >= 0) {
    return Math.max(1000, seconds * 1000);
  }
  const dateMs = Date.parse(headerVal);
  if (!Number.isNaN(dateMs)) {
    return Math.max(1000, dateMs - Date.now());
  }
  return null;
}

export interface WikimediaFetchOptions {
  accept?: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
  minBackoffMs?: number;
}

export async function wikimediaFetch(
  url: string,
  options: WikimediaFetchOptions = {},
): Promise<Response> {
  const userAgent = getWikimediaUserAgent();
  const timeoutMs = options.timeoutMs ?? 60000;
  const maxRetries = options.maxRetries ?? 3;
  const fetchFn = options.fetchImpl ?? fetch;
  const minBackoffMs = options.minBackoffMs ?? 5000;

  await acquireSlot();
  try {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      // Log host + path without raw coordinates
      const safeUrl = url.replace(/gscoord=[^&]+/gi, "gscoord=REDACTED");
      logger.info({ url: safeUrl, userAgent, attempt }, "Outbound Wikimedia request");

      const res = await fetchFn(url, {
        headers: {
          "User-Agent": userAgent,
          Accept: options.accept ?? "application/json",
          "Accept-Encoding": "gzip",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.status === 429 || res.status === 503 || res.status === 504) {
        if (attempt === maxRetries) {
          return res;
        }
        const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
        const backoffMs = retryAfterMs ?? minBackoffMs * Math.pow(2, attempt);
        logger.warn(
          { status: res.status, backoffMs, attempt, url: safeUrl },
          "Wikimedia rate limit or gateway timeout; backing off",
        );
        await sleep(backoffMs);
        continue;
      }

      return res;
    }

    throw new Error("Wikimedia fetch exhausted retries");
  } finally {
    releaseSlot();
  }
}
