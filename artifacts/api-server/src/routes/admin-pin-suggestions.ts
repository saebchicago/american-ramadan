import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, pinSuggestionsTable } from "@workspace/db";
import { requireAdmin } from "../lib/admin";

const router: IRouter = Router();

const STATUSES = ["pending", "kept", "dropped"] as const;
type Status = (typeof STATUSES)[number];
const isStatus = (v: unknown): v is Status => typeof v === "string" && (STATUSES as readonly string[]).includes(v);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.get("/admin/pin-suggestions", async (req, res) => {
  if (!(await requireAdmin(req, res))) return;
  const raw = req.query.status;
  if (raw !== undefined && !isStatus(raw)) {
    res.status(400).json({ error: "Status must be pending, kept, or dropped." });
    return;
  }
  const status: Status = raw ?? "pending";
  const rows = await db
    .select()
    .from(pinSuggestionsTable)
    .where(eq(pinSuggestionsTable.status, status))
    .orderBy(desc(pinSuggestionsTable.createdAt))
    .limit(200);
  res.setHeader("Cache-Control", "no-store");
  res.json({ items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) });
});

router.patch("/admin/pin-suggestions/:id", async (req, res) => {
  if (!(await requireAdmin(req, res))) return;
  const id = String(req.params.id);
  const status = req.body?.status;
  if (!UUID_RE.test(id) || !isStatus(status)) {
    res.status(400).json({ error: "Status must be pending, kept, or dropped." });
    return;
  }
  const [row] = await db
    .update(pinSuggestionsTable)
    .set({ status })
    .where(eq(pinSuggestionsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Not found." });
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  res.json({ ...row, createdAt: row.createdAt.toISOString() });
});

export default router;
