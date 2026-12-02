"""Build WebP photo sizes used by the portfolio grid and project viewers (requires cwebp)."""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class GallerySources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.photos = set()

    def handle_starttag(self, tag, attrs):
        sources = dict(attrs).get("data-portfolio-images")
        if sources:
            self.photos.update(json.loads(sources))


def build_photo(url):
    original = ROOT / url.lstrip("/")
    folder = ROOT / "assets/images/portfolio-preview" / original.parent.name
    folder.mkdir(parents=True, exist_ok=True)
    for width, quality in [(160, 72), (480, 80), (960, 84)]:
        preview = folder / f"{original.name}-{width}.webp"
        if preview.exists() and preview.stat().st_mtime_ns >= original.stat().st_mtime_ns:
            continue
        temporary = preview.with_suffix(".tmp")
        subprocess.run(["cwebp", "-quiet", "-resize", str(width), "0", "-q", str(quality),
                        str(original), "-o", str(temporary)], check=True)
        temporary.replace(preview)


if __name__ == "__main__":
    parser = GallerySources()
    for page in [ROOT / "portfolio.html", *sorted((ROOT / "portfolio-pages").glob("*.html"))]:
        parser.feed(page.read_text())
    with ThreadPoolExecutor(max_workers=4) as workers:
        list(workers.map(build_photo, sorted(parser.photos)))
    print(f"Built previews for {len(parser.photos)} photos.")
