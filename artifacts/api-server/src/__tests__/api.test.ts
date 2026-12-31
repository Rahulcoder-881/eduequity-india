import test, { describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import app from "../app";
import { sanitizeText, sanitizeSingleLineText, sanitizeEmail, sanitizeHeaderValue, isSafeHttpUrl } from "../lib/sanitize";

describe("Sanitization & URL helpers", () => {
  test("sanitizeText strips HTML tags and control characters while keeping newlines", () => {
    assert.equal(sanitizeText("<b>Hello</b>\r\nWorld\x00!"), "Hello\nWorld!");
  });

  test("sanitizeSingleLineText strips CRLF and collapses spaces", () => {
    assert.equal(sanitizeSingleLineText("Alice\r\nBcc: evil@test.com   <script>"), "Alice Bcc: evil@test.com");
  });

  test("sanitizeEmail strips CRLF and lowercases", () => {
    assert.equal(sanitizeEmail("  USER@Example.COM\r\n "), "user@example.com");
  });

  test("sanitizeHeaderValue blocks header injection", () => {
    assert.equal(sanitizeHeaderValue("Subj\r\nX-Injected: 1"), "SubjX-Injected: 1");
  });

  test("isSafeHttpUrl allows only http/https schemes", () => {
    assert.equal(isSafeHttpUrl("https://eduequity-india.vercel.app"), true);
    assert.equal(isSafeHttpUrl("http://example.com"), true);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpUrl("data:text/html,hi"), false);
    assert.equal(isSafeHttpUrl("not-a-url"), false);
  });
});

