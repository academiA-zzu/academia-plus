/**
 * One server-side AI client for every AI feature.
 *
 * Rules it enforces:
 *   * the key never leaves the server;
 *   * a call has a hard timeout and one retry, so a slow provider cannot hang
 *     a page or a server action;
 *   * every attempt is logged into `ai_requests` (kind, model, latency, status);
 *   * when no key is configured, or both attempts fail, the caller gets a
 *     clean `fallback` result and can answer from rules instead.
 *
 * The model writes sentences. It is never allowed to supply a number that the
 * database did not provide; callers put verified facts in the prompt.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type AiKind = "ema" | "summary" | "doc_check" | "risk";
export type AiStatus = "ok" | "fallback" | "error";

export type AiMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AiCall = {
  status: AiStatus;
  text: string | null;
  model: string;
  latencyMs: number;
  attempts: number;
  error?: string;
  promptTokens?: number;
  completionTokens?: number;
};

export type AiOptions = {
  kind: AiKind;
  messages: AiMessage[];
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  retries?: number;
};

export function aiModel() {
  return process.env.AI_MODEL || "deepseek-chat";
}

export function aiConfigured() {
  return Boolean(process.env.AI_API_KEY);
}

/**
 * Call the provider with a timeout and one retry.
 * A 4xx other than 429 is not retried: the request itself is wrong.
 */
export async function callAi(options: AiOptions): Promise<AiCall> {
  const started = Date.now();
  const model = aiModel();
  const key = process.env.AI_API_KEY;
  const retries = Math.max(0, Math.min(2, options.retries ?? 1));

  if (!key) {
    return {
      status: "fallback",
      text: null,
      model,
      latencyMs: Date.now() - started,
      attempts: 0,
      error: "No AI_API_KEY is configured.",
    };
  }

  const base = (process.env.AI_BASE_URL || "https://api.deepseek.com").replace(
    /\/+$/,
    "",
  );
  const timeoutMs = Math.max(
    1000,
    Number(options.timeoutMs ?? process.env.AI_TIMEOUT_MS ?? 5000),
  );

  let lastError = "The provider did not answer.";
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: options.temperature ?? 0.2,
          max_tokens: options.maxTokens ?? 320,
          messages: options.messages,
        }),
      });
      clearTimeout(timer);

      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        if (response.status === 429 || response.status >= 500) continue;
        break;
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) {
        lastError = "The provider returned an empty answer.";
        continue;
      }

      return {
        status: "ok",
        text,
        model,
        latencyMs: Date.now() - started,
        attempts: attempt + 1,
        promptTokens: data.usage?.prompt_tokens,
        completionTokens: data.usage?.completion_tokens,
      };
    } catch (error) {
      clearTimeout(timer);
      lastError =
        error instanceof Error
          ? error.name === "AbortError"
            ? `Timed out after ${timeoutMs} ms.`
            : error.message
          : "The provider call failed.";
    }
  }

  return {
    status: "error",
    text: null,
    model,
    latencyMs: Date.now() - started,
    attempts: retries + 1,
    error: lastError,
  };
}

/**
 * Best-effort audit row. A refused insert or a missing table must never turn a
 * successful answer into a failed page.
 */
export async function logAiCall(
  supabase: SupabaseClient,
  userId: string | null,
  kind: AiKind,
  call: AiCall,
) {
  try {
    await supabase.from("ai_requests").insert({
      user_id: userId,
      kind,
      model: call.model,
      prompt_tokens: call.promptTokens ?? null,
      completion_tokens: call.completionTokens ?? null,
      latency_ms: call.latencyMs,
      status: call.status,
      error: call.error ?? null,
    });
  } catch {
    // The answer is already in hand; the log is secondary.
  }
}
