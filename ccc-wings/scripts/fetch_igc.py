"""Download every task's track archive and keep it exactly as served.

Airtribune links a zip of every pilot's IGC file for each task ("Get the IGC"). This
saves those zips byte for byte under ~/data/jaap-para/igc/, so nothing in them is lost:
1 Hz fixes, both altitudes, the extension fields (on Airtribune's files ground speed,
wind and ground elevation), every header and the security record. Everything else is
built from these local files (build_tracks_alt.py, track_speeds.py).

Most archives are zips; a few events serve RAR archives instead, kept as .rar (read
with bsdtar, which ships with macOS). A download is kept only if it is complete: every
zip member passes its CRC check, or bsdtar can read the whole RAR. A transfer that broke
off is retried rather than saved. A link that serves anything else is kept as
<name>.unknown, so what it served can be looked at, and reported as failed.

Usage:
  poetry run python scripts/fetch_igc.py --all
  poetry run python scripts/fetch_igc.py --events bst2026
  poetry run python scripts/fetch_igc.py --all --refresh     # download again
"""

import argparse
import http.client
import io
import subprocess
import sys
import threading
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archives import FORMATS, raw_path  # noqa: E402
from paths import archive_stem, igc_dir, pages_dir  # noqa: E402
from track_speeds import Fetcher, atdata  # noqa: E402

WORKERS = 3     # parallel downloads, each spaced by its own Fetcher
RETRIES = 4     # transfers sometimes break off mid-download on a weak connection


def task_urls(slugs: list[str] | None) -> list[tuple[str, str, str]]:
    """(event slug, task date, archive URL) for every task archive on the cached pages."""
    out = []
    for page in sorted(pages_dir().glob("*.html")):
        if page.stem == "events-past" or (slugs and page.stem not in slugs):
            continue
        html = page.read_text(encoding="utf-8")
        out += [(page.stem, b.get("date", ""), i["url"]) for b in atdata(html, "blog") or []
                if b.get("type") == "task" for i in (b.get("tracks") or {}).get("inner", [])]
    return out


def check_archive(body: bytes, ext: str) -> str | None:
    """None if body is a complete archive, else why not."""
    if ext == ".zip":
        try:
            with zipfile.ZipFile(io.BytesIO(body)) as z:
                bad = z.testzip()
                return f"member {bad} fails its CRC check" if bad else None
        except zipfile.BadZipFile as exc:
            return str(exc)
    res = subprocess.run(["bsdtar", "-tf", "-"], input=body, capture_output=True)
    return None if res.returncode == 0 else f"bsdtar cannot read it: {res.stderr.decode()[:200]}"


def igc_count(body: bytes, ext: str) -> int:
    if ext == ".zip":
        with zipfile.ZipFile(io.BytesIO(body)) as z:
            names = [i.filename for i in z.infolist()]
    else:
        names = subprocess.run(["bsdtar", "-tf", "-"], input=body, capture_output=True,
                               check=True).stdout.decode("utf-8", "replace").splitlines()
    return sum(n.lower().endswith(".igc") for n in names)


def write_atomic(path: Path, body: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".part")
    tmp.write_bytes(body)
    tmp.replace(path)  # never leave a half-written file under the final name


_LOCAL = threading.local()


def fetch(slug: str, date: str, url: str) -> tuple[int, int]:
    """Download one archive and keep it. Returns (bytes, IGC files in it). Each worker
    thread has its own Fetcher, which spaces that thread's requests."""
    if not hasattr(_LOCAL, "fetcher"):
        _LOCAL.fetcher = Fetcher()
    fetcher = _LOCAL.fetcher
    base = igc_dir() / slug / archive_stem(date, url)
    why = "not tried"
    for attempt in range(RETRIES):
        try:
            body = fetcher.get(url)
        except (http.client.HTTPException, OSError) as exc:
            why = f"{type(exc).__name__}: {exc}"
        else:
            ext = next((e for magic, e in FORMATS.items() if body.startswith(magic)), None)
            if ext is None:
                # Not an archive at all: retrying will not change it. Keep what was served.
                write_atomic(base.with_suffix(".unknown"), body)
                raise ValueError(f"not a zip or RAR ({len(body)} bytes, kept as "
                                 f"{base.name}.unknown)")
            why = check_archive(body, ext)
            if why is None:
                write_atomic(base.with_suffix(ext), body)
                return len(body), igc_count(body, ext)
        time.sleep(10 * (attempt + 1))
    raise ValueError(f"gave up after {RETRIES} tries: {why}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--events", nargs="+")
    g.add_argument("--all", action="store_true")
    ap.add_argument("--refresh", action="store_true", help="download archives already kept")
    args = ap.parse_args()
    if not any(pages_dir().glob("*.html")):
        raise SystemExit(f"No cached event pages in {pages_dir()}: run collect_airtribune.py first")
    urls = task_urls(args.events)
    todo = [u for u in urls if args.refresh or raw_path(*u) is None]
    have = len(urls) - len(todo)
    print(f"Archives: {len(urls)}; already kept {have}; downloading {len(todo)} "
          f"with {WORKERS} workers into {igc_dir()}", flush=True)
    done, failed, total_bytes = 0, [], 0
    with ThreadPoolExecutor(WORKERS) as pool:
        futures = {pool.submit(fetch, *u): u for u in todo}
        for k, fut in enumerate(as_completed(futures), 1):
            slug, date, _ = futures[fut]
            try:
                size, n = fut.result()
                done += 1
                total_bytes += size
                print(f"[{k}/{len(todo)}] {slug} {date}: {n} IGC files, {size / 1e6:.1f} MB",
                      flush=True)
            except Exception as exc:  # report, never drop silently
                failed.append((slug, date, str(exc)))
                print(f"[{k}/{len(todo)}] {slug} {date}: FAILED {exc}", flush=True)
    print(f"Archives: {len(urls)}; downloaded {done} ({total_bytes / 1e9:.2f} GB), "
          f"already kept {have}, failed {len(failed)}")
    for f in failed:
        print("  failed:", *f)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
