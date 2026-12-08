import type { MetadataRoute } from "next";

/** Installable web app: the same responsive website, no separate native build. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AcademiA+ — Smart Campus Student Support System",
    short_name: "AcademiA+",
    description:
      "Attendance, notices, leave requests, documents and EMA support in one university workspace.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fa",
    theme_color: "#1d4ed8",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
