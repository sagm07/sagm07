"""Build the animated hero SVG: a name set in dots, and Sage beside it.

    node scripts/render_art.js frames
    python scripts/render_hero.py frames/cat.json path/to/BoldFont.ttf

The cat's dots come from the tour's 3D world. The result is one SVG with CSS
animation only: no scripts and no web fonts.
"""
import json, math, random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H, PITCH = 880, 360, 3.35
PINK, GREY = "#ff8ecb", "#b9b9c6"
random.seed(5)


def dots(points):
    return "".join(f"M{x:.1f} {y:.1f}h0" for x, y in points)


def word(text, font_path, size, x0, y0):
    font = ImageFont.truetype(font_path, size * 4)
    box = font.getbbox(text)
    img = Image.new("L", (box[2] + 8, box[3] + 8))
    ImageDraw.Draw(img).text((0, 0), text, font=font, fill=255)
    pts, step = [], PITCH * 4
    for r in range(int(img.height / step)):
        for c in range(int(img.width / step)):
            if img.getpixel((int((c + .5) * step), int((r + .5) * step))) > 120:
                pts.append((x0 + c * PITCH + (-.2 if c & 1 else .2), y0 + r * PITCH + (1.5 - r % 4) * .14))
    return pts


def star(x, y, size, delay, dur):
    return (f'<g transform="translate({x:.0f} {y:.0f}) scale({size / 60:.2f})"><g class="tw" style="animation-delay:-{delay:.1f}s;animation-duration:{dur:.1f}s">'
            '<circle r="20" fill="url(#g)"/><path fill="#fff" d="M-42-42Q-7-9 0-3Q7-9 42-42Q9-7 3 0Q9 7 42 42Q7 9 0 3Q-7 9-42 42Q-9 7-3 0Q-9-7-42-42Z"/></g></g>')


def main(cat_file, font):
    cat = json.loads(Path(cat_file).read_text())
    xs = [d[0] for f in cat for d in f]; ys = [d[1] for f in cat for d in f]
    dx, dy = W - 28 - max(xs), H - 22 - max(ys)
    cx, cy = (min(xs) + max(xs)) / 2 + dx - 20, 120

    # A network fanning out from behind the cat, with signals moving along it.
    lines, nodes, pulses = [], [], []
    for i in range(30):
        a = 2 * math.pi * (i + .35) / 30
        end = (cx + math.cos(a) * 760, cy + math.sin(a) * 760)
        for k in range(13, 90):
            u = (k / 90) ** 1.5
            x, y = cx + (end[0] - cx) * u, cy + (end[1] - cy) * u
            if 0 < x < W and 0 < y < H:
                lines.append((x, y))
        if i % 2 == 0:
            for r in (165, 330, 560):
                x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
                if 8 < x < W - 8 and 8 < y < H - 8 and not (x < 500 and 60 < y < 330):
                    nodes.append((x, y))
        if i % 3 == 0:
            pulses.append(f'<circle r="2" fill="{PINK}"><animateMotion dur="{5 + i % 7}s" begin="-{i % 5}s" repeatCount="indefinite" path="M{cx:.0f} {cy:.0f}L{end[0]:.0f} {end[1]:.0f}"/></circle>')

    frames = []
    n, seconds = len(cat), 2.4
    for i, f in enumerate(cat):
        groups = {"o": [], "p": [], "q": []}
        for x, y, light, colour in f:
            groups["p" if colour == 1 else "o" if light > .85 else "q"].append((x + dx, y + dy))
        body = "".join(f'<path class="{k}" d="{dots(v)}"/>' for k, v in groups.items() if v)
        frames.append(f'<g class="f" style="animation-delay:{i * seconds / n - 2 * seconds:.3f}s">{body}</g>')
    rows = {}                                    # black shape that hides the network behind the cat
    for x, y, *_ in (d for f in cat for d in f if d[2] > .85):
        a, b = rows.get(round(y), (x, x)); rows[round(y)] = min(a, x), max(b, x)
    mask = "".join(f"M{a + dx:.0f} {y + dy}H{b + dx:.0f}" for y, (a, b) in rows.items())
    edge = [(x + dx, y + dy) for x, y, light, colour in cat[0] if light > .9 and colour == 0]
    glints = [star(*random.choice(edge), random.uniform(8, 17), random.uniform(0, 4), random.uniform(1.6, 3.6)) for _ in range(26)]

    name = word("Sagarika", font, 112, 30, 26) + word("Mishra", font, 112, 30, 132)
    letters = [star(*random.choice(name), random.uniform(8, 18), random.uniform(0, 5), random.uniform(2, 4.5)) for _ in range(14)]
    sky = [star(x, y, s, d, 4.5) for x, y, s, d in ((846, 52, 44, 0), (812, 104, 14, 2), (520, 52, 34, 1.4), (500, 300, 16, 3), (560, 132, 12, .7))]

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="t">
<title id="t">Sagarika Mishra, in glowing dots. AI agents, computer vision, distributed systems. Sage, a sparkling dotted cat, sits beside the name and swishes her tail.</title>
<defs><radialGradient id="g"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<style>
path{{stroke-linecap:round;fill:none}}
.n{{stroke:#fff;stroke-width:2.7}}.o{{stroke:#fff;stroke-width:2.9}}.p{{stroke:{PINK};stroke-width:2.8}}.q{{stroke:#8f93ad;stroke-width:1.8}}.l{{stroke:#5d607a;stroke-width:1.1}}.h{{stroke:{GREY};stroke-width:7}}
text{{font:600 16.5px ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace;fill:#fff}}
.f{{visibility:hidden;animation:f {seconds}s step-end infinite alternate}}
@keyframes f{{0%{{visibility:visible}}{100 / n:.3f}%{{visibility:hidden}}100%{{visibility:hidden}}}}
.tw path{{fill:#fff}}.tw{{animation:w 3s ease-in-out infinite}}@keyframes w{{0%,100%{{opacity:.08;transform:scale(.55)}}50%{{opacity:1;transform:scale(1)}}}}
@media(prefers-reduced-motion:reduce){{.f,.tw{{animation:none}}#c .f:first-child{{visibility:visible}}.tw{{opacity:.7}}animateMotion{{display:none}}}}
</style>
<rect width="{W}" height="{H}" rx="18" fill="#000"/>
<path class="l" d="{dots(lines)}"/><path class="h" d="{dots(nodes)}"/>{"".join(pulses)}
<path stroke="#000" stroke-width="5" d="{mask}"/>
<g id="c">{"".join(frames)}</g>
<path stroke="#000" stroke-width="9" d="{dots(name)}"/><path class="n" d="{dots(name)}"/>
<text x="32" y="292" textLength="452">AI agents / computer vision / distributed systems</text>
{"".join(sky + letters + glints)}
</svg>
'''
    out = Path(__file__).resolve().parent.parent / "assets/hero.svg"
    out.write_text(svg, encoding="utf-8")
    print(out.name, f"{len(svg) / 1024:.0f} KB", len(name), "dots in the name")


main(*sys.argv[1:3])
