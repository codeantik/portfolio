// Renders index.html to public/film/launch-hd.mp4, launch.mp4, launch-small.mp4, launch.vtt (captions) and launch-poster.jpg. macOS only (encode.swift uses AVFoundation).
// Needs playwright-core, which the site itself does not:  npm i --no-save playwright-core
//   node scripts/launch-video/capture.mjs                 the resume and fresh screenshots first (they aren't kept in git)
//   uv run --script scripts/launch-video/voice.py         only if voice.json changed, then
//   swift scripts/launch-video/words.swift                when each word is said
//   node scripts/launch-video/render.mjs                  full render
//   OUT=<folder> node scripts/launch-video/render.mjs     keeps the frames there; run again, it draws only those missing
//   node scripts/launch-video/render.mjs 1.5 7 12         just those seconds, as stills
//   node scripts/launch-video/render.mjs score            just the soundtrack
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url)), app = join(here, "../.."), { chromium } = createRequire(import.meta.url)("playwright-core");
const pub = process.env.PUB ?? join(app, "public/film"), FPS = 30, WORKERS = 4, out = process.env.OUT ?? mkdtempSync(join(tmpdir(), "launch-video-"));
mkdirSync(out, { recursive: true });
const types = { html: "text/html", js: "text/javascript", json: "application/json", wav: "audio/wav", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };
// The film plays the site's own character, so his code, model and three.js are served from the project itself.
const roots = { app: join(app, "app"), node_modules: join(app, "node_modules"), art: join(app, "public/art"), screens: process.env.SCREENS ?? join(here, "screens") };
const server = createServer(async (req, res) => {
  const file = normalize(decodeURIComponent(new URL(req.url, "http://local").pathname)).slice(1) || (process.env.PAGE ?? "index.html"), [root, ...rest] = file.split("/");
  if (req.method === "POST") { const parts = []; for await (const p of req) parts.push(p); writeFileSync(join(out, rest.join("/")), Buffer.concat(parts)); return res.writeHead(204).end(); }
  const path = roots[root] ? join(roots[root], ...rest) : join(here, file), found = existsSync(path) ? path : `${path}.js`; // the site's imports leave out ".js"
  try { const body = readFileSync(found); res.writeHead(200, { "content-type": types[found.split(".").pop()] ?? "application/octet-stream" }).end(body); } catch { console.error("missing", file); res.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((done) => server.once("listening", done));

const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
async function open() {
  const page = await context.newPage();
  page.on("pageerror", (e) => { console.error(e); process.exit(1); }); page.on("console", (m) => { if (m.type() === "error") console.error(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: "commit" });
  await page.waitForFunction(() => window.video, null, { timeout: 60_000 });
  return page;
}
// Sent as bytes: Chromium only lets go of the blobs when the page feels their weight, and runs out at 2 GB.
const shoot = (page, t, name, q = 0.95) => page.evaluate(async ([t, name, q]) => { window.video.seek(t); const b = await new Promise((r) => window.video.canvas.toBlob(r, "image/jpeg", q)); await fetch(`/out/${name}`, { method: "POST", body: await b.arrayBuffer() }); }, [t, name, q]);

const args = process.argv.slice(2), scoreOnly = args[0] === "score", stills = scoreOnly ? [] : args.map(Number), pages = await Promise.all(Array.from({ length: scoreOnly ? 1 : stills.length ? Math.min(3, stills.length) : WORKERS }, open));
const { seconds, poster } = await pages[0].evaluate(() => ({ seconds: window.video.seconds, poster: window.video.poster }));
const writeScore = async () => writeFileSync(join(out, "score.wav"), Buffer.from(await pages[0].evaluate(() => window.video.score()), "base64"));
let next = 0;
if (scoreOnly) await writeScore();
else if (stills.length) await Promise.all(pages.map(async (page) => { while (next < stills.length) { const t = stills[next++]; await shoot(page, t, `still-${t.toFixed(2).padStart(5, "0")}.jpg`, 0.9); } }));
else {
  const total = Math.round(seconds * FPS);
  await Promise.all(pages.map(async (page) => { while (next < total) { const from = next; next += 40; for (let i = from; i < Math.min(from + 40, total); i++) { const name = `f${String(i).padStart(5, "0")}.jpg`; if (!existsSync(join(out, name))) await shoot(page, i / FPS, name); } } }));
  await writeScore();
  const stamp = (t) => `00:${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(3).padStart(6, "0")}`;
  // One caption per sentence, from its first word on: a joke is not read before it is told.
  const spoken = await pages[0].evaluate(() => window.video.voice.map(({ at, seconds, text, words }) => ({ at, end: at + seconds, text, words }))), plain = (w) => w.toLowerCase().replace(/[^a-z]/g, "");
  const lines = spoken.flatMap(({ at, end, text, words }) => { let read = 0; return text.split(/(?<=[.?!]) (?=[A-Z])/).map((part, i, all) => {
    const guess = at + (end - at) * read / text.length, first = plain(part.split(" ")[0]), heard = words.filter(([w]) => plain(w).startsWith(first)).map(([, t]) => at + t).sort((a, b) => Math.abs(a - guess) - Math.abs(b - guess));
    read += part.length + 1; return { at: i ? heard[0] ?? guess : at, end: i < all.length - 1 ? Infinity : end + 0.4, text: part };
  }); });
  writeFileSync(join(pub, "launch.vtt"), `WEBVTT\n\n${lines.map((l, i) => `${stamp(l.at)} --> ${stamp(Math.min(l.end, lines[i + 1]?.at ?? seconds))}\n${l.text}\n`).join("\n")}`);
  await shoot(pages[0], poster, "poster.jpg", 0.92);
  execFileSync("sips", ["-Z", "1600", "-s", "formatOptions", "82", join(out, "poster.jpg"), "--out", join(pub, "launch-poster.jpg")], { stdio: "ignore" });
  if (!process.env.NOENC) execFileSync("swift", [join(here, "encode.swift"), out, String(total), String(FPS), pub], { stdio: "inherit" });
}
await browser.close(); server.close(); console.log(out);
