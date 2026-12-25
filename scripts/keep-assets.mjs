// Carries the files of recent releases into this build, so a page opened before a deploy still finds its scripts after it.
// The live site lists its files, each with the last day it was part of a release, in _next/static/kept.json.
// shortcut: a release that goes live while the next one is already building is missed, matters only for deploys minutes apart.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://codeantik.com";
const OUT = ".cloudflare/output/v1/workers/default/assets/_next/static", LIST = "kept.json", DAYS = 30;
const now = Date.now();
const live = (path) => fetch(`${SITE}/_next/static/${path}`, { signal: AbortSignal.timeout(20000) });

const files = (await readdir(OUT, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(OUT.length + 1)).filter((f) => f !== LIST);
const kept = Object.fromEntries(files.map((f) => [f, now]));
let added = 0;
try {
  const answer = await live(`${LIST}?${now}`);
  if (!answer.ok) throw new Error(`${LIST}: ${answer.status}`);
  const old = Object.entries(await answer.json()).filter(([path, seen]) => !kept[path] && now - seen < DAYS * 864e5 && /^[\w./-]+$/.test(path) && !path.includes(".."));
  await Promise.all(old.map(async ([path, seen]) => {
    const file = await live(path);
    if (!file.ok) return console.warn(`Not kept, ${file.status}: ${path}`);
    await mkdir(dirname(join(OUT, path)), { recursive: true });
    await writeFile(join(OUT, path), Buffer.from(await file.arrayBuffer()));
    kept[path] = seen;
    added++;
  }));
} catch (error) {
  console.warn("Some files of earlier releases were not kept:", error.message); // a site that is down must still be deployable
}
await writeFile(join(OUT, LIST), JSON.stringify(kept));
console.log(`Kept ${added} files of earlier releases next to ${files.length} new ones.`);
