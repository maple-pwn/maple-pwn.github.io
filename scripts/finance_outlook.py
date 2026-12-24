"""Use the site's native collapsible notes and local charts only in the outlook."""
import re

from mkdocs.utils import get_relative_url


# A GitHub alert starts with "> [!NOTE]" on its own line. Its first bold
# line is the title, and every following quoted line belongs to the note.
NOTE = re.compile(
    r'^> \[!NOTE\]\n> \*\*(?P<title>[^"\n]+?)\*\*\n'
    r'(?P<body>(?:^>(?: [^\n]*)?(?:\n|$))+)', re.MULTILINE | re.IGNORECASE
)


def _native_note(match):
    title = match["title"]
    body = []
    for line in match["body"].splitlines():
        content = line[2:] if line.startswith("> ") else ""
        body.append("    " + content if content else "")
    return f'??? note "{title}"\n' + "\n".join(body).strip("\n") + "\n"


def on_page_markdown(markdown, *, page, **kwargs):
    if page.meta.get("finance_outlook") is True:
        return NOTE.sub(_native_note, markdown)


def on_post_page(output, *, page, **kwargs):
    if page.meta.get("finance_outlook") is True:
        path = get_relative_url("thinking/finance-2027-2028/outlook", page.url)
        includes = (f'<link rel="stylesheet" href="{path}.css?v=2">\n'
                    f'    <script defer src="{path}.js?v=2"></script>\n')
        return output.replace("</head>", includes + "  </head>", 1)
