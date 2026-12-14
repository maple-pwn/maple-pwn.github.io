"""Set native lazy loading and reserve space for local article images at build time."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

import imagesize


def dimensions(path):
    try:
        width, height = imagesize.get(path)
    except (ValueError, OSError):
        # Some SVGs specify only a viewBox, with no intrinsic pixel dimensions.
        if Path(path).suffix.lower() != ".svg":
            return None
        try:
            with open(path, "rb") as stream:
                _, root = next(ElementTree.iterparse(stream, events=["start"]))
            _, _, width, height = map(float, root.get("viewBox", "").replace(",", " ").split())
        except (ValueError, OSError, ElementTree.ParseError, StopIteration):
            return None
    if width > 0 and height > 0:
        return round(width), round(height)
    return None


class ArticleImages(HTMLParser):
    def __init__(self, page, files):
        super().__init__()
        self.page = page
        self.files = files
        self.insertions = []

    def handle_starttag(self, tag, attrs):
        if tag != "img":
            return
        attrs = dict(attrs)
        additions = {}
        if "loading" not in attrs:
            additions["loading"] = "lazy"
        if "decoding" not in attrs:
            additions["decoding"] = "async"

        src = urlsplit(attrs.get("src") or "")
        if not (src.scheme or src.netloc or "width" in attrs or "height" in attrs):
            path = urljoin("/" + self.page.url, unquote(src.path)).lstrip("/")
            image = self.files.get_file_from_path(path)
            if image and image.abs_src_path:
                size = dimensions(image.abs_src_path)
                if size:
                    additions.update(width=size[0], height=size[1])

        if additions:
            line, offset = self.getpos()
            text = "".join(f' {name}="{value}"' for name, value in additions.items())
            self.insertions.append((line - 1, offset + len("<img"), text))


def on_page_content(html, *, page, files, **kwargs):
    if "<img" not in html.lower():
        return html
    parser = ArticleImages(page, files)
    parser.feed(html)
    parser.close()
    # Preserve all original markup, including Markdown output and code samples.
    lines = html.split("\n")
    for i, pos, text in reversed(parser.insertions):
        lines[i] = lines[i][:pos] + text + lines[i][pos:]
    return "\n".join(lines)
