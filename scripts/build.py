"""Build both pages from one file, scripts/projects.json.

    python scripts/build.py           write docs/index.html and README.md
    python scripts/build.py --check   fail if either page is out of date
Needs: pip install pyfiglet fonttools brotli pillow
"""
import base64, html, io, json, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from PIL import ImageFont
from ascii_text import paths, svg

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "scripts/projects.json").read_text(encoding="utf-8"))
HUB, AWS = "https://github.com/sagm07/", "https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html"
e = html.escape
NOTE = "This universe is a small system too. I review it against the six pillars of the {} It's my own review, not a certification."


def plain_font(file):
    font, out = TTFont(ROOT / "docs/art" / file), io.BytesIO()
    font.flavor = None
    font.save(out)
    out.seek(0)
    return ImageFont.truetype(out, 100, layout_engine=ImageFont.Layout.BASIC)


WIDTHS = plain_font("krona-one.woff2")


def link(p):
    return p.get("url") or HUB + p["repo"]


def heading(text):
    return f'<h2 aria-label="{e(text)}">' + "".join(svg(w.upper()) for w in text.split()) + "</h2>"


def tile(p):
    """A little CRT screen: what it does, its name in wide type, and a loading bar."""
    words = p.get("rows") or p["name"].replace("-", "- ").split()
    widest = max(WIDTHS.getlength(w) for w in words) / 100      # in ems, so the name can fill its tile
    lines = "".join(f"<p>{e(x.strip())}</p>" for x in re.findall(r".+?[.](?= |$)", p["line"]))
    name = " ".join(f"<span>{e(w)}</span>" for w in words) if " " in p["name"] else "".join(f"<span>{e(w)}</span>" for w in words)
    label = f'<p class="by">{e(p["project"])}</p>' if "project" in p else ""
    return (f'      <a class="tile {p["hue"]}" style="--n:{max(widest, 4.6):.2f}" href="{e(link(p))}"><div class="log">{lines}</div>'
            f'<div class="name"><h3>{name}</h3>{label}</div><div class="load" aria-hidden="true">{e(p["status"])}..<i></i></div></a>\n')


def small(items):
    return "".join(map(tile, items))


def band(title, intro, body, anchor=""):
    intro = f'    <p class="intro">{intro}</p>\n' if intro else ""
    return f'  <section class="band"{anchor}>\n    {heading(title)}\n{intro}{body}  </section>\n'


def site():
    main = "".join(f'''      <a class="box {p["hue"]}" href="{e(link(p))}">
      <picture style="display:contents"><source media="(prefers-reduced-motion:reduce)" srcset="art/{p["art"]}.png"><img src="art/{p["art"]}.webp" alt="" width="640" height="240" loading="lazy" decoding="async"></picture>
      <div><h3>{e(p["name"])}</h3><p class="field">{e(p["field"])}</p><p>{e(p["line"])}</p><p class="fact">{e(p["fact"])}</p></div>
    </a>
''' for p in DATA["main"])
    flow = '    <ol class="flow">' + "".join(f"<li>{e(a)}<span>{e(b)}</span></li>" for a, b in DATA["pipeline"]) + "</ol>\n"
    aws = f'<a href="{AWS}">AWS Well-Architected Framework</a>.'
    grid = lambda items, cls="": f'    <div class="grid{cls}">\n{small(items)}    </div>\n'
    cards = f'    <div class="grid main">\n{main}    </div>\n'
    planets = "".join(f'''    <a class="planet" style="--x:{p["wide"][0]};--y:{p["wide"][1]};--tx:{p["tall"][0]};--ty:{p["tall"][1]}" href="{e(link(p))}"><i data-c="{p["colour"]}"></i>{e(p["short"])}</a>\n''' for p in DATA["main"])
    face = lambda name, file: f"@font-face{{font-family:{name};src:url(data:font/woff2;base64,{base64.b64encode((ROOT / 'docs/art' / file).read_bytes()).decode()}) format('woff2')}}\n"
    font = face("VT323", "vt323.woff2") + face("Krona", "krona-one.woff2")
    bands = (band("My projects", "Every box opens its repository. More on my " + f'<a href="{HUB[:-1]}">GitHub profile</a>.', cards, ' id="projects"') + band("How I built it", NOTE.format(aws), flow + grid(DATA["pillars"], " six"), ' id="built"')
             + band("How I design systems", "Each principle opens the lines of code that apply it.", grid(DATA["principles"]))
             + band("Further out", "", grid(DATA["rest"])))
    return {"planets": planets, "bands": bands, "font": font}


