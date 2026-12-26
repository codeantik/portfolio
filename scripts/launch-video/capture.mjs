// The resume and screenshots of the live projects, for index.html:  node scripts/launch-video/capture.mjs [job ...]
// Needs playwright-core (npm i --no-save playwright-core) and a Mac (resume.swift).
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire(import.meta.url)("playwright-core");
const OUT = process.env.SCREENS ?? join(here, "screens"), only = process.argv.slice(2), MOOD = "Cozy like Frieren", CLAIM = "The Great Wall of China is visible from space.";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(), rects = {};
const open = async (url, width = 1280, height = 800, scheme = "light") => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "reduce", serviceWorkers: "block" }), page = await context.newPage();
  page.setDefaultTimeout(20000); await page.route(/analytics|_vercel\/insights|cloudflareinsights/, (r) => r.fulfill({ status: 204, body: "" }));
  await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(3500); return page;
};
/** The screen while a sentence is being typed, two letters at a time: name00.jpg, name01.jpg, ... */
const typing = async (page, name, text) => { const parts = text.match(/..?/g); rects[name] = { n: parts.length }; for (let i = 0; i <= parts.length; i++) { if (i) await page.keyboard.type(parts[i - 1]); await page.screenshot({ path: `${OUT}/${name}${String(i).padStart(2, "0")}.jpg`, quality: 92 }); } };
const JOBS = {
  async picks() { // a real search: one mood goes in, whatever comes back is filmed
    const page = await open("https://nimecue.com/discover"); await page.getByRole("button", { name: /Build from scratch/ }).click(); const box = page.getByRole("textbox", { name: "Describe what you want" }); await box.click(); await page.waitForTimeout(500);
    await typing(page, "mood", MOOD); await page.locator("button[type=submit]").first().click(); await page.waitForTimeout(9000);
    await page.setViewportSize({ width: 1280, height: 1240 }); await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await page.addStyleTag({ content: "button[aria-label='Scroll to top']{display:none!important}" }); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/picks.png` });
  },
  async claim() { const page = await open("https://nocapz.fyi/", 1280, 1000), box = page.locator("textarea").first(); await box.click(); await page.waitForTimeout(400); await typing(page, "claim", CLAIM); }, // typed, not submitted: the check below is already published
  async proof() { const page = await open("https://nocapz.fyi/proof/3e2f3e62-91bc-4d21-9cd0-c17ebcfff87a", 860, 2300); await page.screenshot({ path: `${OUT}/proof.png` }); },
  resume() { console.log(execFileSync("swift", [join(here, "resume.swift"), join(here, "../../public/Ankit_Singh_Resume.pdf"), OUT]).toString().trim()); }, // the page itself, and where its words are
};
const done = await Promise.allSettled(Object.entries(JOBS).filter(([name]) => !only.length || only.includes(name)).map(async ([name, job]) => { try { await job(); console.log("ok", name); } catch (error) { console.log("FAILED", name, error.message.split("\n")[0]); throw error; } }));
let old = {}; try { old = JSON.parse(readFileSync(`${OUT}/rects.json`, "utf8")); } catch {}
writeFileSync(`${OUT}/rects.json`, JSON.stringify({ ...old, ...rects }, null, 1)); await browser.close(); process.exit(done.some((d) => d.status === "rejected") ? 1 : 0);
