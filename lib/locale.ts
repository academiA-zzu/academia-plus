import { cookies, headers } from "next/headers";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
  type Locale,
} from "@/lib/locale-codes";

/**
 * The language for this request, in the order a visitor expects it:
 *
 *   1. the language they chose on this device (a cookie, one year);
 *   2. otherwise the language their browser asked for (`Accept-Language`), so a
 *      Chinese browser opens in Chinese instead of English;
 *   3. otherwise English.
 *
 * Step 2 is read on every request and never stored, so a visitor who has never
 * touched the switcher follows their browser rather than being pinned to
 * whatever it said the first time.
 */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const chosen = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;

  const headerList = await headers();
  return localeFromAcceptLanguage(headerList.get("accept-language")) ?? defaultLocale;
}
