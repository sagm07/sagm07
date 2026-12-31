// Opens the site in a real browser and fails on errors, overflow, accessibility
// problems, outside requests, or too much weight. Also tests it without scripts.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright"), axe = require.resolve(process.env.AXE || "axe-core");
const ROOT = path.resolve(__dirname, "../docs"), LIMIT = 1.5e6, types = { ".html": "text/html", ".js": "text/javascript", ".gif": "image/gif", ".png": "image/png", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml" };
const boxes = Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, "projects.json")))).filter(([k]) => k !== "pipeline").reduce((n, [, v]) => n + v.length, 0);
const fails = [], expect = (ok, message) => { console.log(ok ? "pass" : "FAIL", message); if (!ok) fails.push(message); };

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, q.url === "/" ? "index.html" : path.normalize(q.url.split("?")[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": types[path.extname(f)] || "text/plain" }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
  for (const [name, width, height] of [["phone", 390, 844], ["tablet", 820, 1100], ["desktop", 1440, 900]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, bypassCSP: false })).newPage(), errors = [], outside = [];
    page.on("pageerror", e => errors.push(e.message)); page.on("console", m => m.type() === "error" && !/favicon/.test(m.location().url) && errors.push(m.text()));
    page.on("request", r => { if (!r.url().startsWith(url) && !r.url().startsWith("data:")) outside.push(r.url()); });
    await page.goto(url, { waitUntil: "networkidle" }); await page.waitForTimeout(800);
    const bytes = await page.evaluate(() => [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")].reduce((n, r) => n + r.encodedBodySize, 0));
    expect(!errors.length, `${name}: no errors ${errors.join("; ")}`);
    expect(!outside.length, `${name}: no outside requests ${outside.join(" ")}`);
    expect(bytes < LIMIT, `${name}: ${(bytes / 1e6).toFixed(2)} MB, under ${LIMIT / 1e6} MB`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: nothing overflows sideways`);
    expect(await page.evaluate(() => document.documentElement.classList.contains("live")), `${name}: the universe comes alive`);
    const shut = await browser.newContext({ viewport: { width, height }, bypassCSP: true }), test = await shut.newPage();
    await test.goto(url, { waitUntil: "networkidle" }); await test.addScriptTag({ path: axe });
    const found = (await test.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] }))).violations;
    expect(!found.length, `${name}: accessibility (WCAG A and AA) ${found.map(v => v.id + " x" + v.nodes.length + " " + v.nodes[0].target).join("; ")}`);
  }
  const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage(); await plain.goto(url);
  expect(await plain.locator("a.box:visible, a.tile:visible").count() === boxes, `without scripts: all ${boxes} boxes still link out`);
  expect(await plain.locator("a.planet:visible").count() === 6 && await plain.locator("#still").evaluate(i => i.naturalWidth > 0), "without scripts: the universe still shows, with its six planets");
  await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
})();
