const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

if (process.argv.includes("build") && !process.env.NEXT_PUBLIC_SITE_URL)
  console.warn("NEXT_PUBLIC_SITE_URL is not set: the sitemap, canonical link and previews will point to localhost.");

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  output: process.env.STANDALONE ? "standalone" : undefined, // set by Dockerfile.prod
  async headers() {
    return [
      { source: "/:path*", headers: security },
      { source: "/(art|film|sound)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
    ];
  },
};

export default config;
