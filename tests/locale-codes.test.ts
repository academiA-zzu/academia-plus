import { describe, expect, it } from "vitest";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
} from "../lib/locale-codes";

/**
 * The language is chosen in two places only: the switcher writes a cookie, and
 * a first visit with no cookie follows the browser. This file covers the second
 * one, because a wrong guess here shows a Chinese interface to an English
 * visitor on their very first screen — the complaint that started this.
 */
describe("localeFromAcceptLanguage", () => {
  it("takes the language, not the region", () => {
    expect(localeFromAcceptLanguage("zh-CN")).toBe("zh");
    expect(localeFromAcceptLanguage("zh-Hans-CN")).toBe("zh");
    expect(localeFromAcceptLanguage("en-GB")).toBe("en");
    expect(localeFromAcceptLanguage("bn-BD")).toBe("bn");
    expect(localeFromAcceptLanguage("ar-EG")).toBe("ar");
    expect(localeFromAcceptLanguage("fr-FR")).toBe("fr");
  });

  it("follows the browser's own order when the weights tie", () => {
    expect(localeFromAcceptLanguage("zh-CN,zh;q=0.9,en;q=0.8")).toBe("zh");
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,bn;q=0.8")).toBe("en");
  });

  it("follows the weight when the weights differ", () => {
    expect(localeFromAcceptLanguage("en;q=0.4,ar;q=0.9")).toBe("ar");
  });

  it("skips a language the interface does not translate", () => {
    expect(localeFromAcceptLanguage("de-DE,de;q=0.9,zh;q=0.5")).toBe("zh");
    expect(localeFromAcceptLanguage("de-DE,de;q=0.9")).toBeNull();
  });

  it("ignores a language the browser has refused with q=0", () => {
    expect(localeFromAcceptLanguage("zh;q=0,en;q=1")).toBe("en");
    expect(localeFromAcceptLanguage("zh;q=0")).toBeNull();
  });

  it("ignores a wildcard, because it says nothing about preference", () => {
    expect(localeFromAcceptLanguage("*")).toBeNull();
    expect(localeFromAcceptLanguage("*,en;q=0.7")).toBe("en");
  });

  it("returns null rather than guessing when there is no header", () => {
    expect(localeFromAcceptLanguage(null)).toBeNull();
    expect(localeFromAcceptLanguage("")).toBeNull();
    expect(localeFromAcceptLanguage("   ")).toBeNull();
    expect(localeFromAcceptLanguage(";q=0.8")).toBeNull();
  });

  it("is case-insensitive, and tolerates spaces a proxy adds", () => {
    expect(localeFromAcceptLanguage("ZH-CN")).toBe("zh");
    expect(localeFromAcceptLanguage("  fr-FR , en ; q=0.5 ")).toBe("fr");
  });
});

describe("the language list", () => {
  it("falls back to English, which every phrase is written in", () => {
    expect(defaultLocale).toBe("en");
  });

  it("accepts only a code it can translate", () => {
    expect(isLocale("bn")).toBe(true);
    expect(isLocale("EN")).toBe(false);
    expect(isLocale("xx")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it("keeps the cookie name the switcher and the server share", () => {
    expect(LOCALE_COOKIE).toBe("academia_locale");
  });
});
