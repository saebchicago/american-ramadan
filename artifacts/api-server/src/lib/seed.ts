import { eq } from "drizzle-orm";
import {
  db,
  hostsTable,
  hostUsersTable,
  cardsTable,
  firstTimeGuidesTable,
} from "@workspace/db";
import { hashPassword } from "./auth";
import { logger } from "./logger";

export const DEMO_HOST_EMAIL = "host@cedarbridge-demo.example";
export const DEMO_HOST_PASSWORD = "BuildGood2027!";

export async function runSeed(): Promise<void> {
  // 1. Seed one fictional host account (obviously fictional name, is_demo=true)
  let [demoHost] = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.slug, "cedar-bridge-community-center-sample"))
    .limit(1);

  if (!demoHost) {
    [demoHost] = await db
      .insert(hostsTable)
      .values({
        name: "Cedar Bridge Community Center (Sample)",
        slug: "cedar-bridge-community-center-sample",
        organizationType: "community_center",
        websiteUrl: "https://example.org/cedar-bridge-sample",
        publicContactChannel: "welcome@cedarbridge-demo.example",
        country: "US",
        region: "MI",
        locale: "en-US",
        timezone: "America/Detroit",
        isDemo: true,
      })
      .returning();
  }

  const [existingUser] = await db
    .select()
    .from(hostUsersTable)
    .where(eq(hostUsersTable.email, DEMO_HOST_EMAIL))
    .limit(1);

  if (!existingUser) {
    const passwordHash = await hashPassword(DEMO_HOST_PASSWORD);
    await db.insert(hostUsersTable).values({
      hostId: demoHost.id,
      email: DEMO_HOST_EMAIL,
      passwordHash,
      role: "host",
      isDemo: true,
    });
  } else if (existingUser.role !== "host") {
    await db
      .update(hostUsersTable)
      .set({ role: "host", hostId: demoHost.id, isDemo: true })
      .where(eq(hostUsersTable.id, existingUser.id));
  }

  // Provision admin user from ADMIN_EMAIL and ADMIN_PASSWORD env secrets if set (never displayed anywhere)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPassword) {
    const [existingAdmin] = await db
      .select()
      .from(hostUsersTable)
      .where(eq(hostUsersTable.email, adminEmail))
      .limit(1);

    const passwordHash = await hashPassword(adminPassword);
    if (!existingAdmin) {
      await db.insert(hostUsersTable).values({
        hostId: demoHost.id,
        email: adminEmail,
        passwordHash,
        role: "admin",
        isDemo: false,
      });
    } else {
      await db
        .update(hostUsersTable)
        .set({ role: "admin", passwordHash })
        .where(eq(hostUsersTable.id, existingAdmin.id));
    }
    logger.info("Admin account synced from environment secrets");
  }

  // On every server start, reset the demo host's cards to the seed so edits by visitors do not persist
  await db.delete(cardsTable).where(eq(cardsTable.hostId, demoHost.id));

  // 2. Seed three fictional sample cards across gathering types (is_demo=true)
  const now = new Date();
  const sampleCards = [
    {
      slug: "sample-cedar-bridge-open-neighbor-iftar",
      gatheringType: "open_iftar",
      title: "Cedar Bridge Open Neighbor Iftar (Sample)",
      hostOrganization: "Cedar Bridge Community Center (Sample)",
      startsAt: new Date("2027-02-12T22:30:00Z"), // 5:30 PM EST in Dearborn, MI
      endsAt: new Date("2027-02-13T01:00:00Z"),
      timezone: "America/Detroit",
      recurrenceOption: "weekly",
      venueName: "Cedar Bridge Hall (Fictional Sample Venue)",
      publicAddress: "100 Sample Civic Way, Dearborn, MI 48126",
      city: "Dearborn",
      region: "MI",
      postalCode: "48126",
      country: "US",
      locale: "en-US",
      lat: 42.3338,
      lon: -83.1763,
      whoIsWelcome: ["everyone", "newcomers", "families"],
      registrationType: "request_a_place",
      registrationUrl: null,
      requestsEnabled: true,
      costType: "free",
      costNote: "Free community meal; nothing to bring.",
      arrivalNote: "Arrive 20 minutes before sunset so you can settle in before dates and water are served.",
      entranceNote: "Enter through the East Courtyard doors; volunteers in green lanyards stand just inside.",
      comingAloneNote: "Many guests come on their own. Ask at the welcome table for a seat at the host table.",
      welcomeContactRole: "First-Timer Welcome Desk Volunteer",
      dressNote: "Casual modest attire is comfortable. Headscarves are not required in the dining hall.",
      childrenPolicy: "welcome",
      accessibilityStepFree: "confirmed",
      accessibilityRestroom: "confirmed",
      accessibilitySeating: "confirmed",
      foodDietaryNote: "Halal buffet with clearly labeled vegetarian and gluten-free trays.",
      languages: ["English", "Arabic", "Spanish"],
      parkingTransitNote: "Free surface lot behind the hall; SMART bus stop 1 block north.",
      publicContactChannel: "welcome@cedarbridge-demo.example",
      status: "published",
      isDemo: true,
      confirmedAt: now,
    },
    {
      slug: "sample-maple-creek-newcomer-iftar",
      gatheringType: "new_muslim_iftar",
      title: "Maple Creek Newcomer & Student Iftar (Sample)",
      hostOrganization: "Maple Creek Student Fellowship (Sample)",
      startsAt: new Date("2027-02-14T22:45:00Z"),
      endsAt: new Date("2027-02-15T01:15:00Z"),
      timezone: "America/Detroit",
      recurrenceOption: "every_friday_ramadan",
      venueName: "Maple Creek Commons Room 204 (Fictional Sample Venue)",
      publicAddress: "250 Sample Campus Plaza, Ann Arbor, MI 48104",
      city: "Ann Arbor",
      region: "MI",
      postalCode: "48104",
      country: "US",
      locale: "en-US",
      lat: 42.2757,
      lon: -83.7393,
      whoIsWelcome: ["newcomers", "students", "muslims"],
      registrationType: "none",
      registrationUrl: null,
      requestsEnabled: false,
      costType: "free",
      costNote: "Free for students and newcomers.",
      arrivalNote: "Doors open 30 minutes before Maghrib. Quiet prayer space opens right after dates and water.",
      entranceNote: "Take the main elevator to the 2nd floor and follow the paper Welcome Card signs.",
      comingAloneNote: "Built for people attending alone. Small-group introductions happen before dinner.",
      welcomeContactRole: "Student Hospitality Coordinator",
      dressNote: "Come as you are from class or work.",
      childrenPolicy: "not_specified",
      accessibilityStepFree: "confirmed",
      accessibilityRestroom: "confirmed",
      accessibilitySeating: "confirmed",
      foodDietaryNote: "Halal warm bowls with vegan option.",
      languages: ["English", "Urdu"],
      parkingTransitNote: "Campus bus route drops at the plaza; metered street parking nearby.",
      publicContactChannel: "hello@maplecreek-demo.example",
      status: "published",
      isDemo: true,
      confirmedAt: now,
    },
    {
      slug: "sample-oak-hollow-friday-dinner",
      gatheringType: "community_dinner_class",
      title: "Oak Hollow Friday Community Dinner (Sample)",
      hostOrganization: "Oak Hollow Neighborhood Mosque (Sample)",
      startsAt: new Date("2026-12-18T23:00:00Z"), // Usable before Ramadan too
      endsAt: new Date("2026-12-19T01:00:00Z"),
      timezone: "America/Detroit",
      recurrenceOption: "weekly",
      venueName: "Oak Hollow Fellowship Hall (Fictional Sample Venue)",
      publicAddress: "410 Sample Woodward Ave, Detroit, MI 48201",
      city: "Detroit",
      region: "MI",
      postalCode: "48201",
      country: "US",
      locale: "en-US",
      lat: 42.3469,
      lon: -83.0596,
      whoIsWelcome: ["everyone", "families", "newcomers"],
      registrationType: "required_link",
      registrationUrl: "https://example.org/oak-hollow-rsvp-sample",
      requestsEnabled: false,
      costType: "suggested_donation",
      costNote: "$5 suggested donation; no one is turned away.",
      arrivalNote: "Arrive anytime between 6:00 PM and 6:30 PM; dinner is served at 6:30 PM.",
      entranceNote: "Use the side ramp entrance on the north side of the building.",
      comingAloneNote: "Tell the greeter at the door it is your first visit and they will walk you in.",
      welcomeContactRole: "Community Greeter Lead",
      dressNote: null,
      childrenPolicy: "childcare_provided",
      accessibilityStepFree: "confirmed",
      accessibilityRestroom: "not_yet_confirmed",
      accessibilitySeating: "confirmed",
      foodDietaryNote: "Halal family-style dinner; nut-free dessert table.",
      languages: ["English", "Arabic", "Bengali"],
      parkingTransitNote: "Gated lot across the street; QLINE stop two blocks away.",
      publicContactChannel: "info@oakhollow-demo.example",
      status: "published",
      isDemo: true,
      confirmedAt: now,
    },
  ];

  for (const card of sampleCards) {
    const [existing] = await db
      .select({ id: cardsTable.id })
      .from(cardsTable)
      .where(eq(cardsTable.slug, card.slug))
      .limit(1);

    if (!existing) {
      await db.insert(cardsTable).values({
        ...card,
        hostId: demoHost.id,
      });
    }
  }

  // 3. Seed the two First-Time Guides (marked "editor_review_pending" per spec;
  //    visible publicly only after an admin toggles approval).
  const guides = [
    {
      slug: "first-iftar-any-faith",
      title: "Your first iftar: a guide for guests of any faith",
      summary:
        "Practical, plain-language notes on arriving, what happens at sunset, where to sit, food, and how to say thanks.",
      bodyMarkdown: `## Before you arrive
Plan to arrive about 15 to 20 minutes before sunset (Maghrib). That gives you time to find parking, walk in without rushing, and greet the welcome contact listed on the Welcome Card.

## What happens at sunset
At sunset, people break the daytime fast together with a date and a sip of water. Many guests then step into the prayer space for a brief evening prayer (about 10 minutes). You are welcome to sit quietly, observe from the back, or stay in the dining area until dinner begins.

## Where to sit and what to wear
Most community iftars have open tables or floor seating with chairs along the wall. Comfortable, modest everyday clothing is always appropriate. Check the Welcome Card for any venue-specific notes, such as removing shoes in a prayer room.

## Food and sharing a meal
Iftar meals are usually served buffet-style or family-style after the brief sunset prayer. Halal food is standard, and many hosts label vegetarian or allergy-friendly options. You do not need to bring anything unless the Welcome Card says it is a potluck.

## How to say thanks
A simple "Thank you for having me" or "Ramadan Mubarak" (blessed Ramadan) is warmly appreciated. No special phrases are required.`,
      status: "editor_review_pending",
    },
    {
      slug: "going-on-your-own",
      title: "Going to a community iftar on your own",
      summary:
        "What to expect when you walk in solo, how to find the welcome contact, and easy ways to feel settled.",
      bodyMarkdown: `## Walking in solo is common
Students, travelers, new movers, and people whose families live far away attend community iftars alone every night of Ramadan. Hosts who publish a Welcome Card specifically want first-timers and solo guests to feel at ease.

## Start with the Welcome Card
Before you leave home, check three lines on the card: which entrance to use, the arrival time relative to sunset, and the Welcome Contact role (for example, "Welcome Desk Volunteer"). Saying "Hi, it is my first time here" to that person gives them an immediate way to help you settle in.

## The rhythm of the evening
1. Arrive 15 to 20 minutes before sunset and grab a seat near others.
2. Break the fast with dates and water at sunset.
3. Join the short Maghrib prayer if you wish, or wait comfortably in the hall.
4. Share dinner. You can stay for dessert and conversation or head home whenever you are ready.

## Easy ways to connect without pressure
Offering to help pass water bottles or clear a table is one of the easiest ways to meet people naturally. And if you prefer a quiet meal, that is completely welcome too.`,
      status: "editor_review_pending",
    },
  ];

  for (const guide of guides) {
    const [existing] = await db
      .select({ slug: firstTimeGuidesTable.slug })
      .from(firstTimeGuidesTable)
      .where(eq(firstTimeGuidesTable.slug, guide.slug))
      .limit(1);

    if (!existing) {
      await db.insert(firstTimeGuidesTable).values(guide);
    }
  }

  logger.info("Seed completed (fictional demo host, 3 sample cards, 2 pending guides)");
}
