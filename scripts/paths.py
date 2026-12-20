"""Where the large local data lives: outside the repo, next to ~/projects.

The page cache and the track cache run to hundreds of megabytes and can be downloaded
again, so they stay out of git. The repo keeps the derived files under data/.
"""

import os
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
