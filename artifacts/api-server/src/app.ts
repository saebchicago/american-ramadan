import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { WELCOME_CARD_JSON_SCHEMA } from "./lib/welcome-card-schema";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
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
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve country-neutral JSON Schema at /ramadan/welcome-card.schema.json as well
app.get("/ramadan/welcome-card.schema.json", (_req, res) => {
  res.setHeader("Content-Type", "application/schema+json; charset=utf-8");
  res.json(WELCOME_CARD_JSON_SCHEMA);
});

export default app;
