"use server";

import { requireRole } from "@/lib/auth";
import { callAi, logAiCall } from "@/lib/ai";
import {
  parseAiSummary,
  summariseNoticeFallback,
  summaryToText,
} from "@/lib/notice-summary";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";

export type SummaryState = {
  ok: boolean;
  message: string;
  summary?: string;
  source?: "ai" | "fallback";
};

/**
 * Generates the three or four key points for a notice draft.
 *
 * The result is returned to the composer, where the teacher can edit it. It is
 * only stored when they press Publish. The AI is asked for bullet points, not
 * prose, and the deterministic fallback produces the same shape without a key.
 */
export async function summariseNoticeDraft(
  title: string,
  body: string,
): Promise<SummaryState> {
  const { supabase, user } = await requireRole("faculty");

  const cleanTitle = title.trim();
  const cleanBody = body.trim();
  if (cleanBody.length < 40) {
    return {
      ok: false,
      message: "Write at least a couple of sentences before summarising.",
    };
  }

  const limiter = await takeRateLimit(
    supabase,
    `ai:summary:${user.id}`,
    20,
    60 * 60,
  );
  if (!limiter.allowed) {
    return {
      ok: false,
      message:
        rateLimitMessage(limiter, "notice summaries") ??
        "Too many summaries. Try again later.",
    };
  }

  const fallback = summariseNoticeFallback(cleanTitle, cleanBody);
  const call = await callAi({
    kind: "summary",
    maxTokens: 240,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "You summarise a university notice for students. Return exactly four short bullet points, one per line, each beginning with a hyphen. Every point must be supported by the notice. Keep dates, rooms, deadlines and required actions exactly as written. Do not add advice, headings or an introduction. Use British English.",
      },
      {
        role: "user",
        content: `Title: ${cleanTitle || "(no title)"}\n\nNotice:\n${cleanBody}`,
      },
    ],
  });
  await logAiCall(supabase, user.id, "summary", call);

  if (call.status === "ok" && call.text) {
    const points = parseAiSummary(call.text);
    if (points.length >= 2) {
      return {
        ok: true,
        message:
          "Summary generated. Edit it before publishing if a point is wrong.",
        summary: summaryToText(points),
        source: "ai",
      };
    }
  }

  if (fallback.length > 0) {
    return {
      ok: true,
      message:
        call.status === "error"
          ? "The AI provider did not answer, so a rule-based summary was used. Edit it before publishing."
          : "No AI key is configured, so a rule-based summary was used. Edit it before publishing.",
      summary: summaryToText(fallback),
      source: "fallback",
    };
  }

  return {
    ok: false,
    message: "This notice is too short to summarise usefully.",
  };
}
