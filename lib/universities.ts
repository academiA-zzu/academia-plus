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
 * Only entries marked "live" have accounts on this deployment. The others are
 * listed because the picker should look like a real product, and the interface
 * says plainly that sign-in is not open for them yet. Claiming otherwise would
 * be a lie an examiner can check in ten seconds.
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
  /** True when the wordmark is white ink, which needs inverting on a white chip. */
  invertLogo?: boolean;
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
    invertLogo: true,
    status: "live",
  },
  {
    slug: "henu",
    name: "Henan University",
    localName: "河南大学",
    city: "Kaifeng",
    domains: ["henu.edu.cn"],
    logo: "/universities/henu.png",
    status: "preview",
  },
  {
    slug: "haust",
    name: "Henan University of Science and Technology",
    localName: "河南科技大学",
    city: "Luoyang",
    domains: ["haust.edu.cn"],
    logo: "/universities/haust.png",
    status: "preview",
  },
  {
    slug: "hpu",
    name: "Henan Polytechnic University",
    localName: "河南理工大学",
    city: "Jiaozuo",
    domains: ["hpu.edu.cn"],
    logo: "/universities/hpu.png",
    invertLogo: true,
    status: "preview",
  },
  {
    slug: "haut",
    name: "Henan University of Technology",
    localName: "河南工业大学",
    city: "Zhengzhou",
    domains: ["haut.edu.cn"],
    logo: "/universities/haut.png",
    invertLogo: true,
    status: "preview",
  },
  {
    slug: "zut",
    name: "Zhongyuan University of Technology",
    localName: "中原工学院",
    city: "Zhengzhou",
    domains: ["zut.edu.cn"],
    logo: "/universities/zut.png",
    invertLogo: true,
    status: "preview",
  },
  {
    slug: "zzuli",
    name: "Zhengzhou University of Light Industry",
    localName: "郑州轻工业大学",
    city: "Zhengzhou",
    domains: ["zzuli.edu.cn"],
    logo: "/universities/zzuli.png",
    invertLogo: true,
    status: "preview",
  },
  {
    slug: "huel",
    name: "Henan University of Economics and Law",
    localName: "河南财经政法大学",
    city: "Zhengzhou",
    domains: ["huel.edu.cn"],
    logo: "/universities/huel.png",
    status: "preview",
  },
  {
    slug: "henau",
    name: "Henan Agricultural University",
    localName: "河南农业大学",
    city: "Zhengzhou",
    domains: ["henau.edu.cn"],
    logo: "/universities/henau.png",
    status: "preview",
  },
  {
    slug: "htu",
    name: "Henan Normal University",
    localName: "河南师范大学",
    city: "Xinxiang",
    domains: ["htu.edu.cn"],
    logo: "/universities/htu.png",
    invertLogo: true,
    status: "preview",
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
  const domain = email.slice(at + 1).trim().toLowerCase();
  return university.domains.includes(domain);
}
