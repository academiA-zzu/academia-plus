/**
 * The tenant registry — layer one of the sign-in flow.
 *
 * Each entry is a university with its own email domain, its own logo and its
 * own accounts. The address a person types is checked against the university
 * they picked, so a Henan University address cannot sign in through Zhengzhou
 * University's door.
 *
 * Adding a university is one entry here plus its accounts in Supabase — no
 * page changes.
 *
 * Every entry here has two seeded student accounts (db/create-university-students.mjs),
 * so the status field is "live" for all of them. It stays in the type because a
 * new university is added before its accounts exist, and the interface must say
 * so rather than pretend.
 */
export type University = {
  slug: string;
  name: string;
  /** Official Chinese name, as printed by the university itself. */
  localName: string;
  city: string;
  /** Accepted email domains, lowercase, no leading @. */
  domains: string[];
  /** Wordmark from the university's own website, stored locally. */
  logo: string;
  /**
   * Full-colour crest for the watermark behind the sign-in panel. Every listed
   * university has one; the field stays optional so a university added before
   * its crest arrives still renders (it falls back to a grey silhouette).
   */
  watermark?: string;
  status: "live" | "preview";
};

export const universities: University[] = [
  {
    slug: "zzu",
    name: "Zhengzhou University",
    localName: "郑州大学",
    city: "Zhengzhou",
    domains: ["zzu.edu.cn"],
    logo: "/universities/zzu.png",
    watermark: "/universities/zzu-emblem.webp",
    status: "live",
  },
  {
    slug: "henu",
    name: "Henan University",
    localName: "河南大学",
    city: "Kaifeng",
    domains: ["henu.edu.cn"],
    logo: "/universities/henu.png",
    watermark: "/universities/henu-emblem.webp",
    status: "live",
  },
  {
    slug: "haust",
    name: "Henan University of Science and Technology",
    localName: "河南科技大学",
    city: "Luoyang",
    domains: ["haust.edu.cn"],
    logo: "/universities/haust.png",
    watermark: "/universities/haust-emblem.webp",
    status: "live",
  },
  {
    slug: "hpu",
    name: "Henan Polytechnic University",
    localName: "河南理工大学",
    city: "Jiaozuo",
    domains: ["hpu.edu.cn"],
    logo: "/universities/hpu.png",
    watermark: "/universities/hpu-emblem.webp",
    status: "live",
  },
  {
    slug: "haut",
    name: "Henan University of Technology",
    localName: "河南工业大学",
    city: "Zhengzhou",
    domains: ["haut.edu.cn"],
    logo: "/universities/haut.png",
    watermark: "/universities/haut-emblem.webp",
    status: "live",
  },
  {
    slug: "zut",
    name: "Zhongyuan University of Technology",
    localName: "中原工学院",
    city: "Zhengzhou",
    domains: ["zut.edu.cn"],
    logo: "/universities/zut.png",
    watermark: "/universities/zut-emblem.webp",
    status: "live",
  },
  {
    slug: "zzuli",
    name: "Zhengzhou University of Light Industry",
    localName: "郑州轻工业大学",
    city: "Zhengzhou",
    domains: ["zzuli.edu.cn"],
    logo: "/universities/zzuli.png",
    watermark: "/universities/zzuli-emblem.webp",
    status: "live",
  },
  {
    slug: "huel",
    name: "Henan University of Economics and Law",
    localName: "河南财经政法大学",
    city: "Zhengzhou",
    domains: ["huel.edu.cn"],
    logo: "/universities/huel.png",
    watermark: "/universities/huel-emblem.webp",
    status: "live",
  },
  {
    slug: "henau",
    name: "Henan Agricultural University",
    localName: "河南农业大学",
    city: "Zhengzhou",
    domains: ["henau.edu.cn"],
    logo: "/universities/henau.png",
    watermark: "/universities/henau-emblem.webp",
    status: "live",
  },
  {
    slug: "htu",
    name: "Henan Normal University",
    localName: "河南师范大学",
    city: "Xinxiang",
    domains: ["htu.edu.cn"],
    logo: "/universities/htu.png",
    watermark: "/universities/htu-emblem.webp",
    status: "live",
  },
];

export function findUniversity(slug: string | undefined): University | null {
  if (!slug) return null;
  return universities.find((u) => u.slug === slug) ?? null;
}

/** "zzu.edu.cn" → "@zzu.edu.cn", "a@b" → "@a or @b". */
export function domainList(university: University): string {
  return university.domains.map((d) => `@${d}`).join(" or ");
}

/** True when the address belongs to the selected university. */
export function emailBelongsTo(university: University, email: string): boolean {
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase();
  return university.domains.includes(domain);
}
