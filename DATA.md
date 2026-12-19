# Data

## Collected

| File | What it is | How it was made |
| --- | --- | --- |
| `data/airtribune_registrations_<year>_cat2.csv`, 2023 to 2026 | One row per pilot entry in FAI Category 2 paragliding events on Airtribune that have finished: CIVL ID, CIVL ranking, gender, glider maker, model, size and certification. No names | `python3.11 scripts/collect_airtribune.py --year <year>` |
| `data/glider_classes.csv` | Glider model to class lookup: each normalised model, its majority class, how many entries agree and whether that is trusted | `python3.11 scripts/raw_stats.py data/airtribune_registrations_20*_cat2.csv` |
| `data/glider_lines.csv` | Two-liner or three-liner for each EN-D model with 3 or more entries, kept by hand. Each row says whether it was checked against a source (with the link) or not | By hand |
| `data/airtribune_stats_2023-2026_cat2.md` | Raw statistics: class share, CIVL ranking per class, season by season, pilots who flew more than one class, class share by ranking band, most flown D and CCC models, entries per event | Same command |

The page cache in `data/raw/` is not committed. Rerunning the collector uses the cache
unless `--refresh` is passed.

### Caveats

- **Registrations, not flights.** A row says a pilot entered with a wing, not how far or
  fast they flew. Task results are not yet available (see below).
- **The CIVL ranking is the one shown when the page was fetched** (December 2026), not
  the ranking at the event. Unranked pilots appear as 99999 in the source and are
  treated as unranked.
- **The ranking is more out of date the older the season**: a 2023 entry carries the
  pilot's December 2026 ranking.
- **Pilots type their glider and class themselves.** 384 of 14,433 entries had a class
  label that disagreed with their model's majority class and were corrected (for
  example a Zeno 2 entered as CCC). Common misspellings are merged through an alias
  table in `scripts/raw_stats.py`; a tail of rarer ones remains in the lookup.
- **39 of 189 events are missing**: 20 event pages no longer exist (HTTP 404) and 19
  had no pilot list. The collector lists them by name when it runs.

## First results (2023 to 2026, Category 2)

14,433 pilot entries from 150 events, 4,055 pilots.

The skill gap between the classes is large, which is why the corrections in parts 2
and 3 are needed:

| Class | Entries | Pilots | Median CIVL rank |
| --- | --- | --- | --- |
| C | 6,260 | 2,029 | 1,704 |
| D | 2,856 | 1,116 | 1,156 |
| CCC | 3,717 | 895 | 351 |

- **78% of top-300 entries were on CCC.** Among pilots ranked 301 to 1500 the split was
  41% C, 27% D and 31% CCC.
- **D is losing share to C**: from 27% of entries in 2023 to 14% in 2026, while C rose
  from 33% to 52%. CCC held at about a quarter.
- **256 pilots flew both D and CCC**, 192 of them moving up from D. They are the best
  material for part 2, since each pilot can be compared with themselves. 336 pilots
  flew both C and D.
- **Competition EN-D means two-liner.** 94% of EN-D entries were on two-liners (Zeno 2
  alone is 58%), 2% on three-liners and 4% unknown. Three-liners were 4% of D entries in
  2023 and none in 2026. Only 30 pilots entered a three-liner D, too few to compare
  three-liners separately from competition data.
- **Many events had D and CCC pilots in the same tasks**, which is what part 2 needs
  once task results can be read.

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
