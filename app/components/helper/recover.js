// For the few seconds in which a deploy reaches some of Cloudflare's locations before others: a page can ask for a script
// that its location does not have yet, and the browser would remember that 404 for a year. This asks again and loads the page anew.
// It is put into the page as text, so it runs before the scripts it looks after.
function recover() {
  const missing = [];
  addEventListener("error", async ({ target }) => {
    const url = target?.src || target?.href;
    if (!url?.includes?.("/_next/static/")) return;
    const answer = await fetch(url).catch(() => {});
    if (answer?.status !== 404 || missing.push(url) > 1) return; // a dropped connection is not a missing file
    try {
      if (Date.now() - (sessionStorage.recovered ?? 0) < 30000) return; // once, not in circles
      sessionStorage.recovered = Date.now();
    } catch { return; }
    await new Promise((done) => setTimeout(done, 2000));
    await Promise.all(missing.map((file) => fetch(file, { cache: "reload" }))).then(() => location.reload(), () => {});
  }, true);
}

export const recovery = `(${recover})()`;
