import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { renderRequestHtml } from "./og-html.mjs";

const template = `<!doctype html><html><head><title>Ramadan Map</title><meta name="description" content="Default"><meta property="og:title" content="Old title"><meta name="twitter:card" content="summary"></head><body></body></html>`;

test("site metadata uses an absolute HTTPS image and removes query strings", async () => {
  const html = await renderRequestHtml({
    html: template,
    pathname: "/ramadan?utm_source=share",
    headers: { host: "american-ramadan.example" },
  });

  assert.match(html, /<meta property="og:site_name" content="Ramadan Map">/);
  assert.match(html, /<meta property="og:title" content="Ramadan Map">/);
  assert.match(html, /<meta property="og:image:alt" content="Ramadan Map Welcome Card">/);
  assert.match(html, /<meta property="og:description" content="How Ramadan is kept, past and present, across 1,000\+ sourced records from nearly 100 countries, and where to join in near you\.">/);
  assert.match(html, /content="https:\/\/american-ramadan\.example\/og\/default\.jpg\?v=1"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/american-ramadan\.example\/ramadan">/);
  assert.doesNotMatch(html, /utm_source/);
  assert.equal((html.match(/property="og:title"/g) || []).length, 1);
});

test("card metadata is escaped, address-free, short, and uses the existing small image", async (t) => {
  const api = http.createServer((req, res) => {
    if (req.url?.includes("/image?format=og")) {
      res.writeHead(200, { "content-type": "image/png", "content-length": "64" });
      res.end(Buffer.alloc(64));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        title: "Iftar at 123 Main Street",
        startsAt: "2027-02-13T03:00:00.000Z",
        timezone: "America/Los_Angeles",
        city: "Los Angeles",
        region: "CA",
        venueType: "private_home",
        publicAddress: "123 Main Street, Los Angeles, CA",
      }),
    );
  });
  await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
  t.after(() => api.close());
  const address = api.address();
  assert.ok(address && typeof address === "object");

  const html = await renderRequestHtml({
    html: template,
    pathname: "/ramadan/c/test-card?tracking=1",
    headers: { host: "american-ramadan.example" },
    apiOrigin: `http://127.0.0.1:${address.port}`,
  });

  assert.match(html, /<meta property="og:title" content="Iftar at">/);
  assert.match(html, /<meta property="og:description" content="Fri, Feb 12, 7:00 PM PST, Los Angeles, CA">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/american-ramadan\.example\/api\/cards\/test-card\/image\?format=og">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/american-ramadan\.example\/ramadan\/c\/test-card">/);
  assert.doesNotMatch(html, /123 Main Street|tracking=1/);
  const description = html.match(/property="og:description" content="([^"]+)"/)?.[1] ?? "";
  assert.ok(description.length <= 80);
  assert.ok(Buffer.byteLength(html) < 300 * 1024);
});

test("large share images use the default JPEG", async (t) => {
  const api = http.createServer((req, res) => {
    if (req.url?.includes("/image?format=og")) {
      res.writeHead(200, { "content-type": "image/png", "content-length": String(600 * 1024) });
      res.end(Buffer.alloc(600 * 1024));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      title: "Community Iftar",
      startsAt: "2027-02-13T03:00:00.000Z",
      timezone: "America/Los_Angeles",
      city: "Los Angeles",
      region: "CA",
    }));
  });
  await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
  t.after(() => api.close());
  const address = api.address();
  assert.ok(address && typeof address === "object");

  const html = await renderRequestHtml({
    html: template,
    pathname: "/ramadan/c/large-image-card",
    headers: { host: "american-ramadan.example" },
    apiOrigin: `http://127.0.0.1:${address.port}`,
  });
  assert.match(html, /content="https:\/\/american-ramadan\.example\/og\/default\.jpg\?v=1"/);
});

test("a dollar sign in a card title is kept as written in the page head", async () => {
  const { replaceHeadMetadata } = await import("./og-html.mjs");
  const out = replaceHeadMetadata("<html><head><title>x</title></head></html>", "<title>Iftar, $10 suggested, $$5 and $' too</title>");
  assert.match(out, /<title>Iftar, \$10 suggested, \$\$5 and \$' too<\/title>/);
});
