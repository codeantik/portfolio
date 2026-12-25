import { SITE } from "@/utils/site";

// The photo of the 3D mystic shown until he is ready, shrunk by Cloudflare on the live site and served as it is elsewhere.
const src = "/art/mystic-still.webp";
const resized = (width) => `${SITE}/cdn-cgi/image/width=${width},quality=80,format=auto,onerror=redirect${src} ${width}w`;

export const still = SITE.startsWith("https://")
  ? { src, srcSet: [640, 896].map(resized).join(", "), sizes: "(max-width: 767px) 86vw, 42vw" }
  : { src };
