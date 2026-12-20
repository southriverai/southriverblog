# Data

## Collected

| File | What it is | How it was made |
| --- | --- | --- |
| `data/airtribune_registrations_<year>_cat2.csv`, 2023 to 2026 | One row per pilot entry in FAI Category 2 paragliding events on Airtribune that have finished: CIVL ID, CIVL ranking, gender, glider maker, model, size and certification | `poetry run python scripts/collect_airtribune.py --year <year>` |
| `data/glider_classes.csv` | Glider model to class lookup: each normalised model, its majority class, how many entries agree and whether that is trusted | `poetry run python scripts/raw_stats.py data/airtribune_registrations_20*_cat2.csv` |
| `data/glider_lines.csv` | Two-liner or three-liner for each EN-D model with 3 or more entries, kept by hand. Each row says whether it was checked against a source (with the link) or not | By hand |
| `data/airtribune_stats_2023-2026_cat2.md` | Raw statistics: class share, CIVL ranking per class, season by season, pilots who flew more than one class, class share by ranking band, most flown D and CCC models, entries per event | Same command |
| `data/track_speeds.csv` | One row per pilot per task, from the tracks: CIVL ID, glider class and model, rebuilt course length, `outcome` (`timed`, or `landed_out` before 80% of the course), how far the pilot got (`reached_frac`, `reached_km`), and for timed pilots the on-course speed and speed relative to the task median | `poetry run python scripts/track_speeds.py --all` |
| `data/track_speeds.log.tsv` | What happened to each task archive: analysed, or why it was skipped | Same command |
| `data/track_speeds_report.md` | Speed by class: raw, per pilot, skill-adjusted km/h, ranking places from switching, by CIVL ranking, within pilot, and the code that computes it | `poetry run python scripts/speed_model.py data/track_speeds.csv` |
| `figures/speed_cloud_by_rank.png`, `figures/pilots_on_both.png` | Every timed pilot-task by CIVL ranking; each pilot timed on both two-liner D and CCC | `poetry run python scripts/speed_plots.py data/track_speeds.csv` |

The page cache (46 MB) and the track cache (443 MB) are too large for git and live
outside the repo, in `~/data/jaap-para/` (or wherever `JAAP_PARA_DATA` points; see
`scripts/paths.py`). That folder's `README.md` describes its layout. Both caches can
be downloaded again; the collectors reuse them unless `--refresh` is passed.

### Caveats

- **Registrations, not flights.** A row says a pilot entered with a wing, not how far or
  fast they flew. Speeds come from the tracks instead (see Speed from tracks).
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

## Speed from tracks (2023 to 2026, Category 2)

Task results sit behind Airtribune's closed `/api/`, but each task's tracks are public
zip archives. `scripts/track_speeds.py` downloads them and works out speeds itself.

**Method.** Each task's course is rebuilt from the tracks, since the task definition is
not available. Goal is the densest cluster of landings among pilots who flew far;
the route is the track of the first pilot to arrive there, thinned to a point every
500 m. Every pilot's progress along that route is followed through time, and their
on-course speed is measured between 30% and 80% of it, which leaves out the start
gate and the final glide. Speed is then divided by the task's median, so tasks of
different difficulty can be compared. Tracks are matched to registrations by name and
written with the pilot's CIVL ID.

**Coverage.** 534 task archives from 117 events. 371 tasks were analysed and 163
skipped: 77 had too few usable tracks, 24 gave an implausible median speed (a bomb-out
day), 23 had no goal cluster, 22 rebuilt a course under 30 km, 13 had too few pilots
reach 80% of it and 4 archives were broken. The result is 37,195 pilot-tasks from
98 events, 26,064 of them timed, from 3,085 pilots. 2,618 of 39,813 tracks (7%) could
not be matched to a registration.

**Results.** The full numbers are in
[data/track_speeds_report.md](data/track_speeds_report.md).

