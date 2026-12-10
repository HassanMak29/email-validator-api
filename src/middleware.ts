import type { MiddlewareHandler } from "hono";
import type { Env } from "./types.js";

/**
 * RapidAPI proxy-secret verification middleware.
 *
 * RapidAPI injects the `X-RapidAPI-Proxy-Secret` header on every request
 * routed through its gateway.  By checking this header against a secret stored
 * as a Worker secret (`wrangler secret put RAPIDAPI_PROXY_SECRET`), we ensure
 * that requests reaching the Worker originated from RapidAPI and not from
 * someone who discovered the Worker URL directly.
 *
 * The check is intentionally skipped when the env var is empty so that local
 * `wrangler dev` sessions work without configuration.
 */
export const rapidApiAuth: MiddlewareHandler<{ Bindings: Env }> = async (
  c,
  next,
) => {
  const secret = c.env.RAPIDAPI_PROXY_SECRET;

  if (secret) {
    const provided = c.req.header("X-RapidAPI-Proxy-Secret");
    if (!provided || provided !== secret) {
      return c.json(
        {
          error: "Unauthorized",
          message: "Invalid or missing RapidAPI proxy secret.",
        },
        401,
      );
    }
  }

  await next();
};
