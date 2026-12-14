/**
 * Reports every t("...") phrase used in the app that has no entry in
 * lib/i18n.ts, so a missing label is found before a tester finds it.
 *
 *   node scripts/check-i18n.mjs            summary
 *   node scripts/check-i18n.mjs --verbose  every phrase, grouped by file
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const verbose = process.argv.includes("--verbose");
const source = readFileSync("lib/i18n.ts", "utf8");

const keys = new Set();
for (const match of source.matchAll(/^  "((?:[^"\\]|\\.)+)":\s*\{/gm)) {
  keys.add(match[1]);
}
for (const match of source.matchAll(/^  ([A-Za-z][A-Za-z0-9 ]*):\s*\{/gm)) {
  keys.add(match[1]);
}

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".next" || entry.startsWith("."))
      continue;
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(entry) && !path.endsWith("lib/i18n.ts"))
      files.push(path);
  }
}
walk("app");
walk("components");
walk("lib");

const missing = new Map();
const used = new Set();
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)+)"/g)) {
    const phrase = match[1]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, "\n");
    used.add(phrase);
    if (keys.has(phrase)) continue;
    if (!missing.has(file)) missing.set(file, new Set());
    missing.get(file).add(phrase);
  }
}

let total = 0;
for (const [, phrases] of missing) total += phrases.size;

console.log(`dictionary keys: ${keys.size}`);
console.log(`phrases used:    ${used.size}`);
console.log(`missing:         ${total} in ${missing.size} files\n`);

for (const [file, phrases] of [...missing].sort()) {
  if (!verbose) {
    console.log(`${file}  (${phrases.size})`);
    continue;
  }
  console.log(file);
  for (const phrase of [...phrases].sort()) console.log(`    ${phrase}`);
}
