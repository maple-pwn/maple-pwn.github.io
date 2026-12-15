"""Exercise the blog's actual Markdown configuration without running a server."""

import unittest
from pathlib import Path
from xml.etree import ElementTree

from markdown import Markdown
from mkdocs.config import load_config


class MarkdownRendering(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        config_file = Path(__file__).resolve().parents[1] / "mkdocs.yml"
        cls.config = load_config(config_file=str(config_file))

    def render(self, source):
        md = Markdown(
            extensions=self.config.markdown_extensions,
            extension_configs=self.config.mdx_configs,
        )
        return ElementTree.fromstring(f"<article>{md.convert(source)}</article>")

    def test_inline_bold_and_literal_stars(self):
        article = self.render("中文**重点（示例）**接正文，**第二处**。\n\n`a ** b`")
        self.assertEqual([t.text for t in article.iter("strong")], ["重点（示例）", "第二处"])
        self.assertEqual(article.findtext("p/code"), "a ** b")

    def test_highlight_inside_chinese_text(self):
        article = self.render("记住==这一段==内容。比较运算写作 `a == b`。")
        self.assertEqual(article.findtext("p/mark"), "这一段")
        self.assertEqual(article.findtext("p/code"), "a == b")

    def test_mermaid_in_a_multiparagraph_tip(self):
        article = self.render("""!!! tip
    **第一段**

    第二段

    - 甲
    - 乙

    ```mermaid
    flowchart LR
        A --> B
    ```

后续正文""")
        tip = article.find("div[@class='admonition tip']")
        self.assertEqual(tip.findtext("p/strong"), "第一段")
        self.assertEqual(tip.findall("p")[-1].text, "第二段")
        self.assertEqual(len(tip.findall("ul/li")), 2)
        self.assertEqual(tip.findtext("div[@class='mermaid']"), "flowchart LR\n    A --> B")
        self.assertEqual(article.findtext("p"), "后续正文")

    def test_nested_details(self):
        article = self.render('''!!! note
    正文

    ??? tip "展开"
        补充说明

    仍在框内''')
        note = article.find("div[@class='admonition note']")
        self.assertEqual(note.findtext("details/summary"), "展开")
        self.assertEqual(note.findtext("details/p"), "补充说明")
        self.assertEqual(note.findall("p")[-1].text, "仍在框内")


if __name__ == "__main__":
    unittest.main()
