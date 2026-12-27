"""Where jaap-para's data lives: outside the repo, next to ~/projects.

Everything the scripts download or generate goes under data_root(), by default
~/data/jaap-para (set JAAP_PARA_DATA to use another folder). Its README.md describes
the layout. The repo keeps only the code and the write-ups.
"""

import os
import re
from pathlib import Path

def data_root() -> Path:
    """JAAP_PARA_DATA if set, else ~/data/jaap-para."""
    return Path(os.environ.get("JAAP_PARA_DATA") or Path.home() / "data" / "jaap-para")


def pages_dir() -> Path:
    """Cached Airtribune pages: events-past.html and one <slug>.html per event."""
    return data_root() / "airtribune"


def tracks_dir() -> Path:
    """Parsed task tracks: tracks/<event slug>/<task date>-<archive id>.json.gz."""
    return data_root() / "tracks"


def igc_dir() -> Path:
    """Task track archives exactly as Airtribune serves them, never changed:
    igc/<event slug>/<task date>-<archive id>.zip. Everything built from tracks is
    derived from these."""
    return data_root() / "igc"


def archive_stem(date: str, url: str) -> str:
    """<task date>-<archive id>: the file name stem of one task's archive, shared by the
    raw zip in igc/ and the parsed caches in tracks/ and tracks_alt/."""
    return f"{date}-{re.sub(r'[^A-Za-z0-9]', '', url)[-24:]}"


def tracks_alt_dir() -> Path:
    """Task tracks with altitude, parsed from igc/ for incident detection:
    tracks_alt/<event slug>/<task date>-<archive id>.json.gz."""
    return data_root() / "tracks_alt"


def incidents_dir() -> Path:
    """Flight hours and incident candidates per pilot-task, and the incident report."""
    return data_root() / "incidents"


def registrations_dir() -> Path:
    """Registration CSVs per season, the glider class lookup and the registration stats."""
    return data_root() / "registrations"


def speeds_dir() -> Path:
    """Per pilot-task speeds from the tracks, the task log and the speed report."""
    return data_root() / "speeds"


def lines_file() -> Path:
    """Two-liner or three-liner per EN-D model, kept by hand with a source per row."""
    return data_root() / "reference" / "glider_lines.csv"


def figures_dir() -> Path:
    """Charts drawn by speed_plots.py."""
    return data_root() / "figures"
