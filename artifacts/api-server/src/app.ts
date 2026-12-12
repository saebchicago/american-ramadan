import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { WELCOME_CARD_JSON_SCHEMA } from "./lib/welcome-card-schema";

const app: Express = express();

// One reverse proxy sits in front of the app in production. Trusting it gives each visitor their own
// address for rate limits; without it every request shares the proxy's address and one shared limit.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          // No query strings, and no request receipt tokens: a receipt token opens a guest's request status.
          url: req.url?.split("?")[0]?.replace(/(\/requests\/)[^/]+/, "$1[redacted]").replace(/(\/invites\/)[^/]+/, "$1[redacted]"),
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// The public read API stays open to other sites, but only this site's own pages may send the session cookie.
app.use(
  cors((req, cb) => {
    const origin = req.headers.origin;
    let sameSite = false;
    try {
      sameSite = !!origin && new URL(origin).host === req.headers.host;
    } catch {
      sameSite = false;
    }
    cb(null, { origin: true, credentials: sameSite });
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve country-neutral JSON Schema at /ramadan/welcome-card.schema.json as well
app.get("/ramadan/welcome-card.schema.json", (_req, res) => {
  res.setHeader("Content-Type", "application/schema+json; charset=utf-8");
  res.json(WELCOME_CARD_JSON_SCHEMA);
});

// Last resort: a plain JSON error with no stack trace, whatever the environment.
app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status = (err as { status?: number })?.status;
  const code = (err as { code?: string })?.code;
  // 22P02: a malformed id reached the database. Treat it as not found.
  if (code === "22P02") {
    res.status(404).json({ error: "Not found." });
    return;
  }
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: "Invalid request." });
    return;
  }
  req.log?.error({ err }, "Unhandled error");
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

export default app;
