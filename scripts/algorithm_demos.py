"""Load local interactive illustrations only on chapters which embed them."""
from hashlib import sha256
from pathlib import Path

from mkdocs.utils import get_relative_url


# Selection sort and quicksort each occur in two chapters.
SHARED = {"02": ["01.js"], "04": ["02.js"]}


def on_post_page(output, *, page, config, **kwargs):
    if 'class="algo-lab"' not in output:
        return None

    chapter = Path(page.file.src_uri).stem
    files = ["algorithms/lab.css", "algorithms/lab.js"]
    if page.file.src_uri.startswith("courses/networks/"):
        files.extend(["networks/sim.css", "networks/sim.js", f"networks/{chapter}.js"])
    else:
        files.extend("algorithms/" + name for name in [*SHARED.get(chapter, []), chapter + ".js"])
    tags = []
    for filename in files:
        path = "resources/" + filename
        data = (Path(config.docs_dir) / path).read_bytes()
        version = sha256(data).hexdigest()[:10]
        url = f"{get_relative_url(path, page.url)}?v={version}"
        if filename.endswith(".css"):
            tags.append(f'<link rel="stylesheet" href="{url}">')
        else:
            tags.append(f'<script defer src="{url}"></script>')
    return output.replace("</head>", "\n    ".join(tags) + "\n  </head>", 1)
