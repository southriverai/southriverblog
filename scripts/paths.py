"""Where jaap-para's data lives: outside the repo, next to ~/projects.

Everything the scripts download or generate goes under data_root(), by default
~/data/jaap-para (set JAAP_PARA_DATA to use another folder). Its README.md describes
the layout. The repo keeps the code, the hand-kept reference/glider_lines.csv, the
figures and the write-ups.
"""

import os
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def data_root() -> Path:
    """JAAP_PARA_DATA if set, else ~/data/jaap-para."""
    return Path(os.environ.get("JAAP_PARA_DATA") or Path.home() / "data" / "jaap-para")


def pages_dir() -> Path:
    """Cached Airtribune pages: events-past.html and one <slug>.html per event."""
    return data_root() / "airtribune"


def tracks_dir() -> Path:
    """Parsed task tracks: tracks/<event slug>/<task date>-<archive id>.json.gz."""
    return data_root() / "tracks"


def registrations_dir() -> Path:
    """Registration CSVs per season, the glider class lookup and the registration stats."""
    return data_root() / "registrations"


def speeds_dir() -> Path:
    """Per pilot-task speeds from the tracks, the task log and the speed report."""
    return data_root() / "speeds"


def lines_file() -> Path:
    """Two-liner or three-liner per EN-D model, kept by hand, so it stays in git."""
    return REPO / "reference" / "glider_lines.csv"
