// Renders the README art from the same 3D engine the site uses.
//   npm install playwright && node scripts/render_art.js <output folder>
// Writes PNG frames per banner and the cat's dots as JSON; ffmpeg makes the GIFs.
const fs = require("fs"), path = require("path"), { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const out = path.resolve(process.argv[2] || "frames"), engine = path.resolve(__dirname, "../docs/world.js");
const banners = { streamforge: [1, 3.6, 9], bloop: [2, 0, 5.6], reconstruction: [3, 5, 12], solaros: [4, 1.5, 8], marine: [5, 1.5, 7.5], "4thrv": [6, .8, 6] };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
  const open = async (w, h, dpr = 1) => { const p = await browser.newPage({ viewport: { width: w, height: h } }); await p.addScriptTag({ path: engine }); await p.evaluate(e => { window.world = World(document.createElement("canvas"), e); }, { w, h, dpr }); return p; };
  const save = async (p, dir, n, t, state) => {
    const url = await p.evaluate(([t, s]) => { world.frame(t, s); return world.dataURL(); }, [t, state]);
    fs.mkdirSync(path.join(out, dir), { recursive: true }); fs.writeFileSync(path.join(out, dir, String(n).padStart(3, "0") + ".png"), Buffer.from(url.split(",")[1], "base64"));
  };
  let p = await open(880, 330);
  for (const [name, [stop, a, b]] of Object.entries(banners)) for (let n = 0; n < (b - a) * 10; n++) await save(p, name, n, a + n / 10, { mode: "solo", stop });
  p = await open(640, 520); const cat = [];
  for (let i = 0; i < 24; i++) cat.push(await p.evaluate(i => { world.frame(3.14 + i / 23 * 2.1, { mode: "cat", turn: -.42 }); return world.dots(); }, i));
  fs.writeFileSync(path.join(out, "cat.json"), JSON.stringify(cat));
  p = await open(1000, 900);                          // the still that shows before the first live frame
  await save(p, "still", 0, 0, { mode: "universe", cx: 500, cy: 387, size: 420, scroll: 0, plain: true });
  await browser.close();
})();
