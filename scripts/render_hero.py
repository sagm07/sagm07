"""Render the animated ASCII hero used in the profile README.

A trefoil knot is sampled as a 3D surface, rotated, projected through a z-buffer
and lit. Each frame's brightness is mapped to characters, then the frames are
stacked in one SVG and flipped through with CSS. No JavaScript, no web fonts.

    pip install numpy
    python scripts/render_hero.py
"""
from pathlib import Path
import numpy as np

COLS, ROWS, FRAMES, SECONDS = 62, 31, 36, 4.2
RAMP = ".,:;-=+*#%@"
OUT = Path(__file__).resolve().parent.parent / "assets"

THEMES = {
    "dark":  dict(ink="#f0f6fc", mid="#c3cbd4", dim="#7d8590", accent="#ff8a5b"),
    "light": dict(ink="#1f2328", mid="#59636e", dim="#8c959f", accent="#c2410c"),
}

NAME = [
    "███████╗ █████╗  ██████╗  █████╗ ██████╗ ██╗██╗  ██╗ █████╗ ",
    "██╔════╝██╔══██╗██╔════╝ ██╔══██╗██╔══██╗██║██║ ██╔╝██╔══██╗",
    "███████╗███████║██║  ███╗███████║██████╔╝██║█████╔╝ ███████║",
    "╚════██║██╔══██║██║   ██║██╔══██║██╔══██╗██║██╔═██╗ ██╔══██║",
    "███████║██║  ██║╚██████╔╝██║  ██║██║  ██║██║██║  ██╗██║  ██║",
    "╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝",
]


def knot_surface(nu=900, nv=70, radius=0.47):
    """Points and normals of a tube swept along a trefoil knot."""
    u = np.linspace(0, 2 * np.pi, nu, endpoint=False)

    def curve(t):
        return np.stack([np.sin(t) + 2 * np.sin(2 * t),
                         np.cos(t) - 2 * np.cos(2 * t),
                         -np.sin(3 * t)], -1)

    eps = 1e-3
    tangent = curve(u + eps) - curve(u - eps)
    tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    side = np.cross(tangent, [0, 0, 1.0])
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    up = np.cross(side, tangent)
    v = np.linspace(0, 2 * np.pi, nv, endpoint=False)[None, :, None]
    normal = np.cos(v) * side[:, None] + np.sin(v) * up[:, None]
    points = curve(u)[:, None] + radius * normal
    return points.reshape(-1, 3), normal.reshape(-1, 3)


def frame(points, normals, spin):
    """One frame: a grid of brightness values, 0 where there is nothing."""
    c, s = np.cos(spin), np.sin(spin)
    rz = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    a = np.radians(24)
    rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    rot = rx @ rz
    p, n = points @ rot.T, normals @ rot.T
    depth = 11 - p[:, 2]
    scale = 11 / depth
    x = np.round(COLS / 2 + p[:, 0] * scale * COLS / 7.6).astype(int)
    y = np.round(ROWS / 2 - p[:, 1] * scale * ROWS / 7.3).astype(int)
    light = np.array([-0.45, 0.65, 0.62])
    lit = np.clip(n @ (light / np.linalg.norm(light)), 0, 1) ** 0.9
    fog = np.clip((p[:, 2] + 3.4) / 6.8, 0, 1)
    value = np.clip(0.06 + lit * (0.45 + 0.55 * fog), 0.01, 1)
    ok = (x >= 0) & (x < COLS) & (y >= 0) & (y < ROWS)
    order = np.argsort(p[ok, 2])                 # far to near, near wins
    grid = np.zeros((ROWS, COLS))
    grid[y[ok][order], x[ok][order]] = value[ok][order]
    return grid