| Measure | CCC compared with two-liner D |
| --- | --- |
| Raw, median speed ratio | +2.5% (1.018 against 0.993) |
| Same pilot on both, per-pilot model with a yearly improvement trend (536 pilots who flew more than one class) | **+0.9% (-1.0% to +2.8%)** |
| Same pilot on both, plain average (176 pilots) | +2.0% (-1.6% to +5.8%); 103 of 176 faster on CCC |
| Pilots of the same CIVL ranking (cross-check) | +2.6% (+1.2% to +3.9%) |
| Same pilot, land-outs counted: place in each task's whole field, in speed terms (581 pilots) | +0.8% (-0.7% to +2.3%) |
| Same pilot, chance of finishing the timed stretch | +0.8 points (-1.8 to +3.3) |

The same pilot put on each wing, on a task whose median pilot flies 30.0 km/h:

| Pilot | Two-liner D | CCC | C |
| --- | --- | --- | --- |
| Median | 28.8 km/h | 29.1 km/h | 29.6 km/h |
| Top quarter | 31.2 km/h | 31.4 km/h | 32.0 km/h |
| Top 10% | 33.8 km/h | 34.1 km/h | 34.7 km/h |

- **On course, a CCC wing makes the same pilot at most about 3% faster than a
  two-liner D, and the best estimate is about 1%.** Every method puts it between 0% and
  3%; none finds a large gap.
- **CCC pilots finish more often**: 80% of CCC pilot-tasks reached 80% of the course,
  against 72% on two-liner D. This is not yet corrected for skill.
- **Switching to CCC and the CIVL ranking.** Converted with the speed-to-ranking
  relation within one class, the central estimate takes a pilot ranked 1,000 on D to
  about 580 on CCC, but the interval runs from 173 to 1,946. Among CCC pilots speed
  barely changes with ranking (0.5% per halving), so a small speed difference
  becomes a large, uncertain number of places.
- **Counting land-outs changes nothing for CCC.** 30% of pilot-tasks landed out and
  have no speed. Ranking every pilot in each task, timed pilots by speed and then
  land-outs by how far they got, the same pilot places about 1.5 places in 100 higher
  on CCC (-1.2 to +4.1), about +0.8% in speed terms. The same pilot finishes no more
  often on CCC either: CCC's higher raw finish rate (80% against 72%) is the pilots.
- **C looks faster than two-liner D per pilot (+2.7% on speed)**, and also places higher
  with land-outs counted (+3.7 places in 100, +1.0 to +6.3). This is not because C is
  timed only on its good days: the same pilot finishes no less often on C. On place
  among timed pilots alone the C edge disappears (+0.1), so the speed figure rests on a
  few large ratios. Unexplained; one guess is pilots being slower in their first season
  on a new D, which the straight-line yearly trend does not catch.

**Caveats.**

- **Only pilots who reach 80% of the course have a speed.** The land-out models above
  cover the rest: land-outs are placed behind the timed pilots by distance, which
  treats a long land-out as better than a short one, but says nothing about how much.
- **The middle of the course only.** Leading, the start and the final glide are left
  out; a CCC edge out in front, alone, would not show here.
- **Rebuilt courses.** Where the field split across routes or the route doubles back,
  a pilot's progress can be misread. Tasks where this was evident were skipped.

## Sources and access

Checked on 2026-12-19. Only sources whose robots.txt allows it are collected
automatically.

| Source | What it has | Automated access |
| --- | --- | --- |
| Airtribune event pages | Pilot lists with glider, certification and CIVL ranking | Allowed. Collected |
| Airtribune `/api/` | Task results: distance, time, speed per pilot | Disallowed by robots.txt. Ask Airtribune (info@airtribune.com) |
| Airtribune task track archives | Zipped IGC tracks per task, linked as "Get the IGC" | Public files. Collected; courses are rebuilt from the tracks since the task definitions come from the API |
| civlcomps.org | CIVL results and WPRS | robots.txt disallows everything. Ask CIVL |
| xc.highcloud.net (AirScore, used by Australian events) | Task results | robots.txt disallows everything |
| PWCA scoring | Task results | Allowed, but PWC is CCC only, so no D comparison |
| XContest | Free XC flights with glider | No documented public API. Ask XContest |
| DHV accident statistics | Yearly PDFs, glider class named per case | Public PDFs; no totals by class |
| Dust of the Universe | One test pilot's reviews and ratings of about 370 gliders | Allowed. Useful for checking classes and two-liner status, not flight statistics |
