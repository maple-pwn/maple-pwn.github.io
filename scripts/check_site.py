"""Check local resources and first-render dependencies after 'mkdocs build'."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

SITE = Path(__file__).resolve().parents[1] / "site"
LOCAL = {"oldmaple.top", "maple-pwn.github.io"}
DIAGRAM_SCRIPTS = ["mermaid.min.js", "diagrams.js"]


class CheckPage(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.url = "/" + path.relative_to(SITE).as_posix()
        self.errors = []
        self.math = self.renderer = False
        self.diagrams = 0
        self.diagram_scripts = []
        self.images = 0
        self.article = False
        self.anchors = set()
        self.section_links = []

    def fail(self, message):
        self.errors.append(f"{self.url} (line {self.getpos()[0]}): {message}")

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.anchors.add(attrs["id"])
        if tag == "a" and attrs.get("name"):
            self.anchors.add(attrs["name"])
        if tag == "article":
            self.article = True
        if tag == "img" and self.article:
            self.images += 1
            if attrs.get("loading") not in {"lazy", "eager"}:
                self.fail("missing image loading policy")
        classes = attrs.get("class", "").split()
        if "arithmatex" in classes:
            self.math = True
        if self.article and "mermaid" in classes:
            if tag != "div":
                self.fail("expected a div for the local Mermaid renderer")
            self.diagrams += 1
        if tag == "script" and attrs.get("src"):
            name = Path(urlsplit(attrs["src"]).path).name
            if name == "tex-mml-chtml.js":
                self.renderer = True
            if name in DIAGRAM_SCRIPTS:
                self.diagram_scripts.append(name)

        for attribute in ("src", "href", "data-pdf-file"):
            value = attrs.get(attribute)
            if not value:
                continue
            url = urlsplit(urljoin(self.url, value))
            if url.scheme and url.scheme not in {"http", "https"}:
                continue
            if url.netloc and url.hostname not in LOCAL:
                if tag == "script" or (tag == "link" and attrs.get("rel") == "stylesheet"):
                    self.fail(f"external load dependency {value}")
                continue
            path = SITE / unquote(url.path).lstrip("/")
            if path.is_dir():
                path = path / "index.html"
            if not path.is_file():
                self.fail(f"missing file {value}")
            elif self.article and tag == "a" and url.fragment and path.suffix == ".html":
                self.section_links.append((path, unquote(url.fragment), self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag == "article":
            self.article = False


def main():
    if not (SITE / "index.html").is_file():
        raise SystemExit("Run mkdocs build --strict first.")
    errors = []
    documents = list(SITE.rglob("*.html"))
    anchors = {}
    links = []
    images = math = diagrams = 0
    for path in documents:
        page = CheckPage(path)
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        errors.extend(page.errors)
        anchors[path] = page.anchors
        links.extend((page.url, *link) for link in page.section_links)
        if page.math != page.renderer:
            errors.append(f"{page.url}: MathJax does not match page content")
        if page.diagram_scripts != (DIAGRAM_SCRIPTS if page.diagrams else []):
            errors.append(f"{page.url}: check Mermaid scripts and loading order")
        images += page.images
        math += page.math
        diagrams += page.diagrams
    for source, target, fragment, line in links:
        if fragment not in anchors[target]:
            errors.append(f"{source} (line {line}): missing section {target.relative_to(SITE)}#{fragment}")
    for path in (SITE / "resources/css").glob("*.css"):
        for line in path.read_text(encoding="utf-8").splitlines():
            if "@import" in line and "//" in line:
                errors.append(f"{path.name}: external stylesheet import")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"OK: {len(documents)} HTML files, {images} article images, "
          f"{math} math pages, {diagrams} Mermaid diagrams, {len(links)} section links.")


if __name__ == "__main__":
    main()
