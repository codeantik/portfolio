// Tells Bing, Yandex, Naver and the other IndexNow engines which pages to read again. Run it once a content change is live.
const SITE = "https://codeantik.com";
const key = "64af809a3663714b594ace3379d08bfa"; // not a secret: public/<key>.txt proves the site is ours

const sitemap = await fetch(`${SITE}/sitemap.xml`);
const urlList = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
if (!urlList.length) throw new Error(`No addresses in the sitemap (${sitemap.status}).`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key, urlList }),
});
if (!res.ok) throw new Error(`IndexNow answered ${res.status}: ${await res.text()}`);
console.log(`Sent ${urlList.length} addresses (${res.status}).`);
