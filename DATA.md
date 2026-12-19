# Data

## Collected

| File | What it is | How it was made |
| --- | --- | --- |
| `data/airtribune_registrations_2025_cat2.csv` | One row per pilot entry in 36 FAI Category 2 paragliding events on Airtribune in 2025: CIVL ID, CIVL ranking, gender, glider maker, model, size and certification. No names | `python3.11 scripts/collect_airtribune.py --year 2025` |
| `data/glider_classes.csv` | Glider model to class lookup: each normalised model, its majority class, how many entries agree and whether that is trusted | `python3.11 scripts/raw_stats.py data/airtribune_registrations_2025_cat2.csv` |
| `data/airtribune_stats_2025_cat2.md` | First raw statistics: class share, CIVL ranking per class, class share by ranking band, most flown D and CCC models, entries per event | Same command |

The page cache in `data/raw/` is not committed. Rerunning the collector uses the cache
unless `--refresh` is passed.

### Caveats

- **Registrations, not flights.** A row says a pilot entered with a wing, not how far or
  fast they flew. Task results are not yet available (see below).
- **The CIVL ranking is the one shown when the page was fetched** (December 2026), not
  the ranking at the event. Unranked pilots appear as 99999 in the source and are
  treated as unranked.
- **Pilots type their glider and class themselves.** 83 of 3,612 entries had a class
  label that disagreed with their model's majority class and were corrected (for
  example a Zeno 2 entered as CCC). A tail of misspelt models remains in the lookup.
- **6 of 42 events had no pilot list** on their page and are missing: listed in the
  collector's output.

## First results (2025, Category 2)

The skill gap between the classes is large, which is why the corrections in parts 2
and 3 are needed:

| Class | Entries | Median CIVL rank |
| --- | --- | --- |
| C | 1,707 | 1,711 |
| D | 586 | 1,186 |
| CCC | 865 | 305 |

81% of top-300 pilots flew CCC; among pilots ranked 301 to 1500 the split was 46% C,
25% D, 28% CCC. Many events had both D and CCC pilots in the same tasks, which is what
part 2 needs once task results can be read.

## Sources and access

Checked on 2026-12-19. Only sources whose robots.txt allows it are collected
automatically.

| Source | What it has | Automated access |
| --- | --- | --- |
| Airtribune event pages | Pilot lists with glider, certification and CIVL ranking | Allowed. Collected |
| Airtribune `/api/` | Task results: distance, time, speed per pilot | Disallowed by robots.txt. Ask Airtribune (info@airtribune.com) |
| Airtribune task track archives | Zipped IGC tracks per task, linked as "Get the IGC" | Public files; speeds could be computed from tracks, but the task definitions come from the API |
| civlcomps.org | CIVL results and WPRS | robots.txt disallows everything. Ask CIVL |
| xc.highcloud.net (AirScore, used by Australian events) | Task results | robots.txt disallows everything |
| PWCA scoring | Task results | Allowed, but PWC is CCC only, so no D comparison |
| XContest | Free XC flights with glider | No documented public API. Ask XContest |
| DHV accident statistics | Yearly PDFs, glider class named per case | Public PDFs; no totals by class |
| Dust of the Universe | One test pilot's reviews and ratings of about 370 gliders | Allowed. Useful for checking classes and two-liner status, not flight statistics |
