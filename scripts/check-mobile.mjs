/**
 * Mobile width check — every student page at 390 px, in any language.
 *
 *   npm run dev                     (in another terminal)
 *   node scripts/check-mobile.mjs                 English
 *   node scripts/check-mobile.mjs ar              Arabic, right-to-left
 *   node scripts/check-mobile.mjs zh --shots      Chinese, save screenshots
 *
 * Needs Playwright on the machine; the script finds it in ./node_modules,
 * ../06-srs/node_modules or PLAYWRIGHT_FROM. The password comes from
 * DEMO_PASSWORD in .env.local, or the published demonstration password.
 *
 * It reports the document's scrollWidth for each page. Anything above 390 means
 * the page scrolls sideways, which MOB-01 in the test plan treats as a failure.
 * The floating support mark is also checked: it must tuck away on scroll down.
 */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

/**
 * Playwright is a test tool, not a dependency of the app: it is installed in
 * the folder the QA work uses. Look for it next to this script first, then in
 * ../06-srs, then wherever PLAYWRIGHT_FROM points.
 */
function loadPlaywright() {
  const candidates = [
    ...(process.env.PLAYWRIGHT_FROM ? [process.env.PLAYWRIGHT_FROM] : []),
    ".",
    "../06-srs",
  ];
  const errors = [];
  for (const base of candidates) {
    try {
      const dir = resolve(base);
      if (base !== "." && !existsSync(dir)) continue;
      const requireFrom = createRequire(resolve(dir, "package.json"));
      requireFrom.resolve("playwright");
      return requireFrom("playwright");
    } catch (error) {
      errors.push(`${base}: ${error.message.split("\n")[0]}`);
    }
  }
  throw new Error(
    `Playwright not found. Install it with "npm i -D playwright", or set PLAYWRIGHT_FROM to the folder that has it.\n${errors.join("\n")}`,
  );
}

const { chromium } = loadPlaywright();

const args = process.argv.slice(2);
const locale = args.find((a) => !a.startsWith("--")) ?? "en";
const saveShots = args.includes("--shots");
const base = process.env.BASE_URL ?? "http://localhost:3000";

let password = "AcademiA#2026";
try {
  const env = readFileSync(".env.local", "utf8");
  const line = env.split("\n").find((l) => l.startsWith("DEMO_PASSWORD="));
  if (line) password = line.slice("DEMO_PASSWORD=".length).trim();
} catch {
  /* the published demonstration password is the fallback */
}

const PAGES = [
  "/student",
  "/student/routine",
  "/student/attendance",
  "/student/notices",
  "/student/messages",
  "/student/quiz",
  "/student/results",
  "/student/course-plan",
  "/student/activities",
  "/student/leave",
  "/student/ema",
  "/student/map",
  "/student/notifications",
  "/student/profile",
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

await page.goto(`${base}/signin?u=zzu&role=student`, { waitUntil: "networkidle" });
await page.fill('input[name="email"]', "kenza@zzu.edu.cn");
await page.fill('input[name="password"]', password);
await page.locator('button[type="submit"]').last().click();
await page.waitForURL(/\/student/, { timeout: 30000 });

await page.context().addCookies([
  { name: "academia_locale", value: locale, url: base },
]);

let failures = 0;
for (const path of PAGES) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const info = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const inScroller = (el) => {
      let node = el.parentElement;
      while (node) {
        const style = getComputedStyle(node);
        if (
          /auto|scroll/.test(style.overflowX) &&
          node.scrollWidth > node.clientWidth
        ) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };
    const wide = [];
    for (const el of document.querySelectorAll("body *")) {
      if (inScroller(el)) continue;
      const rect = el.getBoundingClientRect();
      // Images inside a clipped map pane are intentionally larger than the
      // window; only a real block that pushes the document counts.
      if (rect.width > vw + 1 && el.tagName !== "IMG") {
        wide.push({
          tag: el.tagName,
          width: Math.round(rect.width),
          text: (el.textContent ?? "").trim().slice(0, 30),
        });
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      dir: document.documentElement.getAttribute("dir"),
      wide: wide.slice(0, 3),
    };
  });

  const ok = info.scrollWidth <= 391 && info.wide.length === 0;
  if (!ok) failures += 1;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${path.padEnd(24)} ${info.scrollWidth}px${
      info.dir === "rtl" ? "  rtl" : ""
    }`,
  );
  if (!ok) console.log(`      ${JSON.stringify(info.wide)}`);

  if (saveShots) {
    await page.screenshot({
      path: `${process.env.SHOT_DIR ?? "."}/${locale}${path.replace(/\//g, "-")}-390.png`,
    });
  }
}

// The support mark must step aside while the reader scrolls down.
await page.goto(`${base}/student/attendance`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
const mark = page.locator(".fixed.bottom-5");
const before = await mark.evaluate((el) => getComputedStyle(el).transform);
await page.evaluate(() => window.scrollTo(0, 800));
await page.waitForTimeout(700);
const after = await mark.evaluate((el) => getComputedStyle(el).transform);
await page.evaluate(() => window.scrollTo(0, 400));
await page.waitForTimeout(700);
const back = await mark.evaluate((el) => getComputedStyle(el).transform);
const tucked = before === "none" && after !== "none" && back === "none";
if (!tucked) failures += 1;
console.log(
  `${tucked ? "PASS" : "FAIL"}  support mark tucks away  ${before} → ${after} → ${back}`,
);

const total = PAGES.length + 1;
console.log(`\n${total - failures}/${total} checks passed`);
process.exitCode = failures === 0 ? 0 : 1;
await browser.close();
