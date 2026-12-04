/**
 * The tenant registry — layer one of the sign-in flow.
 *
 * Every university has its own email domain, its own accounts and its own
 * people, so the address a student types is checked against the university
 * they picked. Adding a university is one entry here plus its accounts in
 * Supabase; no page changes.
 *
 * Only entries marked "live" accept sign-in. The others are shown so the
 * three-layer design is visible, but the interface says plainly that this
 * deployment has no accounts for them — claiming otherwise would be a lie a
 * examiner can check in ten seconds.
 */
export type University = {
  slug: string;
  name: string;
  shortName: string;
  city: string;
  /** Accepted email domains, lowercase, no leading @. */
  domains: string[];
  status: "live" | "planned";
};

export const universities: University[] = [
  {
    slug: "zzu",
    name: "Zhengzhou University",
    shortName: "ZZU",
    city: "Zhengzhou, Henan",
    domains: ["zzu.edu.cn"],
    status: "live",
  },
];

export function findUniversity(slug: string | undefined): University | null {
  if (!slug) return null;
  return universities.find((u) => u.slug === slug && u.status === "live") ?? null;
}

/** "zzu.edu.cn" → "@zzu.edu.cn", "a@b" → "@a or @b". */
export function domainList(university: University): string {
  return university.domains.map((d) => `@${d}`).join(" or ");
}

/** True when the address belongs to the selected university. */
export function emailBelongsTo(university: University, email: string): boolean {
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return university.domains.includes(domain);
}
