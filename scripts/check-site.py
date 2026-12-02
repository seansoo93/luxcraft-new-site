"""Check the production sitemap, page metadata, internal links and portfolio images."""
import json
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://www.luxcraft.sg"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.resources = []
        self.photos = set()
        self.json_ld = None
        self.h1_count = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1_count += 1
        if tag == "link" and a.get("rel") == "canonical":
            self.canonicals.append(a.get("href"))
        if tag == "script" and a.get("type") == "application/ld+json":
            self.json_ld = ""
        if tag in {"a", "link", "img", "script", "source", "form"}:
            self.resources.extend(a[key] for key in ("href", "src", "action") if a.get(key))
        if a.get("srcset"):
            self.resources.extend(entry.split()[0] for entry in a["srcset"].split(","))
        if "data-gallery-display" in a and not a.get("src"):
            raise ValueError("Project gallery has no initial image")
        if "data-portfolio-images" in a:
            photos = json.loads(a["data-portfolio-images"])
            self.resources.extend(photos)
            if "data-responsive-photos" in a:
                self.photos.update(photos)

    def handle_data(self, data):
        if self.json_ld is not None:
            self.json_ld += data

    def handle_endtag(self, tag):
        if tag == "script" and self.json_ld is not None:
            json.loads(self.json_ld)
            self.json_ld = None


@lru_cache(maxsize=None)
def directory_entries(folder):
    return {child.name for child in folder.iterdir()}


@lru_cache(maxsize=None)
def exact_file(path):
    # A case-insensitive development machine must catch broken Linux hosting paths.
    if not path.is_file():
        return False
    return all(part.name in directory_entries(part.parent)
               for part in (path, *path.parents) if part.is_relative_to(ROOT) and part != ROOT)


def canonical_path(page):
    path = "/" + page.relative_to(ROOT).as_posix()
    if path.endswith("/index.html"):
        return path.removesuffix("index.html")
    if path == "/blog.html":
        return "/blog/"
    return path.removesuffix(".html")


def main():
    pages = [ROOT / (name + ".html") for name in
             ("index", "about", "services", "portfolio", "contact", "blog", "privacy-policy", "gallery")]
    for directory in ("blog", "portfolio-pages", "services-pages", "consultation", "reno"):
        pages.extend((ROOT / directory).glob("*.html"))
    routes = {canonical_path(p): p for p in pages}
    sitemap = [node.text for node in ElementTree.parse(ROOT / "sitemap.xml").findall(".//{*}loc")]
    expected = {SITE + path for path in routes}
    errors = []
    if set(sitemap) != expected or len(sitemap) != len(expected):
        errors.append(f"Sitemap mismatch: {sorted(set(sitemap) ^ expected)}, {len(sitemap)} entries")
    photos = set()
    for route, file in routes.items():
        page = Page()
        try:
            page.feed(file.read_text())
            page.close()
        except (ValueError, IndexError) as error:
            errors.append(f"{route}: {error}")
            continue
        url = SITE + route
        if page.canonicals != [url] or page.h1_count != 1:
            errors.append(f"{route}: expected one matching canonical URL and one main heading")
        for resource in set(page.resources):
            target = urlsplit(urljoin(url, resource))
            if target.hostname not in ("www.luxcraft.sg", "luxcraft.sg"):
                continue
            path = unquote(target.path)
            if path not in routes and not exact_file(ROOT / path.lstrip("/")):
                errors.append(f"{route}: missing {resource}")
        photos.update(page.photos)
    for src in sorted(photos):
        for width in (160, 480, 960):
            preview = src.replace("/images/portfolio/", "/images/portfolio-preview/") + f"-{width}.webp"
            if not exact_file(ROOT / preview.lstrip("/")):
                errors.append(f"Missing preview {preview}. Run scripts/build-portfolio-previews.py.")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(routes)} canonical pages and sitemap entries, internal links, images, "
          f"structured data and three preview sizes for {len(photos)} photos.")


if __name__ == "__main__":
    main()
