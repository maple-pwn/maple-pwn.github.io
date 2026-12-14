"""Check local resources and first-render dependencies after 'mkdocs build'."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

SITE = Path(__file__).resolve().parents[1] / "site"
LOCAL = {"oldmaple.top", "maple-pwn.github.io"}


class CheckPage(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.url = "/" + path.relative_to(SITE).as_posix()
        self.errors = []
        self.math = self.renderer = False
        self.images = 0
        self.article = False

    def fail(self, message):
        self.errors.append(f"{self.url} (line {self.getpos()[0]}): {message}")

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "article":
            self.article = True
        if tag == "img" and self.article:
            self.images += 1
            if attrs.get("loading") not in {"lazy", "eager"}:
                self.fail("missing image loading policy")
        if "arithmatex" in attrs.get("class", "").split():
            self.math = True
        if tag == "script" and "tex-mml-chtml.js" in attrs.get("src", ""):
            self.renderer = True

        for attribute in ("src", "href", "data-pdf-file"):
            value = attrs.get(attribute)
            if not value or value.startswith("#"):
                continue
            url = urlsplit(urljoin(self.url, value))
            if url.scheme and url.scheme not in {"http", "https"}:
                continue
            if url.netloc and url.hostname not in LOCAL:
                if tag == "script" or (tag == "link" and attrs.get("rel") == "stylesheet"):
                    self.fail(f"external load dependency {value}")
                continue
            path = SITE / unquote(url.path).lstrip("/")
            if not path.is_file() and not (path / "index.html").is_file():
                self.fail(f"missing file {value}")

    def handle_endtag(self, tag):
        if tag == "article":
            self.article = False


def main():
    if not (SITE / "index.html").is_file():
        raise SystemExit("Run mkdocs build --strict first.")
    errors = []
    documents = list(SITE.rglob("*.html"))
    images = math = 0
    for path in documents:
        page = CheckPage(path)
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        errors.extend(page.errors)
        if page.math != page.renderer:
            errors.append(f"{page.url}: MathJax does not match page content")
        images += page.images
        math += page.math
    for path in (SITE / "resources/css").glob("*.css"):
        for line in path.read_text(encoding="utf-8").splitlines():
            if "@import" in line and "//" in line:
                errors.append(f"{path.name}: external stylesheet import")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"OK: {len(documents)} HTML files, {images} article images, {math} math pages.")


if __name__ == "__main__":
    main()
