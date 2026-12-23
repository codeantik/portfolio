import next from "eslint-config-next/core-web-vitals";

const config = [{ ignores: [".next/**", ".cloudflare/**", ".vinext/**", "dist/**", "node_modules/**"] }, ...next];
export default config;
