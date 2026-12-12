import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import {
  db,
  cardsTable,
  cardEventsTable,
  firstTimeGuidesTable,
  invitesTable,
  requestsTable,
} from "@workspace/db";
import { CreateInviteBody, CreatePlaceRequestBody } from "@workspace/api-zod";
import { generateToken } from "../lib/auth";
import { canAttend } from "../lib/trust";
import { serializeCard } from "../lib/card-serializer";
import { interactionRateLimiter } from "../lib/rate-limit";
import { isUuid } from "../lib/input-guards";
import { dateInTimeZone } from "../lib/local-date";

const router: IRouter = Router();

router.post("/cards/:id/invites", interactionRateLimiter, async (req, res) => {
  const parsed = CreateInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter your first name." });
    return;
  }

  const [card] = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.id, isUuid(req.params.id) ? req.params.id : "00000000-0000-4000-8000-000000000000"))
    .limit(1);

  if (!card || card.status !== "published") {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  if (!canAttend(card)) {
    res.status(410).json({ error: "This gathering is over. Invitations are closed." });
    return;
  }

  // Choose default guide based on gathering type
  const defaultGuide =
    card.gatheringType === "open_iftar" || (card.whoIsWelcome ?? []).includes("everyone")
      ? "first-iftar-any-faith"
      : "going-on-your-own";

  const guideSlug = parsed.data.guideSlug || defaultGuide;
  const eventEnd = card.endsAt
    ? new Date(card.endsAt)
    : new Date(new Date(card.startsAt).getTime() + 4 * 60 * 60 * 1000);
  // Expire 24 hours after the event ends
  const expiresAt = new Date(eventEnd.getTime() + 24 * 60 * 60 * 1000);
  const token = generateToken(9);

  const [invite] = await db
    .insert(invitesTable)
    .values({
      token,
      cardId: card.id,
      senderFirstName: parsed.data.senderFirstName.trim(),
      note: parsed.data.note?.trim() || null,
      guideSlug,
      expiresAt,
    })
    .returning();

  // Increment aggregate invite_created counter (demo cards are not counted)
  if (!card.isDemo) {
    const today = dateInTimeZone(new Date(), card.timezone);
    await db
      .insert(cardEventsTable)
      .values({
        cardId: card.id,
        eventType: "invite_created",
        eventDate: today,
        count: 1,
      })
      .onConflictDoUpdate({
        target: [cardEventsTable.cardId, cardEventsTable.eventType, cardEventsTable.eventDate],
        set: { count: sql`${cardEventsTable.count} + 1` },
      });
  }

  res.status(201).json({
    token: invite.token,
    cardId: invite.cardId,
    senderFirstName: invite.senderFirstName,
    note: invite.note,
    guideSlug: invite.guideSlug,
    expiresAt: new Date(invite.expiresAt).toISOString(),
    sharePath: `/ramadan/invite/${invite.token}`,
  });
});

router.get("/invites/:token", async (req, res) => {
  const [invite] = await db
    .select()
    .from(invitesTable)
    .where(eq(invitesTable.token, req.params.token))
    .limit(1);

  if (!invite) {
    res.status(404).json({ error: "Invite not found." });
    return;
  }

  if (new Date(invite.expiresAt).getTime() < Date.now()) {
    res.status(410).json({ error: "This personal invite has expired after the gathering." });
    return;
  }

  const [card] = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.id, invite.cardId))
    .limit(1);

  if (!card) {
    res.status(404).json({ error: "Associated Welcome Card no longer exists." });
    return;
  }

  // Only show guide publicly if approved by admin
  const [guideRow] = await db
    .select()
    .from(firstTimeGuidesTable)
    .where(
      and(
        eq(firstTimeGuidesTable.slug, invite.guideSlug),
        eq(firstTimeGuidesTable.status, "approved"),
      ),
    )
    .limit(1);

  const serializedCard = await serializeCard(card, { includeIftar: true });

  res.json({
    invite: {
      token: invite.token,
      cardId: invite.cardId,
      senderFirstName: invite.senderFirstName,
      note: invite.note,
      guideSlug: invite.guideSlug,
      expiresAt: new Date(invite.expiresAt).toISOString(),
      sharePath: `/ramadan/invite/${invite.token}`,
    },
    card: serializedCard,
    guide: guideRow
      ? {
          slug: guideRow.slug,
          title: guideRow.title,
          summary: guideRow.summary,
          bodyMarkdown: guideRow.bodyMarkdown,
          status: guideRow.status as "editor_review_pending" | "approved",
          approvedAt: guideRow.approvedAt ? new Date(guideRow.approvedAt).toISOString() : null,
          updatedAt: new Date(guideRow.updatedAt).toISOString(),
        }
      : null,
  });
});

