import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Cloudflare deployment for AcademiA+. The app keeps its normal Next.js
// server code (Supabase auth, server actions); OpenNext adapts it to Workers.
export default defineCloudflareConfig();
