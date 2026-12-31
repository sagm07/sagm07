// Runs Lighthouse twice, as a normal computer and as a phone with a processor slowed
// four times, and holds each to Google's "good" limits. Takes the middle of three runs.
//   node scripts/check_speed.js
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "../docs"), CLI = process.env.LIGHTHOUSE || path.join(process.cwd(), "node_modules/lighthouse/cli/index.js");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml" };
const LIMITS = { "largest-contentful-paint": ["LCP", 2500, "ms"], "cumulative-layout-shift": ["CLS", .1, ""], "total-blocking-time": ["blocking", 200, "ms"] };

if (process.argv[2] === "serve") {          // text is compressed, as it is on GitHub Pages
  http.createServer((q, r) => {
    const f = path.join(ROOT, path.normalize(q.url === "/" ? "/index.html" : q.url.split("?")[0])), type = TYPES[path.extname(f)];
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f); const head = { "Content-Type": type || "text/plain", "Cache-Control": "max-age=600" };
    if (/text|svg/.test(type)) { body = zlib.gzipSync(body); head["Content-Encoding"] = "gzip"; }
    r.writeHead(200, head); r.end(body);
  }).listen(8123);
} else {
  const server = require("child_process").spawn(process.execPath, [__filename, "serve"]); let failed = false;
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  try {
    for (const [name, flags] of [["computer", ["--preset=desktop"]], ["phone, 4x slower", ["--form-factor=mobile", "--throttling.cpuSlowdownMultiplier=4"]]]) {
      const runs = [1, 2, 3].map(() => JSON.parse(execFileSync(process.execPath, [CLI, "http://localhost:8123/", ...flags, "--quiet", "--output=json", "--chrome-flags=--headless=new --no-sandbox"], { maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] })));
      const middle = f => runs.map(f).sort((a, b) => a - b)[1];
      for (const [id, [label, limit, unit]] of Object.entries(LIMITS)) { const v = middle(r => r.audits[id].numericValue), ok = v <= limit; failed ||= !ok; console.log(ok ? "pass" : "FAIL", `${name}: ${label} ${+v.toFixed(3)}${unit}, limit ${limit}${unit}`); }
      console.log("     scores:", Object.keys(runs[0].categories).map(c => `${c} ${Math.round(middle(r => r.categories[c].score) * 100)}`).join(", "));
    }
  } finally { server.kill(); }
  process.exit(failed ? 1 : 0);
}
