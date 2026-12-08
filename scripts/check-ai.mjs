/**
 * EMA live-model check — proposal section 7 task 3.
 *
 * Confirms that the configured provider answers inside the 5-second budget the
 * proposal sets, using the same endpoint and payload shape as lib/ai.ts.
 *
 *   node scripts/check-ai.mjs
 *
 * Reads .env.local: AI_API_KEY, AI_BASE_URL, AI_MODEL, AI_TIMEOUT_MS.
 * No key means the app serves its rule-based fallback; that is reported, not
 * treated as a crash.
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const key = env.AI_API_KEY;
const base = (env.AI_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
const model = env.AI_MODEL || "deepseek-chat";
const budget = Number(env.AI_TIMEOUT_MS || 5000);

if (!key) {
  console.log("AI_API_KEY is not set.");
  console.log("The app will answer EMA and notice summaries from its rule-based fallback.");
  console.log("Set AI_API_KEY, AI_BASE_URL and AI_MODEL on Vercel to restore the live model.");
  process.exit(0);
}

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), budget);
const started = Date.now();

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
      temperature: 0,
      max_tokens: 40,
      messages: [
        { role: "system", content: "Answer in one short sentence." },
        { role: "user", content: "What is 75% of 8?" },
      ],
    }),
  });
  const latency = Date.now() - started;
  clearTimeout(timer);

  if (!response.ok) {
    console.error(`Provider answered HTTP ${response.status} after ${latency} ms.`);
    console.error("Check the key, the balance and AI_BASE_URL. A 402 usually means no credit.");
    process.exit(1);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  console.log(`Model: ${model}`);
  console.log(`Latency: ${latency} ms (budget ${budget} ms)`);
  console.log(`Answer: ${text ?? "(empty)"}`);
  console.log(`Tokens: ${JSON.stringify(data?.usage ?? {})}`);

  if (!text) {
    console.error("FAIL: the provider returned an empty answer.");
    process.exit(1);
  }
  if (latency > budget) {
    console.error(`FAIL: ${latency} ms is over the ${budget} ms budget.`);
    process.exit(1);
  }
  console.log("PASS: the live model answers inside the 5-second target.");
} catch (error) {
  clearTimeout(timer);
  const latency = Date.now() - started;
  console.error(
    error instanceof Error && error.name === "AbortError"
      ? `FAIL: no answer within ${budget} ms (timed out after ${latency} ms).`
      : `FAIL: ${error instanceof Error ? error.message : error}`,
  );
  process.exit(1);
}