def frame_svg(grid, x0, y0, cw, ch):
    """Each row becomes up to three text runs, one per brightness tier."""
    chars = np.array(list(RAMP))[np.minimum((grid * len(RAMP)).astype(int), len(RAMP) - 1)]
    out = []
    for tier, (lo, hi) in {"d": (0, .3), "m": (.3, .68), "a": (.68, 2)}.items():
        for r in range(ROWS):
            mask = (grid[r] > lo) & (grid[r] <= hi)
            if not mask.any():
                continue
            i, j = np.flatnonzero(mask)[[0, -1]]
            run = "".join(chars[r, k] if mask[k] else "\u00a0" for k in range(i, j + 1))
            out.append(f'<text class="{tier}" x="{x0 + i * cw:.1f}" y="{y0 + r * ch:.1f}" '
                       f'textLength="{len(run) * cw:.1f}" lengthAdjust="spacingAndGlyphs">{run}</text>')
    return "".join(out)


def name_svg(x0, y0, cw, ch):
    """Draw the lettering as shapes, so it looks the same with any font."""
    blocks, lines = [], []
    g = 1.3
    for r, row in enumerate(NAME):
        for c, k in enumerate(row):
            x, y = x0 + c * cw, y0 + r * ch
            mx, my, X, Y = x + cw / 2, y + ch / 2, x + cw, y + ch
            if k == "█":
                blocks.append(f"M{x:.2f} {y:.2f}h{cw + .15:.2f}v{ch + .15:.2f}h-{cw + .15:.2f}z")
            elif k == "═":
                lines += [f"M{x:.2f} {my + d:.2f}H{X:.2f}" for d in (-g, g)]
            elif k == "║":
                lines += [f"M{mx + d:.2f} {y:.2f}V{Y:.2f}" for d in (-g, g)]
            elif k in "╔╗╚╝":
                sx = 1 if k in "╔╚" else -1        # which side the arm leaves on
                sy = 1 if k in "╔╗" else -1
                ex, ey = (X if sx > 0 else x), (Y if sy > 0 else y)
                for d in (-g, g):
                    lines.append(f"M{ex:.2f} {my + d * sy:.2f}H{mx + d * sx:.2f}V{ey:.2f}")
    return f'<path class="n" d="{"".join(blocks)}"/><path class="s" d="{"".join(lines)}"/>'


def render(theme, frames):
    t = THEMES[theme]
    w, h = 880, 312
    step = SECONDS / FRAMES
    body = "".join(
        f'<g class="f" style="animation-delay:{i * step - SECONDS:.3f}s">{frame_svg(g, 500, 24, 6.1, 9.9)}</g>'
        for i, g in enumerate(frames))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 10 {w} {h}" role="img" aria-labelledby="t">
<title id="t">Sagarika Mishra. AI agents, computer vision, distributed systems. Beside the name, a trefoil knot made of text characters turns slowly.</title>
<style>
text{{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace;font-size:10px;font-weight:700}}
.d{{fill:{t["dim"]}}}.m{{fill:{t["mid"]}}}.a{{fill:{t["accent"]}}}
.n{{fill:{t["ink"]}}}.s{{fill:none;stroke:{t["accent"]};stroke-width:.9}}
.l{{font-size:17px;font-weight:600;fill:{t["ink"]}}}.k{{font-size:17px;font-weight:600;fill:{t["accent"]}}}
.f{{visibility:hidden;animation:f {SECONDS}s step-end infinite}}
@keyframes f{{0%{{visibility:visible}}{100 / FRAMES:.4f}%{{visibility:hidden}}}}
@media (prefers-reduced-motion:reduce){{.f{{animation:none}}.f:first-of-type{{visibility:visible}}}}
</style>
{name_svg(8, 74, 7.7, 15.4)}
<text class="k" x="8" y="208">&gt;</text><text class="l" x="30" y="208">AI agents that show their evidence</text>
<text class="k" x="8" y="236">&gt;</text><text class="l" x="30" y="236">vision that finds depth in a webcam</text>
<text class="k" x="8" y="264">&gt;</text><text class="l" x="30" y="264">systems that survive a dead leader</text>
{body}
</svg>
'''


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    pts, nrm = knot_surface()
    # The knot has three-fold symmetry, so a third of a turn loops seamlessly.
    frames = [frame(pts, nrm, 2 * np.pi / 3 * i / FRAMES) for i in range(FRAMES)]
    for theme in THEMES:
        path = OUT / f"hero-{theme}.svg"
        path.write_text(render(theme, frames), encoding="utf-8")
        print(path.name, f"{path.stat().st_size / 1024:.0f} KB")
