/**
 * Notice summaries with a deterministic fallback.
 *
 * The AI provider may be unavailable during a demo, so the same three or four
 * key points have to be producible without it. The fallback is deliberately
 * simple and explainable: it prefers sentences that carry a date, a room, an
 * action or a deadline, because those are the parts a student actually needs.
 *
 * The summary is stored once in `notices.ai_summary`; it is never regenerated
 * on every page load. A teacher can edit the text before publishing, and the
 * edited version is what gets stored.
 */

export type SummaryPoint = {
  text: string;
  score: number;
};

const ACTION_WORDS =
  /\b(deadline|due|submit|upload|bring|attend|check|register|confirm|collect|pay|meet|room|building|exam|quiz|class|lecture|cancel(?:led)?|move[ds]?|change[ds]?|open|close[ds]?|holiday|medical|leave)\b/i;

const DATE_WORDS =
  /\b(mon|tue|wed|thu|fri|sat|sun)(?:day)?\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?\b|\b\d{1,2}[:.]\d{2}\b/i;

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/** Split a notice into short, readable candidate sentences. */
export function splitSentences(body: string): string[] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.replace(BULLET, "").trim())
    .filter((line) => line.length >= 12);
}

function clip(text: string, limit = 160) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

function titleWords(title: string) {
  return new Set(
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3),
  );
}

/**
 * Pick the sentences that carry the most decision-relevant information.
 * Deterministic and side-effect free, so a unit test can pin the output.
 */
export function summariseNoticeFallback(
  title: string,
  body: string,
  maxPoints = 4,
): string[] {
  const sentences = splitSentences(body);
  if (sentences.length === 0) return [];

  const words = titleWords(title);
  const scored: SummaryPoint[] = sentences.map((text, index) => {
    let score = 0;
    if (DATE_WORDS.test(text)) score += 4;
    if (ACTION_WORDS.test(text)) score += 3;
    if (/\d/.test(text)) score += 1;
    if (text.length >= 40 && text.length <= 220) score += 1;
    if (index === 0) score += 2;
    const overlap = text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => words.has(word)).length;
    score += Math.min(3, overlap);
    return { text: clip(text), score };
  });

  const picked: string[] = [];
  for (const candidate of [...scored].sort(
    (a, b) => b.score - a.score || a.text.localeCompare(b.text),
  )) {
    const normal = candidate.text.toLowerCase();
    if (
      picked.some(
        (existing) =>
          existing.toLowerCase() === normal ||
          existing.toLowerCase().includes(normal.slice(0, 24)),
      )
    ) {
      continue;
    }
    picked.push(candidate.text);
    if (picked.length >= maxPoints) break;
  }

  // Keep the notice's own order once the strongest points are chosen.
  return sentences
    .map((sentence) => clip(sentence))
    .filter((sentence) => picked.includes(sentence))
    .slice(0, maxPoints);
}

/** The text stored in `notices.ai_summary` (one bullet per line). */
export function summaryToText(points: string[]): string {
  return points
    .map((point) => point.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean)
    .map((point) => `• ${point}`)
    .join("\n");
}

/** Read back a stored summary, whether typed by a teacher or generated. */
export function summaryToPoints(summary: string | null | undefined): string[] {
  if (!summary) return [];
  return summary
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length > 0);
}

/** Parse the model's answer into bullet lines, rejecting prose or headings. */
export function parseAiSummary(raw: string, maxPoints = 4): string[] {
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length >= 12)
    .filter((line) => !/^here (?:are|is)\b/i.test(line))
    .filter((line) => !/^summary\b/i.test(line));

  const unique: string[] = [];
  for (const line of lines) {
    const clipped = clip(line.replace(/^["'`]+|["'`]+$/g, ""));
    if (!unique.some((item) => item.toLowerCase() === clipped.toLowerCase())) {
      unique.push(clipped);
    }
    if (unique.length >= maxPoints) break;
  }
  return unique;
}
