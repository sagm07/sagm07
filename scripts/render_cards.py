"""Draw the README's project boxes: art from the 3D engine, details below it.

    python scripts/render_cards.py frames path/to/VT323.ttf   (then ffmpeg makes the GIFs)
"""
import json, sys, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

frames, font = Path(sys.argv[1]), Path(sys.argv[2])
W, ART, H = 840, 315, 590
face = lambda size: ImageFont.truetype(str(font), size)
title, field, line, fact, frame = face(76), face(42), face(42), face(42), face(32)

for p in json.loads((Path(__file__).parent / "projects.json").read_text())["main"]:
    base = Image.new("RGB", (W, H), "#000")
    d = ImageDraw.Draw(base)
    d.text((38, ART - 8), p["name"], font=face(min(76, int(76 * 745 / title.getlength(p["name"])))), fill="#fff")
    d.text((38, ART + 62), p["field"], font=field, fill="#ff8ecb")
    for i, row in enumerate(textwrap.wrap(p["line"], 44)):
        d.text((38, ART + 108 + i * 40), row, font=line, fill="#c3c3cf")
    d.text((38, H - 66), "> " + p["fact"], font=fact, fill="#fff")
    edge = ImageDraw.Draw(mask := Image.new("L", (W, H)))      # the ASCII frame
    n = 60; step = (W - 26) / n
    for y in (-8, H - 28):
        for i in range(n + 1): edge.text((6 + i * step, y), "+" if i in (0, n) else "-", font=frame, fill=255)
    for y in range(12, H - 34, 22):
        for x in (6, 6 + n * step): edge.text((x, y), "|", font=frame, fill=255)
    out = frames / ("card-" + p["art"]); out.mkdir(exist_ok=True)
    for n, f in enumerate(sorted((frames / p["art"]).glob("*.png"))):
        img = base.copy(); img.paste(Image.open(f).convert("RGB").resize((W, ART), Image.LANCZOS), (0, 0))
        img.paste("#fff", (0, 0), mask)
        img.save(out / f"{n:03d}.png")
