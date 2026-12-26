// The live address. Set NEXT_PUBLIC_SITE_URL when building; previews, the sitemap and search engines all use it.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// The day the content last changed, for search engines. Move it with the content, not on every deploy, or they stop trusting it.
export const UPDATED = "2026-12-25";
