import rateLimit, { type RateLimitRequestHandler } from "express-rate-limit";

export function createIpRateLimiter(options: {
  windowMs: number;
  limit: number;
  message: string;
}): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: options.message },
  });
}

export const authRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many sign-in attempts from this address. Please wait a few minutes and try again.",
});

export const cardCreateRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many cards created from this address. Please wait a few minutes and try again.",
});

export const interactionRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many requests from this address. Please wait a few minutes and try again.",
});

// Map panning fetches often; responses are also cached server-side per rounded view.
export const mapLayerRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  message: "Too many map requests from this address. Please wait a few minutes and try again.",
});

// Search and other public reads. Generous: a person browsing never reaches it.
export const publicReadRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: "Too many requests from this address. Please wait a few minutes and try again.",
});

// View, share and calendar counters.
export const eventRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  message: "Too many requests from this address. Please wait a few minutes and try again.",
});

// Share images are rendered on the server, and address lookups call an outside service.
export const heavyReadRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  message: "Too many requests from this address. Please wait a few minutes and try again.",
});

// Three open reports hide a card from search, so one address may not file three in an hour.
export const reportRateLimiter = createIpRateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 2,
  message: "Too many reports from this address. Please try again later.",
});
