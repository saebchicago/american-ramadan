/**
 * Playwright 390px mobile smoke test:
 * Make a Welcome Card -> View Card -> Find by ZIP (60602).
 *
 * Usage:
 *   BASE_URL=http://localhost:80 npx playwright test scripts/src/smoke-mobile-390px.ts
 * or run with tsx when playwright is installed.
 */
export const SMOKE_VIEWPORT = { width: 390, height: 844 };

async function run() {
  const baseUrl = (process.env.BASE_URL || "http://localhost:80").replace(/\/$/, "");
  // Dynamic import so workspace typecheck does not require playwright as a build dependency
  const pwModule = "playwright";
  const pw = (await import(pwModule)) as {
    chromium: {
      launch: () => Promise<{
        newContext: (opts: { viewport: { width: number; height: number } }) => Promise<{
          newPage: () => Promise<{
            goto: (url: string) => Promise<unknown>;
            fill: (sel: string, val: string) => Promise<void>;
            click: (sel: string) => Promise<void>;
            waitForSelector: (sel: string) => Promise<unknown>;
            textContent: (sel: string) => Promise<string | null>;
          }>;
        }>;
        close: () => Promise<void>;
      }>;
    };
  };

  const browser = await pw.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: SMOKE_VIEWPORT });
    const page = await context.newPage();

    // 1. Open Card Maker at 390px and draft a card using a neutral template
    await page.goto(`${baseUrl}/ramadan/create`);
    await page.waitForSelector('[data-testid="button-template-civic_interfaith_open_iftar"]');
    await page.click('[data-testid="button-template-civic_interfaith_open_iftar"]');
    await page.fill('[data-testid="input-title"]', "Playwright Smoke Iftar");
    await page.fill('[data-testid="input-hostOrganization"]', "Smoke Test Community");
    await page.fill('[data-testid="input-startsAt"]', "2027-02-20T17:00");
    await page.fill('[data-testid="input-venueName"]', "Civic Room 200");
    await page.fill('[data-testid="input-publicAddress"]', "100 Civic Plaza, Chicago, IL 60602");

    // 2. Sign in with demo host credentials and publish
    await page.click('[data-testid="button-publish"]');
    await page.waitForSelector('[data-testid="input-email"]');
    await page.fill('[data-testid="input-email"]', "host@cedarbridge-demo.example");
    await page.fill('[data-testid="input-password"]', "BuildGood2027!");
    await page.click('[data-testid="button-submit-auth"]');
    await page.waitForSelector('[data-testid="text-card-title"]');

    // 3. Find by ZIP 60602 at 390px
    await page.goto(`${baseUrl}/ramadan/find`);
    await page.fill('[data-testid="input-search"]', "60602");
    await page.click('[data-testid="button-search"]');
    await page.waitForSelector('[data-testid="text-result-count"]');
    const resultText = await page.textContent('[data-testid="text-result-count"]');
    console.log("390px smoke test passed. Find count:", resultText);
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
