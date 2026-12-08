/**
 * Zhengzhou University schools, from the list NK supplied on 7 Dec 2026.
 *
 * His list numbers 39 entries but names the School of International Education
 * twice (6 and 37), so there are 38 distinct schools. Nothing is merged beyond
 * that duplicate, and no school is renamed.
 *
 * Used on the sign-in screen: a faculty member picks the school they belong to
 * before entering their password, the same way everyone picks a university.
 */
export type School = { slug: string; name: string };

function school(slug: string, name: string): School {
  return { slug, name };
}

export const ZZU_SCHOOLS: School[] = [
  school("business", "School of Business"),
  school(
    "politics-public-admin",
    "School of Politics and Public Administration",
  ),
  school("law", "School of Law"),
  school(
    "chinese-language-literature",
    "School of Chinese Language and Literature",
  ),
  school("foreign-languages", "School of Foreign Languages"),
  school("international-education", "School of International Education"),
  school("history", "School of History"),
  school("journalism-communication", "School of Journalism and Communication"),
  school("management", "School of Management"),
  school("marxism", "School of Marxism"),
  school("philosophy", "School of Philosophy"),
  school("fine-arts", "School of Fine Arts"),
  school("music", "School of Music"),
  school("calligraphy", "School of Calligraphy"),
  school(
    "archaeology-cultural-heritage",
    "School of Archaeology and Cultural Heritage",
  ),
  school("physical-education", "Physical Education School"),
  school("henan-conservatory", "Henan Conservatory of Music"),
  school("tourism-management", "School of Tourism Management"),
  school("mathematics-statistics", "School of Mathematics and Statistics"),
  school("chemistry", "School of Chemistry"),
  school("physics", "School of Physics"),
  school(
    "electrical-information-engineering",
    "School of Electrical and Information Engineering",
  ),
  school(
    "computer-science-ai",
    "School of Computer Science and Artificial Intelligence",
  ),
  school("materials-science", "School of Materials Science and Engineering"),
  school("mechanical-power", "School of Mechanical and Power Engineering"),
  school(
    "water-conservancy-transportation",
    "School of Water Conservancy and Transportation",
  ),
  school("civil-engineering", "School of Civil Engineering"),
  school("chemical-engineering", "School of Chemical Engineering"),
  school("architecture", "School of Architecture"),
  school(
    "mechanics-safety-engineering",
    "School of Mechanics and Safety Engineering",
  ),
  school(
    "cyber-science-engineering",
    "School of Cyber Science and Engineering",
  ),
  school("ecology-environment", "School of Ecology and Environment"),
  school("geo-science-technology", "School of Geo-Science and Technology"),
  school("life-sciences", "School of Life Sciences"),
  school("agricultural-sciences", "School of Agricultural Sciences"),
  school("henan-medical-college", "Henan Medical College"),
  school("wellington-institute", "Wellington Institute"),
  school(
    "continuing-education",
    "School of Continuing Education and Cadre Training Center",
  ),
];

export function findSchool(slug: string | null | undefined): School | null {
  return ZZU_SCHOOLS.find((s) => s.slug === slug) ?? null;
}
