"""The blog page's outline must match its section headers, in both versions of the page."""

import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from blog_page import outline  # noqa: E402
from blog_reader import reader  # noqa: E402


def heads(page: str) -> list[tuple[str, str]]:
    return re.findall(r'<section id="([^"]+)".*?<h2>(.*?)</h2>', page, re.S)


def links(page: str) -> list[tuple[str, str]]:
    return re.findall(r'<a href="#([^"]+)">(.*?)</a>', page.split("<nav", 1)[1].split("</nav>", 1)[0])


class Outline(unittest.TestCase):
    def setUp(self):
        self.page = (ROOT / "blog" / "are-ccc-wings-dumb.html").read_text(encoding="utf-8")

    def test_outline_matches_headers(self):
        self.assertEqual(links(self.page), heads(self.page))

    def test_reader_outline_matches_headers(self):
        page = reader(self.page)
        self.assertEqual(links(page), heads(page))
        self.assertNotIn("todo", dict(links(page)))

    def test_changed_header_reaches_the_outline(self):
        page = outline(self.page.replace("<h2>Verdict</h2>", "<h2>My verdict</h2>"))
        self.assertIn(("s9", "My verdict"), links(page))


if __name__ == "__main__":
    unittest.main()
