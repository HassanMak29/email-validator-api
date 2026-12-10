import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { rapidApiAuth } from "../src/middleware.js";
import type { Env } from "../src/types.js";

// ── Helper: build a minimal Hono app with the middleware ─────────────────────

function makeApp(secret: string) {
  const app = new Hono<{ Bindings: Env }>();
  app.use("*", rapidApiAuth);
  app.get("/ping", (c) => c.json({ ok: true }));
  return app;
}

function env(secret: string): Env {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    EMAIL_CACHE: {} as any,
    RAPIDAPI_PROXY_SECRET: secret,
  };
}

async function req(
  app: ReturnType<typeof makeApp>,
  envObj: Env,
  headers: Record<string, string> = {},
) {
  return app.request("/ping", { headers }, envObj);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("rapidApiAuth middleware", () => {
  // ── Empty env var (local dev) — all requests pass ─────────────────────────────
  describe("when RAPIDAPI_PROXY_SECRET is empty", () => {
    const app = makeApp("");
    const e = env("");

    it("passes requests with no secret header", async () => {
      const res = await req(app, e);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { ok: boolean };
      expect(body.ok).toBe(true);
    });

    it("passes requests with any secret header (dev mode — secret not enforced)", async () => {
      const res = await req(app, e, { "X-RapidAPI-Proxy-Secret": "anything" });
      expect(res.status).toBe(200);
    });
  });

  // ── Secret set — enforcement on ───────────────────────────────────────────────
  describe("when RAPIDAPI_PROXY_SECRET is set", () => {
    const SECRET = "test-rapidapi-secret-abc123";
    const app = makeApp(SECRET);
    const e = env(SECRET);

    it("allows request with correct secret header", async () => {
      const res = await req(app, e, { "X-RapidAPI-Proxy-Secret": SECRET });
      expect(res.status).toBe(200);
    });

    it("rejects request with missing secret header with 401", async () => {
      const res = await req(app, e);
      expect(res.status).toBe(401);
    });

    it("rejects request with wrong secret value with 401", async () => {
      const res = await req(app, e, {
        "X-RapidAPI-Proxy-Secret": "wrong-secret",
      });
      expect(res.status).toBe(401);
    });

    it("rejects request with empty secret header with 401", async () => {
      const res = await req(app, e, { "X-RapidAPI-Proxy-Secret": "" });
      expect(res.status).toBe(401);
    });

    it("401 response body has error and message fields", async () => {
      const res = await req(app, e);
      const body = (await res.json()) as { error: string; message: string };
      expect(body).toHaveProperty("error");
      expect(body).toHaveProperty("message");
      expect(typeof body.error).toBe("string");
      expect(typeof body.message).toBe("string");
    });

    it("secret comparison is case-sensitive", async () => {
      const res = await req(app, e, {
        "X-RapidAPI-Proxy-Secret": SECRET.toUpperCase(),
      });
      expect(res.status).toBe(401);
    });

    it("does not accept partial secret match", async () => {
      const res = await req(app, e, {
        "X-RapidAPI-Proxy-Secret": SECRET.slice(0, 5),
      });
      expect(res.status).toBe(401);
    });
  });
});