describe("API Server integration & security", () => {
  let server: http.Server;
  let baseUrl: string;

  before(async () => {
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  test("GET /api/healthz returns ok with hardened headers", async () => {
    const res = await fetch(`${baseUrl}/api/healthz`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.ok(res.headers.get("content-security-policy"));
    assert.deepEqual(await res.json(), { status: "ok" });
  });

  test("CSRF check rejects cross-site POST requests", async () => {
    const res = await fetch(`${baseUrl}/api/donate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      body: JSON.stringify({ name: "Test", email: "t@e.com", amount: 100, currency: "INR" }),
    });
    assert.equal(res.status, 403);
  });

  test("CSRF check rejects unauthorized Origin header on POST", async () => {
    const res = await fetch(`${baseUrl}/api/donate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://attacker.example.com",
      },
      body: JSON.stringify({ name: "Test", email: "t@e.com", amount: 100, currency: "INR" }),
    });
    assert.equal(res.status, 403);
  });

  test("GET /api/institutions supports server-side filtering & pagination", async () => {
    const res = await fetch(`${baseUrl}/api/institutions?q=IIT&limit=5&page=1`);
    assert.equal(res.status, 200);
    const total = Number.parseInt(res.headers.get("x-total-count") ?? "0", 10);
    const body = (await res.json()) as unknown[];
    assert.ok(total > 5);
    assert.equal(body.length, 5);
  });

  test("GET /api/institutions always paginates (default 18, max 100) and covers all 406 verified items", async () => {
    // Default unpaginated request returns 18 items with X-Total-Count
    const defaultRes = await fetch(`${baseUrl}/api/institutions`);
    assert.equal(defaultRes.status, 200);
    assert.equal(defaultRes.headers.get("x-total-count"), "406");
    const defaultBody = (await defaultRes.json()) as unknown[];
    assert.equal(defaultBody.length, 18);

    // Requests exceeding max limit are clamped to 100
    const all: { id: string; website: string; affiliation: string; state: string }[] = [];
    for (let page = 1; page <= 5; page++) {
      const res = await fetch(`${baseUrl}/api/institutions?page=${page}&limit=999`);
      assert.equal(res.status, 200);
      const chunk = (await res.json()) as typeof all;
      if (page < 5) assert.equal(chunk.length, 100);
      all.push(...chunk);
    }
    assert.equal(all.length, 406);
    assert.equal(new Set(all.map((i) => i.id)).size, 406);
    assert.equal(new Set(all.map((i) => i.website)).size, 406);
    assert.equal(all.some((i) => i.affiliation.startsWith("MHRD")), false);
    const nios = all.find((i) => i.id === "nios");
    assert.equal(nios?.state, "Uttar Pradesh");
  });

  test("GET /api/institutions/meta and multi-token search/sort work", async () => {
    const metaRes = await fetch(`${baseUrl}/api/institutions/meta`);
    assert.equal(metaRes.status, 200);
    const meta = (await metaRes.json()) as { total: number; statesCount: number; nirfRankedCount: number };
    assert.equal(meta.total, 406);
    assert.ok(meta.statesCount >= 30);
    assert.ok(meta.nirfRankedCount > 0);

    const searchRes = await fetch(`${baseUrl}/api/institutions?q=IIT+Madras&sort=nirf&limit=5`);
    assert.equal(searchRes.status, 200);
    const results = (await searchRes.json()) as { id: string }[];
    assert.ok(results.length >= 1);
    assert.equal(results[0].id, "iit-madras");

    const aliasRes = await fetch(`${baseUrl}/api/institutions?q=CSE+Delhi&limit=5`);
    assert.equal(aliasRes.status, 200);
    const aliasResults = (await aliasRes.json()) as { id: string }[];
    assert.ok(aliasResults.length >= 1);
  });

  test("GET /api/institutions/:id returns profile with acceptedExams and relatedInstitutions", async () => {
    const res = await fetch(`${baseUrl}/api/institutions/iit-madras`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      institution: { id: string };
      acceptedExams: { id: string }[];
      relatedInstitutions: { id: string }[];
    };
    assert.equal(data.institution.id, "iit-madras");
    assert.ok(data.acceptedExams.some((e) => e.id === "jee-advanced"));
    assert.ok(data.relatedInstitutions.length > 0);

    const miss = await fetch(`${baseUrl}/api/institutions/does-not-exist`);
    assert.equal(miss.status, 404);
  });

  test("GET /api/case-studies and /api/case-studies/:id work and validate ID", async () => {
    const allRes = await fetch(`${baseUrl}/api/case-studies`);
    assert.equal(allRes.status, 200);
    const all = (await allRes.json()) as { id: number }[];
    assert.equal(all.length, 25);

    const oneRes = await fetch(`${baseUrl}/api/case-studies/1`);
    assert.equal(oneRes.status, 200);
    const one = (await oneRes.json()) as { id: number };
    assert.equal(one.id, 1);

    const badRes = await fetch(`${baseUrl}/api/case-studies/abc`);
    assert.equal(badRes.status, 400);

    const missRes = await fetch(`${baseUrl}/api/case-studies/999`);
    assert.equal(missRes.status, 404);
  });

  test("GET /api/research/papers validates category allowlist", async () => {
    const okRes = await fetch(`${baseUrl}/api/research/papers?category=foundational_learning`);
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as { total: number };
    assert.ok(okBody.total >= 1);

    const badRes = await fetch(`${baseUrl}/api/research/papers?category=bogus`);
    assert.equal(badRes.status, 400);
  });

  test("Auth flow sets HttpOnly cookie, enforces no-store, rejects weak password, revokes on logout", async () => {
    const weakRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Weak User", email: "weak@example.com", password: "password" }),
    });
    assert.equal(weakRes.status, 400);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Strong User", email: "strong@example.com", password: "Password123" }),
    });
    assert.equal(regRes.status, 201);
    const setCookie = regRes.headers.get("set-cookie") ?? "";
    assert.ok(setCookie.includes("HttpOnly"));
    assert.ok(setCookie.includes("SameSite=Lax"));
    assert.match(regRes.headers.get("cache-control") ?? "", /no-store/);
    const cookie = setCookie.split(";")[0];

    const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(meRes.status, 200);
    assert.match(meRes.headers.get("cache-control") ?? "", /no-store/);

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    assert.equal(logoutRes.status, 200);

    const meAfter = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(meAfter.status, 401);
  });

  test("POST /api/donate validates currency and accepts honeypot silently", async () => {
    const badCurrency = await fetch(`${baseUrl}/api/donate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "a@b.com", amount: 100, currency: "FAKE" }),
    });
    assert.equal(badCurrency.status, 400);

    const honeypot = await fetch(`${baseUrl}/api/donate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Bot", email: "bot@b.com", amount: 100, currency: "INR", website: "http://spam.example" }),
    });
    assert.equal(honeypot.status, 201);
  });
});
