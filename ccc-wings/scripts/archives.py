"""The raw task archives kept in ~/data/jaap-para/igc/: where they are and what is in them.

fetch_igc.py writes them; build_tracks_alt.py and track_speeds.py read them. Most are
zips; a few events serve RAR archives, which are read with bsdtar (part of macOS).
"""

import subprocess
import tempfile
import zipfile
from collections.abc import Iterator
from pathlib import Path

from paths import archive_stem, igc_dir

FORMATS = {b"PK": ".zip", b"Rar!": ".rar"}
# Header pilot names that some loggers write when no name was set. The file name is used
# instead, or every such pilot in a task would collapse into one track.
NO_NAME = {"", "nil nkn", "nkn", "nil", "na", "n/a", "unknown", "pilot", "-"}


def pilot_name(header_name: str, member: str) -> str:
    """The IGC header's pilot name, or the file name when the header has none."""
    if header_name.strip().lower() in NO_NAME:
        return Path(member).name.split(".")[0].replace("_", " ")
    return header_name


def raw_path(slug: str, date: str, url: str) -> Path | None:
    """The kept archive for this task, whichever format it came in, or None."""
    base = igc_dir() / slug / archive_stem(date, url)
    return next((p for ext in FORMATS.values() if (p := base.with_suffix(ext)).exists()), None)


def igc_files(path: Path) -> Iterator[tuple[str, bytes]]:
    """(member name, contents) for every IGC file in a kept archive."""
    if path.suffix == ".zip":
        with zipfile.ZipFile(path) as z:
            for info in z.infolist():
                if info.filename.lower().endswith(".igc"):
                    yield info.filename, z.read(info)
        return
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["bsdtar", "-xf", str(path), "-C", tmp], check=True, capture_output=True)
        for f in sorted(Path(tmp).rglob("*")):
            if f.is_file() and f.name.lower().endswith(".igc"):
                yield str(f.relative_to(tmp)), f.read_bytes()