def readme():
    row = lambda *cells: "| " + " | ".join(f"<samp>{c}</samp>" for c in cells) + " |"
    table = lambda head, rows: "\n".join([row(*head), "| " + " | ".join([":--"] * len(head)) + " |", *rows]) + "\n"
    a = lambda text, url: f'<a href="{e(url)}">{e(text)}</a>'
    main = "\n".join(f'''<a href="{e(link(p))}"><img src="assets/{p["art"]}.gif" width="410" alt="{e(p["name"])}, {e(p["field"].lower())}. {e(p["line"])} {e(p["fact"])}."></a>''' for p in DATA["main"]) + "\n"
    names = [n for n, _ in DATA["pipeline"]]
    built = (f'''<h2><img src="assets/h-built.svg" width="100%" alt="How I built it"></h2>\n\n<samp>{NOTE.format(a("AWS Well-Architected Framework", AWS) + ".")}</samp>\n\n```text\n {" --> ".join(names)}\n```\n\n'''
             + table(["Pillar", "In this universe"], [row(f"<b>{a(p['name'], p['url'])}</b>", e(p["line"], False)) for p in DATA["pillars"]]))
    return {"main": main, "built": built,
            "principles": table(["Principle", "In practice", "See it in"], [row(f"<b>{e(p['name'])}</b>", e(p["line"], False), a(p["project"], p["url"])) for p in DATA["principles"]]),
            "rest": table(["Project", "What it is"], [row(a(p["name"], link(p)), e(p["line"], False)) for p in DATA["rest"]])}


def banner(text):
    b, l, w, _ = paths(text.upper(), 0, 0, 6.1, 12.6)
    s = min(1, 836 / w)
    scan = "".join(f"M0 {y}H880" for y in range(3, 104, 4))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 104" role="img"><title>{e(text)}</title><rect width="880" height="104" fill="#000"/>'
            f'<g transform="translate(22 {14 + 38 * (1 - s):.0f}) scale({s:.3f})"><path fill="#fff" d="{b}"/><path fill="none" stroke="#ff8ecb" d="{l}"/></g>'
            f'<path stroke="#000" stroke-opacity=".28" stroke-width="1.6" d="{scan}"/></svg>')


def fill(path, parts):
    text = (ROOT / path).read_text(encoding="utf-8")
    for name, body in parts.items():
        text, n = re.subn(rf"((?:<!--|/\*) build:{name} (?:-->|\*/)\n).*?((?:<!--|/\*) /build (?:-->|\*/))", lambda m: m[1] + body + m[2], text, flags=re.S)
        assert n == 1, f"{path}: expected one '{name}' section, found {n}"
    return text


if __name__ == "__main__":
    pages = {"docs/index.html": fill("docs/index.html", site()), "README.md": fill("README.md", readme())}
    for slug, text in {"universe": "My universe", "built": "How I built it", "design": "How I design systems", "further": "Further out", "toolbox": "Toolbox"}.items():
        pages[f"assets/h-{slug}.svg"] = banner(text)
    stale = [p for p, new in pages.items() if not (ROOT / p).exists() or (ROOT / p).read_text(encoding="utf-8") != new]
    if "--check" in sys.argv:
        sys.exit(f"Out of date, run scripts/build.py: {', '.join(stale)}" if stale else 0)
    for p in stale:
        (ROOT / p).write_text(pages[p], encoding="utf-8")
    print("wrote", ", ".join(stale) or "nothing, all up to date")
