/**
 * Small server-side rate limiter.
 *
 * The counter lives in Postgres, because a per-process counter disappears on
 * every serverless cold start and a cookie can be cleared. The SQL function
 * `take_rate_limit` is created by db/kenza-ai-documents.sql.
 *
 * If the migration has not been run yet, calls are allowed rather than blocked:
 * a missing limiter must not take the attendance page offline during a demo.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number | null;
  retryAfterSeconds: number | null;
  /** True when the database could not answer and the caller was let through. */
  degraded: boolean;
};

export function rateLimitMessage(
  result: RateLimitResult,
  what = "this action",
) {
  if (result.allowed) return null;
  const wait = result.retryAfterSeconds
    ? ` Try again in about ${Math.max(1, Math.ceil(result.retryAfterSeconds / 60))} minute${
        Math.ceil(result.retryAfterSeconds / 60) === 1 ? "" : "s"
      }.`
    : " Try again later.";
  return `Too many attempts at ${what}.${wait}`;
}

export async function takeRateLimit(
  supabase: SupabaseClient,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  try {
    const { data, error } = await supabase.rpc("take_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      return {
        allowed: true,
        remaining: null,
        retryAfterSeconds: null,
        degraded: true,
      };
    }

    const payload = (data ?? {}) as {
      allowed?: boolean;
      remaining?: number;
      retry_after_seconds?: number;
    };

    return {
      allowed: payload.allowed !== false,
      remaining:
        typeof payload.remaining === "number" ? payload.remaining : null,
      retryAfterSeconds:
        typeof payload.retry_after_seconds === "number"
          ? payload.retry_after_seconds
          : null,
      degraded: false,
    };
  } catch {
    return {
      allowed: true,
      remaining: null,
      retryAfterSeconds: null,
      degraded: true,
    };
  }
}
