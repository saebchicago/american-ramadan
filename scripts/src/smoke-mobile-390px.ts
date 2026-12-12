/**
 * Playwright 390px mobile smoke test.
 *
 * WARNING: run this ONLY against a disposable local database (a local dev or
 * test server you can wipe). It signs in as the demo host and creates a demo
 * card. NEVER run it against production or any shared environment.
 *
 * Flow: sign in as the demo host and make a card -> confirm it shows the
 * Sample label -> confirm a normal Find search does not return it -> search
 * for London and open "World in Westminster Festival: Iftar" -> confirm its
 * registration link is https.
 *
 * Usage (BASE_URL is required, there is no default):
 *   BASE_URL=http://localhost:80 tsx scripts/src/smoke-mobile-390px.ts
 * Requires playwright to be installed locally.
 */
export const SMOKE_VIEWPORT = { width: 390, height: 844 };

interface SmokePage {
  goto: (url: string) => Promise<unknown>;
  fill: (sel: string, val: string) => Promise<void>;
  click: (sel: string) => Promise<void>;
  waitForSelector: (sel: string, opts?: { timeout?: number }) => Promise<unknown>;
  waitForLoadState: (state: "networkidle") => Promise<void>;
  waitForURL: (pattern: RegExp) => Promise<void>;
  url: () => string;
  textContent: (sel: string) => Promise<string | null>;
  getAttribute: (sel: string, name: string) => Promise<string | null>;
  locator: (sel: string) => { count: () => Promise<number> };
  setViewportSize: (size: { width: number; height: number }) => Promise<void>;
  evaluate: <T>(fn: () => T) => Promise<T>;
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Smoke assertion failed: ${message}`);
}

async function run() {
  const rawBase = process.env.BASE_URL;
  if (!rawBase) {
    throw new Error("BASE_URL is required. Point it at a disposable local server, never production.");
  }
  const baseUrl = rawBase.replace(/\/$/, "");
  // Dynamic import so workspace typecheck does not require playwright as a build dependency
  const pwModule = "playwright";
  const pw = (await import(pwModule)) as {
    chromium: {
      launch: () => Promise<{
        newContext: (opts: { viewport: { width: number; height: number } }) => Promise<{
          newPage: () => Promise<SmokePage>;
        }>;
        close: () => Promise<void>;
      }>;
    };
  };

  const title = `Playwright Smoke Iftar ${Date.now()}`;
  const browser = await pw.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: SMOKE_VIEWPORT });
    const page = await context.newPage();

    // 1. Open Card Maker at 390px and fill a card using a neutral template
    await page.goto(`${baseUrl}/ramadan/create`);
    await page.waitForSelector('[data-testid="button-template-civic_interfaith_open_iftar"]');
    await page.click('[data-testid="button-template-civic_interfaith_open_iftar"]');
    await page.fill('[data-testid="input-title"]', title);
    await page.fill('[data-testid="input-hostOrganization"]', "Smoke Test Community");
    await page.fill('[data-testid="input-startsAt"]', "2027-02-20T17:00");
    await page.fill('[data-testid="input-venueName"]', "Civic Room 200");
    await page.fill('[data-testid="input-publicAddress"]', "100 Civic Plaza, Chicago, IL 60602");

    // 2. Sign in with the demo host and publish
    await page.click('[data-testid="button-publish"]');
    await page.waitForSelector('[data-testid="input-email"]');
    await page.fill('[data-testid="input-email"]', "judge@ramadanmap-demo.example");
    await page.fill('[data-testid="input-password"]', "BuildGood2027!");
    await page.click('[data-testid="button-auth-submit"]');

    // Sign-in succeeded: the auth form goes away and the new card page loads
    await page.waitForSelector('[data-testid="text-card-title"]', { timeout: 20000 });
    check(
      (await page.locator('[data-testid="input-password"]').count()) === 0,
      "sign-in did not complete (auth form still visible)",
    );

    // A demo card was created and we landed on its page
    const match = /\/ramadan\/c\/([^/?#]+)/.exec(page.url());
    check(match, `expected to land on a card page, got ${page.url()}`);
    const slug = match[1];
    const cardTitle = await page.textContent('[data-testid="text-card-title"]');
    check(cardTitle?.includes(title), `card page title mismatch: ${cardTitle}`);

    // 3. The card shows the Sample label
    check(
      (await page.locator('[data-testid="band-sample-card"]').count()) > 0 ||
        (await page.locator('[data-testid="badge-sample"]').count()) > 0,
      "demo card does not show the Sample label",
    );

    // 4. A normal Find search does not return the demo card
    await page.goto(`${baseUrl}/ramadan/find`);
    await page.fill('[data-testid="input-search"]', "60602");
    await page.click('[data-testid="button-search"]');
    await page.waitForSelector('[data-testid="text-result-count"]');
    await page.waitForLoadState("networkidle");
    check(
      (await page.locator(`[data-testid="card-result-${slug}"]`).count()) === 0,
      "demo card appeared in a normal guest search",
    );

    // 5. London search returns the public record, and its page links out over https
    await page.goto(`${baseUrl}/ramadan/find`);
    await page.fill('[data-testid="input-search"]', "London");
    await page.click('[data-testid="button-search"]');
    await page.waitForSelector('[data-testid="text-result-count"]');
    await page.waitForLoadState("networkidle");
    const westminster = 'a[data-testid^="card-result-"]:has-text("World in Westminster Festival: Iftar")';
    await page.waitForSelector(westminster, { timeout: 20000 });
    await page.click(westminster);
    await page.waitForSelector('[data-testid="link-register"]', { timeout: 20000 });
    const href = await page.getAttribute('[data-testid="link-register"]', "href");
    check(href?.startsWith("https://"), `link-register href is not https: ${href}`);

    // 6. At 320px, no page is wider than the screen
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of ["/ramadan/create", "/judges", "/ramadan/find", "/ramadan/c/2027-gb-uow-world-in-westminster-iftar-marylebone"]) {
      await page.goto(`${baseUrl}${path}`);
      await page.waitForLoadState("networkidle");
      const width = await page.evaluate(() => (globalThis as unknown as { document: { documentElement: { scrollWidth: number } } }).document.documentElement.scrollWidth);
      check(width <= 320, `${path} is ${width}px wide at a 320px viewport`);
    }

    console.log("390px smoke test passed.");
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((err) => {
    console.error("390px smoke test failed:", err);
    process.exit(1);
  });
}
