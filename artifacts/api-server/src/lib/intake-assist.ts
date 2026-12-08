// Feature-flagged Intake Assist (ENABLE_INTAKE_ASSIST=true).
// Deterministic text parser that proposes candidate fields and explicitly lists
// every unknown field so a host must review and confirm before publishing.

export function isIntakeAssistEnabled(): boolean {
  return process.env.ENABLE_INTAKE_ASSIST === "true";
}

export function parseFlyerText(rawText: string): {
  proposed: Record<string, unknown>;
  unknowns: string[];
} {
  const proposed: Record<string, unknown> = {};
  const unknowns: string[] = [];
  const lower = rawText.toLowerCase();
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines[0] && lines[0].length <= 120) {
    proposed.title = lines[0];
  } else {
    unknowns.push("title");
  }

  // Gathering type inference
  if (lower.includes("open iftar") || lower.includes("interfaith") || lower.includes("all faiths")) {
    proposed.gatheringType = "open_iftar";
  } else if (lower.includes("new muslim") || lower.includes("convert") || lower.includes("revert")) {
    proposed.gatheringType = "new_muslim_iftar";
  } else if (lower.includes("campus") || lower.includes("msa") || lower.includes("university")) {
    proposed.gatheringType = "campus_iftar";
  } else if (lower.includes("taraweeh")) {
    proposed.gatheringType = "taraweeh";
  } else if (lower.includes("eid")) {
    proposed.gatheringType = "eid_celebration";
  } else if (lower.includes("jumu") || lower.includes("friday prayer")) {
    proposed.gatheringType = "jumuah_welcome";
  } else if (lower.includes("iftar")) {
    proposed.gatheringType = "community_iftar";
  } else {
    unknowns.push("gatheringType");
  }

  // Cost inference
  if (lower.includes("free") || lower.includes("no cost") || lower.includes("no charge")) {
    proposed.costType = "free";
  } else if (lower.includes("donation")) {
    proposed.costType = "suggested_donation";
  } else if (lower.includes("ticket") || /\$\d+/.test(rawText)) {
    proposed.costType = "ticketed";
  } else {
    unknowns.push("costType");
  }

  // Registration URL
  const urlMatch = rawText.match(/https?:\/\/[^\s)]+/i);
  if (urlMatch) {
    proposed.registrationType = "required_link";
    proposed.registrationUrl = urlMatch[0];
  } else if (lower.includes("no registration") || lower.includes("walk-ins welcome") || lower.includes("no rsvp")) {
    proposed.registrationType = "none";
  } else {
    unknowns.push("registrationType");
  }

  // Who is welcome
  const welcome: string[] = [];
  if (lower.includes("all faiths") || lower.includes("everyone") || lower.includes("open to all") || lower.includes("neighbors")) {
    welcome.push("everyone");
  }
  if (lower.includes("new muslim") || lower.includes("newcomer") || lower.includes("first-timer")) {
    welcome.push("newcomers");
  }
  if (lower.includes("student") || lower.includes("campus")) {
    welcome.push("students");
  }
  if (lower.includes("women") || lower.includes("sisters")) {
    welcome.push("women");
  }
  if (lower.includes("families") || lower.includes("family")) {
    welcome.push("families");
  }
  if (welcome.length > 0) {
    proposed.whoIsWelcome = welcome;
  } else {
    unknowns.push("whoIsWelcome");
  }

  // Always flag fields that cannot be reliably inferred without host confirmation
  const alwaysVerify = [
    "hostOrganization",
    "startsAt",
    "timezone",
    "venueName",
    "publicAddress",
    "arrivalNote",
    "entranceNote",
    "comingAloneNote",
    "welcomeContactRole",
    "childrenPolicy",
    "accessibilityStepFree",
    "accessibilityRestroom",
    "accessibilitySeating",
    "foodDietaryNote",
    "parkingTransitNote",
  ];
  for (const field of alwaysVerify) {
    if (!(field in proposed)) {
      unknowns.push(field);
    }
  }

  return { proposed, unknowns };
}
