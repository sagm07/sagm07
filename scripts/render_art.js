// Renders the README art from the same 3D world the tour runs in.
//   npm install playwright && node scripts/render_art.js <output folder>
// Writes PNG frames per banner and the cat's dots as JSON; ffmpeg makes the GIFs.
const fs = require("fs"), path = require("path"), { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const out = path.resolve(process.argv[2] || "frames"), page = "file://" + path.resolve(__dirname, "../docs/index.html");
const banners = { streamforge: [1, 3.6, 9], bloop: [2, 0, 5.6], reconstruction: [3, 0, 8], solaros: [4, 1.5, 8], marine: [5, 1.5, 7.5], "4thrv": [6, .8, 6] };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
  const open = async (width, height) => { const p = await browser.newPage({ viewport: { width, height } }); await p.goto(page); await p.evaluate(() => { world.paused = true; }); return p; };
  const save = async (p, dir, n, t, state) => {
    const url = await p.evaluate(([t, s]) => { world.frame(t, s); return document.getElementById("view").toDataURL(); }, [t, state]);
    fs.mkdirSync(path.join(out, dir), { recursive: true }); fs.writeFileSync(path.join(out, dir, String(n).padStart(3, "0") + ".png"), Buffer.from(url.split(",")[1], "base64"));
  };
  let p = await open(880, 220);
  for (const [name, [stop, a, b]] of Object.entries(banners)) for (let n = 0; n < (b - a) * 10; n++)
    await save(p, name, n, a + n / 10, { from: stop, to: stop, k: 1, solo: true, talk: false, pad: 0 });
  p = await open(880, 460); let n = 0, t = .2; const still = { solo: false, pad: -.02, k: 1 };
  for (const stop of [1, 2, 3]) {
    for (let i = 0; i < 24; i++) await save(p, "tour", n++, t += .1, { ...still, from: stop, to: stop, talk: true });
    if (stop < 3) for (let i = 1; i < 26; i++) await save(p, "tour", n++, t += .1, { ...still, from: stop, to: stop + 1, k: i / 26, talk: false });
  }
  p = await open(640, 520); const cat = [];
  for (let i = 0; i < 24; i++) cat.push(await p.evaluate(i => { world.frame(3.14 + i / 23 * 2.1, { cat: true, turn: -.42, pad: -.06, talk: false }); return world.dots(); }, i));
  fs.writeFileSync(path.join(out, "cat.json"), JSON.stringify(cat));
  await browser.close();
})();
