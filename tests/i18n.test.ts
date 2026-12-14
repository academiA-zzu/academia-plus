import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { locales, translate } from "@/lib/i18n";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file: string) => readFileSync(`${root}${file}`, "utf8");

/**
 * The interface is advertised as five languages, so a phrase that has no
 * translation is a defect, not a detail: the QA run of 15 December found 42 of
 * them, most visibly in the sidebar and on the attendance chart (DEF-05).
 */
describe("translation coverage", () => {
  const dictionary = read("lib/i18n.ts");

  const keys = new Set<string>();
  for (const match of dictionary.matchAll(/^  "((?:[^"\\]|\\.)+)":\s*\{/gm)) {
    keys.add(match[1]);
  }
  for (const match of dictionary.matchAll(
    /^  ([A-Za-z][A-Za-z0-9 ]*):\s*\{/gm,
  )) {
    keys.add(match[1]);
  }

  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(`${root}${dir}`)) {
      if (entry === "node_modules" || entry.startsWith(".")) continue;
      const path = `${dir}/${entry}`;
      if (statSync(`${root}/${path}`).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(entry)) files.push(path);
    }
  };
  walk("app");
  walk("components");
  walk("lib");

  const phrases = new Set<string>();
  for (const file of files) {
    if (file.endsWith("lib/i18n.ts")) continue;
    for (const match of read(file).matchAll(/\bt\(\s*"((?:[^"\\]|\\.)+)"/g)) {
      phrases.add(match[1].replace(/\\"/g, '"'));
    }
  }

  it("finds the phrases the pages actually ask for", () => {
    expect(phrases.size).toBeGreaterThan(300);
  });

  it("has an entry for every phrase a page passes to t()", () => {
    const missing = [...phrases].filter((phrase) => !keys.has(phrase)).sort();
    expect(missing).toEqual([]);
  });

  it("never leaves a locale with an empty string", () => {
    const empty: string[] = [];
    for (const phrase of phrases) {
      for (const locale of locales) {
        if (locale === "en") continue;
        const value = translate(locale, phrase);
        if (!value.trim()) empty.push(`${locale}: ${phrase}`);
      }
    }
    expect(empty).toEqual([]);
  });

  it("translates the labels the Arabic and Chinese report called out", () => {
    const calledOut = [
      "Activities",
      "Profile",
      "Attended",
      "Missed",
      "{m} missed",
      "{a} attended",
      "{n} sessions held",
      "Absences by class",
      "Present",
      "Sign in / Log in",
      "Email or student / staff ID",
    ];

    for (const phrase of calledOut) {
      expect(keys.has(phrase), `no dictionary entry for "${phrase}"`).toBe(true);
      for (const locale of ["zh", "bn", "ar", "fr"] as const) {
        expect(
          translate(locale, phrase),
          `${locale} still shows English for "${phrase}"`,
        ).not.toBe(phrase);
      }
    }
  });

  it("keeps placeholders intact in every language", () => {
    const withPlaceholders = [...phrases].filter((phrase) => /\{[a-z]\}/.test(phrase));
    const broken: string[] = [];

    for (const phrase of withPlaceholders) {
      const names = [...phrase.matchAll(/\{([a-z])\}/g)].map((m) => m[1]);
      for (const locale of locales) {
        if (locale === "en") continue;
        const value = translate(locale, phrase);
        if (value === phrase) continue; // no entry, covered by the test above
        for (const name of names) {
          if (!value.includes(`{${name}}`)) {
            broken.push(`${locale}: ${phrase} lost {${name}}`);
          }
        }
      }
    }

    expect(broken).toEqual([]);
  });
});
