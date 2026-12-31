"""Every link on both pages must open, and every local file they use must exist."""
import re, sys, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
bad, urls = [], set()
for page in ("README.md", "docs/index.html"):
    text, base = (ROOT / page).read_text(encoding="utf-8"), (ROOT / page).parent
    for ref in re.findall(r'(?:href|src|srcset)="([^"]+)"', text):
        if ref.startswith("https://"): urls.add(ref.split("#")[0])
        elif ref.startswith("#"): f'id="{ref[1:]}"' in text or bad.append(f"{page}: {ref}")
        elif not (base / ref.split("?")[0]).exists(): bad.append(f"{page}: {ref}")


def opens(url):
    for wait in (0, 3, 10):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "link-check"}), timeout=30) as r:
                return r.status < 400
        except urllib.error.HTTPError as err:
            if err.code == 404: return False
            if err.code in (403, 429): last = True      # the site is limiting robots, not missing
            else: last = False
        except OSError:
            last = False
    return last


bad += [u for u in sorted(urls) if not opens(u)]
print(f"{len(urls)} links checked")
sys.exit("Broken:\n" + "\n".join(bad) if bad else 0)
