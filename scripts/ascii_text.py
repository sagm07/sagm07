"""Turn words into ASCII block lettering, drawn as SVG shapes so that every
device shows the same thing. Blocks are one path, the double-line shadow another.
    pip install pyfiglet
"""
import pyfiglet

CW, CH = 8, 16


def grid(text):
    rows = pyfiglet.figlet_format(text, font="ansi_shadow", width=400).split("\n")
    rows = [r for r in rows if r.strip()]
    width = max(len(r.rstrip()) for r in rows)
    return [r.ljust(width)[:width] for r in rows]


def paths(text, x0=0, y0=0, cw=CW, ch=CH):
    rows, blocks, lines, g = grid(text), [], [], cw * .17
    for r, row in enumerate(rows):
        for c, k in enumerate(row):
            x, y = x0 + c * cw, y0 + r * ch
            mx, my, X, Y = x + cw / 2, y + ch / 2, x + cw, y + ch
            if k == "█":
                blocks.append(f"M{x:.1f} {y:.1f}h{cw + .2:.1f}v{ch + .2:.1f}h-{cw + .2:.1f}z")
            elif k == "═":
                lines += [f"M{x:.1f} {my + d:.1f}H{X:.1f}" for d in (-g, g)]
            elif k == "║":
                lines += [f"M{mx + d:.1f} {y:.1f}V{Y:.1f}" for d in (-g, g)]
            elif k in "╔╗╚╝":
                sx, sy = (1 if k in "╔╚" else -1), (1 if k in "╔╗" else -1)
                ex, ey = (X if sx > 0 else x), (Y if sy > 0 else y)
                lines += [f"M{ex:.1f} {my + d * sy:.1f}H{mx + d * sx:.1f}V{ey:.1f}" for d in (-g, g)]
    return "".join(blocks), "".join(lines), len(rows[0]) * cw, len(rows) * ch


def svg(text, cls="word"):
    b, l, w, h = paths(text)
    return f'<svg class="{cls}" viewBox="0 0 {w} {h}" width="{w}" height="{h}" aria-hidden="true"><path class="b" d="{b}"/><path class="s" d="{l}"/></svg>'
