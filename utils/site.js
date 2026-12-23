// The live address. Set NEXT_PUBLIC_SITE_URL when building; previews, the sitemap and search engines all use it.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
