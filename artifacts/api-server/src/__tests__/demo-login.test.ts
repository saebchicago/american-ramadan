// The /judges page prints a demo host login. These tests fail if the page and the seed drift apart.
// The sign-in test needs a real database: set DEMO_LOGIN_DB=1 with DATABASE_URL pointing at a throwaway Postgres.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { DEMO_HOST_EMAIL, DEMO_HOST_PASSWORD, runSeed } from "../lib/seed";
import { hashPassword, verifyPassword } from "../lib/auth";

const EN = fs.readFileSync(path.resolve(import.meta.dirname, "../../../american-ramadan/src/i18n/en.ts"), "utf8");
const judges = EN.slice(EN.indexOf("\n  judges: {"));
const pageEmail = /email: "([^"]+)"/.exec(judges)?.[1];
const pagePassword = /password: "([^"]+)"/.exec(judges)?.[1];

test("the /judges page shows the same demo login the seed creates", async () => {
  assert.equal(pageEmail, DEMO_HOST_EMAIL);
  assert.equal(pagePassword, DEMO_HOST_PASSWORD);
  assert.equal(await verifyPassword(pagePassword as string, await hashPassword(DEMO_HOST_PASSWORD)), true);
});

test("the demo login on /judges signs in and opens the host dashboard", { skip: process.env.DEMO_LOGIN_DB !== "1" }, async () => {
  await runSeed();
  const { default: app } = await import("../app");
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: pageEmail, password: pagePassword }),
    });
    assert.equal(login.status, 200);
    const cookie = (login.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
    assert.ok(cookie.length > 0, "login sets a session cookie");

    const me = await fetch(`${base}/auth/me`, { headers: { cookie } });
    assert.equal(me.status, 200);
    const dashboard = await fetch(`${base}/host/cards`, { headers: { cookie } });
    assert.equal(dashboard.status, 200);

    const anonymous = await fetch(`${base}/host/cards`);
    assert.equal(anonymous.status, 401);
  } finally {
    server.close();
  }
});