router.post("/cards/:id/requests", interactionRateLimiter, async (req, res) => {
  const parsed = CreatePlaceRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please fill in your name, contact info, and acknowledge the data deletion notice." });
    return;
  }

  if (!parsed.data.purposeAcknowledged) {
    res.status(400).json({ error: "Please acknowledge how your contact info will be used and deleted after the event." });
    return;
  }

  const [card] = await db
    .select()
    .from(cardsTable)
    .where(eq(cardsTable.id, isUuid(req.params.id) ? req.params.id : "00000000-0000-4000-8000-000000000000"))
    .limit(1);

  if (!card) {
    res.status(404).json({ error: "Welcome Card not found." });
    return;
  }

  if (!canAttend(card)) {
    res.status(400).json({ error: "This card is not taking place requests." });
    return;
  }

  if (card.isDemo) {
    res.status(400).json({ error: "This is a demo card. It does not take place requests." });
    return;
  }

  if (!card.requestsEnabled) {
    res.status(400).json({ error: "This host has not enabled place requests on this card." });
    return;
  }

  // Idempotent check
  const [existing] = await db
    .select()
    .from(requestsTable)
    .where(
      and(
        eq(requestsTable.cardId, card.id),
        eq(requestsTable.idempotencyKey, parsed.data.idempotencyKey),
      ),
    )
    .limit(1);

  if (existing) {
    res.status(201).json({
      id: existing.id,
      cardId: existing.cardId,
      receiptToken: existing.receiptToken,
      status: existing.status,
      deleteAfter: new Date(existing.deleteAfter).toISOString(),
      createdAt: new Date(existing.createdAt).toISOString(),
    });
    return;
  }

  const eventEnd = card.endsAt
    ? new Date(card.endsAt)
    : new Date(new Date(card.startsAt).getTime() + 4 * 60 * 60 * 1000);
  const deleteAfter = new Date(eventEnd.getTime() + 72 * 60 * 60 * 1000);
  const receiptToken = generateToken(16);

  const [created] = await db
    .insert(requestsTable)
    .values({
      cardId: card.id,
      idempotencyKey: parsed.data.idempotencyKey,
      receiptToken,
      guestName: parsed.data.guestName.trim(),
      contactValue: parsed.data.contactValue.trim(),
      partySize: parsed.data.partySize ?? 1,
      note: parsed.data.note?.trim() || null,
      status: "submitted",
      purposeAcknowledgedAt: new Date(),
      deleteAfter,
    })
    .returning();

  res.status(201).json({
    id: created.id,
    cardId: created.cardId,
    receiptToken: created.receiptToken,
    status: created.status,
    deleteAfter: new Date(created.deleteAfter).toISOString(),
    createdAt: new Date(created.createdAt).toISOString(),
  });
});

router.get("/requests/:receiptToken/status", async (req, res) => {
  const [row] = await db
    .select()
    .from(requestsTable)
    .where(eq(requestsTable.receiptToken, req.params.receiptToken))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Request receipt not found." });
    return;
  }

  res.json({
    id: row.id,
    cardId: row.cardId,
    receiptToken: row.receiptToken,
    status: row.status,
    deleteAfter: new Date(row.deleteAfter).toISOString(),
    createdAt: new Date(row.createdAt).toISOString(),
  });
});

export default router;
