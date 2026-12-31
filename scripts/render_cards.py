"""Draw the README's project boxes: art from the 3D engine, details below it.

    python scripts/render_cards.py frames path/to/fonts   (then ffmpeg makes the GIFs)
"""
import json, sys, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

frames, fonts = Path(sys.argv[1]), Path(sys.argv[2])
W, ART, H = 840, 315, 590
face = lambda name, size: ImageFont.truetype(str(fonts / f"Inter-{name}.otf"), size)
title, field, line, fact = face("ExtraBold", 50), face("Regular", 29), face("Regular", 32), face("SemiBold", 32)

for p in json.loads((Path(__file__).parent / "projects.json").read_text())["main"]:
    base = Image.new("RGB", (W, H), "#000")
    d = ImageDraw.Draw(base)
    d.text((38, ART + 4), p["name"], font=title, fill="#fff")
    d.text((38, ART + 66), p["field"], font=field, fill="#ff8ecb")
    for i, row in enumerate(textwrap.wrap(p["line"], 47)):
        d.text((38, ART + 114 + i * 42), row, font=line, fill="#c3c3cf")
    d.text((38, H - 66), p["fact"], font=fact, fill="#fff")
    # dotted frame
    r, step, pts = 34, 13, []
    for x in range(r + 8, W - r - 7, step): pts += [(x, 8), (x, H - 9)]
    for y in range(r + 8, H - r - 7, step): pts += [(8, y), (W - 9, y)]
    import math
    for cx, cy, a in ((r + 8, r + 8, 180), (W - r - 9, r + 8, 270), (W - r - 9, H - r - 9, 0), (r + 8, H - r - 9, 90)):
        pts += [(cx + r * math.cos(math.radians(a + k * 22.5)), cy + r * math.sin(math.radians(a + k * 22.5))) for k in range(5)]
    out = frames / ("card-" + p["art"]); out.mkdir(exist_ok=True)
    for n, f in enumerate(sorted((frames / p["art"]).glob("*.png"))):
        img = base.copy(); img.paste(Image.open(f).convert("RGB").resize((W, ART), Image.LANCZOS), (0, 0))
        q = ImageDraw.Draw(img)
        for x, y in pts: q.ellipse((x - 3, y - 3, x + 3, y + 3), fill="#fff")
        img.save(out / f"{n:03d}.png")
