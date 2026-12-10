import { Router, type IRouter } from "express";
import { db, pinSuggestionsTable } from "@workspace/db";
import { parsePinSuggestion } from "../lib/pin-suggestion";
import { interactionRateLimiter } from "../lib/rate-limit";

const router: IRouter = Router();

// Private review queue: write-only. Nothing here is ever returned to the public.
router.post("/pin-suggestions", interactionRateLimiter, async (req, res) => {
  const result = parsePinSuggestion(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  await db.insert(pinSuggestionsTable).values(result.values);
  res.status(201).json({ ok: true });
});

export default router;
