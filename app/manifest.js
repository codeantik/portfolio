export default function manifest() {
  return {
    name: "Ankit Singh",
    short_name: "Ankit Singh",
    description: "Portfolio of Ankit Singh, Lead Full Stack AI Engineer",
    id: "/",
    start_url: "/",
    lang: "en",
    categories: ["portfolio", "technology"],
    display: "standalone",
    background_color: "#150c18",
    theme_color: "#150c18",
    icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" })),
  };
}
