/**
 * The language codes, and the only two places a language can be chosen.
 *
 * This module is deliberately tiny: `middleware.ts` runs on the edge and needs
 * `isLocale`, `locales` and the cookie name, but pulling `lib/i18n.ts` in there
 * would ship the whole 5 000-phrase dictionary with every request.
 */

export const locales = ["en", "zh", "bn", "ar", "fr"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "academia_locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/**
 * The language the browser asked for, from its `Accept-Language` header.
 *
 * Used only when the visitor has not chosen a language here yet, so a Chinese
 * browser opens in Chinese and an English one opens in English. A regional tag
 * is reduced to its language (`zh-CN` and `zh-Hans-CN` both mean `zh`), and a
 * language we do not translate is ignored rather than guessed at: the order is
 * the browser's own quality order, and the first one we support wins.
 */
export function localeFromAcceptLanguage(value: string | null): Locale | null {
  if (!value) return null;

  const ranked = value
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const weight = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = weight ? Number.parseFloat(weight.slice(2)) : 1;
      return {
        tag: tag.trim().toLowerCase(),
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((entry) => entry.tag.length > 0 && entry.quality > 0)
    // A stable sort, so two tags with the same weight keep the browser's order.
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { tag } of ranked) {
    if (tag === "*") continue;
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}
