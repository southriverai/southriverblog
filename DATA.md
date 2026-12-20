# Data

## Collected

Everything the scripts download or generate lives outside the repo, in
`~/data/jaap-para/` (or wherever `JAAP_PARA_DATA` points; see `scripts/paths.py`).
That folder's `README.md` describes its layout. The repo keeps only the code and these
write-ups. Run the scripts with no path arguments
and they read and write the folders below.

| File | What it is | How it was made |
| --- | --- | --- |
| `registrations/airtribune_registrations_<year>_cat2.csv`, 2023 to 2026 | One row per pilot entry in FAI Category 2 paragliding events on Airtribune that have finished: CIVL ID, pilot name, CIVL ranking, gender, glider maker, model, size and certification | `poetry run python scripts/collect_airtribune.py --year <year>` |
| `registrations/glider_classes.csv` | Glider model to class lookup: each normalised model, its majority class, how many entries agree and whether that is trusted | `poetry run python scripts/raw_stats.py` |
| `registrations/airtribune_stats_2023-2026_cat2.md` | Raw statistics: class share, CIVL ranking per class, season by season, pilots who flew more than one class, class share by ranking band, most flown D and CCC models, entries per event | Same command |
| `speeds/track_speeds.csv` | One row per pilot per task, from the tracks: CIVL ID, pilot name (as registered), glider class and model, rebuilt course length, `outcome` (`timed`, or `landed_out` before 80% of the course), how far the pilot got (`reached_frac`, `reached_km`), and for timed pilots the on-course speed and speed relative to the task median | `poetry run python scripts/track_speeds.py --all` |
| `speeds/track_speeds.log.tsv` | What happened to each task archive: analysed (with tracks dropped and cleaned), or why it was skipped | Same command |
| `speeds/track_speeds_report.md` | Speed by class: raw, per pilot, skill-adjusted km/h, land-outs counted, ranking places from switching, by CIVL ranking, within pilot, and the code that computes it | `poetry run python scripts/speed_model.py` |
| `reference/glider_lines.csv` | Two-liner or three-liner for each EN-D model with 3 or more entries, kept by hand. Each row says whether it was checked against a source (with the link) or not. Not in git, so Time Machine is its only history; versions up to 2026-12-20 are in the repo's git history | By hand |
| `figures/speed_cloud_by_rank.png`, `figures/pilots_on_both.png` | Every timed pilot-task by CIVL ranking; each pilot timed on both two-liner D and CCC | `poetry run python scripts/speed_plots.py` |
| `igc/` | Every task's track archive exactly as Airtribune serves it (538 archives, 8.6 GB), never changed: one IGC file per pilot with 1 Hz fixes, both altitudes and all headers. Everything else built from tracks is rebuilt from here offline | `poetry run python scripts/fetch_igc.py --all` |
| `airtribune/`, `tracks/` | Cached event pages (46 MB) and the tracks parsed from `igc/` for speeds (447 MB: position every 10 s) | `collect_airtribune.py`, `track_speeds.py` |
| `tracks_alt/` | The tracks parsed from `igc/` with altitude, every 2 s (2.8 GB) | `poetry run python scripts/build_tracks_alt.py` |
| `incidents/flights.csv`, `incidents/candidates.csv` | One row per pilot-task (class, hours airborne, landing point, candidate grade, or why it was left out) and one per incident candidate | `poetry run python scripts/incidents.py` |
| `incidents/incident_report.md`, `incidents/candidates/` | Incident rates by class and a chart per candidate | `poetry run python scripts/incident_model.py` |
| `incidents/incident_skill_report.md` | Incident rates by class adjusted for skill (indirect standardisation by ranking band, speed skill from the speed model, and tasks flown) | `poetry run python scripts/incident_skill.py`, after `speed_model.py`'s inputs and `incidents.py` |

### Caveats

- **Registrations, not flights.** A row says a pilot entered with a wing, not how far or
  fast they flew. Speeds come from the tracks instead (see Speed from tracks).
- **The CIVL ranking is the one shown when the page was fetched** (December 2026), not
  the ranking at the event. Unranked pilots appear as 99999 in the source and are
  treated as unranked.
- **The ranking is more out of date the older the season**: a 2023 entry carries the
  pilot's December 2026 ranking.
- **Pilots type their glider and class themselves.** 387 of 14,503 entries had a class
  label that disagreed with their model's majority class and were corrected (for
  example a Zeno 2 entered as CCC). Common misspellings are merged through an alias
  table in `scripts/raw_stats.py`; a tail of rarer ones remains in the lookup.
- **39 of 190 events are missing**: 20 event pages no longer exist (HTTP 404) and 19
  had no pilot list. The collector lists them by name when it runs.

## First results (2023 to 2026, Category 2)

14,503 pilot entries from 151 events, 4,073 pilots.

The skill gap between the classes is large, which is why the corrections in parts 2
and 3 are needed:

| Class | Entries | Pilots | Median CIVL rank |
| --- | --- | --- | --- |
| C | 6,288 | 2,039 | 1,708 |
| D | 2,867 | 1,120 | 1,156 |
| CCC | 3,741 | 903 | 354 |

- **78% of top-300 entries were on CCC.** Among pilots ranked 301 to 1500 the split was
  41% C, 27% D and 31% CCC.
- **D is losing share to C**: from 27% of entries in 2023 to 14% in 2026, while C rose
  from 33% to 52%. CCC held at about a quarter.
- **260 pilots flew both D and CCC**, 195 of them moving up from D. They are the best
  material for part 2, since each pilot can be compared with themselves. 338 pilots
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

**Cleaning.** Before any of that, every track is cleaned by `scripts/track_clean.py`,
after `clean_tracklog()` in [southriverai/paraai](https://github.com/southriverai/paraai)
(`paraai/tools_tracklogbody.py`). paraai gates altitude spikes with a Kalman filter and
cuts the track at landing; the cached tracks keep no altitude, so both are done on
horizontal speed. One-fix GPS spikes and repeated timestamps are dropped. Vehicle rides,
2 minutes above 80 km/h (the shuttle up, the retrieve), are cut off, back to the landing
stop where a ride follows the flight. A survey of all 47,742 cached tracks found such a
ride in 8% of them; a retrieve along the course road gave a land-out false progress and
moved its end point, which goal detection uses.

**Course matching, fixed on 2026-12-20.** Until then a pilot on the way out could be
matched to the way back wherever the two legs passed within 3 km, skipping the timed
stretch: 321 pilot-tasks had on-course speeds over 100 km/h (up to 3,581) and 28 tasks
a median over 45 km/h. Progress now never crosses a fold in the route while a point
before the fold is still within 3 km of the pilot, and never outruns 100 km/h. A pilot
whose speed still comes out above 75 km/h is dropped from the task and counted. The
figures below replace the earlier ones; the CCC finding did not change.

**Coverage.** 540 task links from 118 events. 413 were analysed and 127 skipped: 77
had too few usable tracks, 23 rebuilt a course under 30 km, 12 had no goal cluster, 9
had too few pilots reach 80% of it, 4 gave an implausible median speed and 2 links were
not track archives (a task file and a web page). The result is 40,924 pilot-tasks from
103 events, 27,936 of them timed and 12,988 landed out, from 3,150 pilots. 2,764 of
43,688 tracks (6%) could not be matched to a registration. Since 2026-12-20 the speeds
are read from the raw archives kept in `igc/`, which added the two RAR-packed tasks of
bayramoren-xc-open-2023 (20 pilot-tasks); every other row is unchanged. Cleaning removed 11,862 vehicle rides (2.3 million fixes, about 3%)
and 157 spike fixes; 81 pilot-tasks were dropped for a speed above 75 km/h.

**Results.** The full numbers are in `speeds/track_speeds_report.md` in the data
folder.

| Measure | CCC compared with two-liner D |
| --- | --- |
| Raw, median speed ratio | +3.9% (1.025 against 0.987) |
| Same pilot on both, per-pilot model with a yearly improvement trend (549 pilots who flew more than one class) | **+0.9% (-0.5% to +2.3%)** |
| Same pilot on both, plain average (177 pilots) | +2.7% (+0.7% to +4.8%); 99 of 177 faster on CCC |
| Pilots of the same CIVL ranking (cross-check) | +2.6% (+1.6% to +3.6%) |
| Same pilot, land-outs counted: place in each task's whole field, in speed terms (603 pilots) | +1.0% (-0.2% to +2.2%) |
| Same pilot, chance of finishing the timed stretch | +2.3 points (-0.2 to +4.9) |

The same pilot put on each wing, on a task whose median pilot flies 29.5 km/h:

| Pilot | Two-liner D | CCC | C |
| --- | --- | --- | --- |
| Median | 27.6 km/h | 27.9 km/h | 28.7 km/h |
| Top quarter | 29.9 km/h | 30.1 km/h | 31.1 km/h |
| Top 10% | 31.4 km/h | 31.7 km/h | 32.7 km/h |

- **On course, a CCC wing makes the same pilot at most about 2% faster than a
  two-liner D, and the best estimate is about 1%.** The per-pilot model, which separates
  the wing from pilots improving over time, puts it between -0.5% and +2.3%. The plain
  average and the ranking cross-check, which do not, give +2.6% to +2.7%.
- **CCC pilots finish more often**: 80% of CCC pilot-tasks reached 80% of the course,
  against 71% on two-liner D. Per pilot the gap is +2.3 points (-0.2 to +4.9), so most of
  the raw difference is the pilots.
- **Switching to CCC and the CIVL ranking.** Converted with the speed-to-ranking
  relation within one class, the central estimate takes a pilot ranked 1,000 on D to
  about 740 on CCC, with an interval from 460 to 1,180. Among CCC pilots speed changes
  little with ranking (1.0% per halving), so a small speed difference becomes a large,
  uncertain number of places.
- **Counting land-outs changes nothing for CCC.** 32% of pilot-tasks landed out and
  have no speed. Ranking every pilot in each task, timed pilots by speed and then
  land-outs by how far they got, the same pilot places about 2.2 places in 100 higher
  on CCC (-0.5 to +4.9), about +1.0% in speed terms.
- **C is faster than two-liner D per pilot (+4.1% on speed, +2.7% to +5.5%)**, and also
  places higher among timed pilots (+7.7 places in 100) and with land-outs counted
  (+9.2, +6.8 to +11.6). Before the course matching fix the C edge vanished on place
  among timed pilots, which suggested a few large ratios; with the misread speeds gone
  it holds on every measure. Unexplained; one guess is pilots being slower in their
  first season on a new D, which the straight-line yearly trend does not catch.

**Caveats.**

- **Only pilots who reach 80% of the course have a speed.** The land-out models above
  cover the rest: land-outs are placed behind the timed pilots by distance, which
  treats a long land-out as better than a short one, but says nothing about how much.
- **The middle of the course only.** Leading, the start and the final glide are left
  out; a CCC edge out in front, alone, would not show here.
- **Rebuilt courses.** Where the field split across routes or the route doubles back,
  a pilot's progress can be misread. Gross misreads are blocked or dropped (see Course
  matching); a misread of a few kilometres is not caught.
- **Cleaning without altitude.** A vehicle ride that never reaches 80 km/h is not
  caught, and a landing is found by the pilot standing still, not by height.

## Incidents from tracks (2023 to 2026, Category 2)

Part 3, from the competition tracks alone: no incident reports were used. A reserve
throw, a spin or a collapse that is not recovered ends a track the same way, with the
pilot no longer flying forward and dropping to the ground. `scripts/incidents.py`
looks for that in every track and measures hours airborne as the exposure;
`incident_model.py` writes the rates, and `incident_skill.py` the same rates adjusted for
skill.

- **Coverage:** 43,668 pilot-tasks in 461 tasks of 106 events, 124,611 hours airborne.
  The two hike-and-fly events are left out. 1,208 tracks (2.7%) could not be used: no
  flight in the track, a flight under ten minutes, or altitude that cannot be read near
  the end. The share is 2.0% to 2.7% for CCC, C and two-liner D, so it does not tilt the
  comparison. A further 3,002 tracks could not be matched to a registration.
- **Candidates:** 44 flights end in a long, fast descent straight to the ground. Each
  is graded:
  - **likely incident (22):** the descent starts with a plunge of 8 m/s or more, as a
    collapse or a spin does, then the pilot drifts down at 5 to 7 m/s and 15 to
    20 km/h, as under a reserve, and lands away from where the others land;
  - **possible (14):** a steady descent of the same kind with no plunge at the start,
    or one into the goal field. Some of these are surely big ears or a B-stall flown
    on purpose, which looks the same in a track;
  - **tracker artefact (8):** a gap in the track, or GNSS altitude the tracker filled
    in with a straight line. Not counted.

| Class | Hours | Likely | Per 1,000 hours (95% interval) | Likely or possible | Per 1,000 hours (95% interval) |
| --- | --- | --- | --- | --- | --- |
| B | 8,441 | 3 | 0.36 (0.07 to 1.04) | 5 | 0.59 (0.19 to 1.38) |
| C | 53,168 | 5 | 0.09 (0.03 to 0.22) | 7 | 0.13 (0.05 to 0.27) |
| Two-liner D | 22,769 | 2 | 0.09 (0.01 to 0.32) | 4 | 0.18 (0.05 to 0.45) |
| CCC | 39,086 | 12 | 0.31 (0.16 to 0.54) | 19 | 0.49 (0.29 to 0.76) |

Rate ratio of CCC (95% interval); "same ranking band" compares pilots of the same CIVL
ranking band (Mantel-Haenszel):

| CCC against | Count | Raw | Same ranking band |
| --- | --- | --- | --- |
| Two-liner D | Likely | 3.5 (0.8 to 32) | 3.3 (0.5 to 21) |
| Two-liner D | Likely or possible | 2.8 (0.9 to 11) | 2.5 (0.7 to 9.5) |
| C and two-liner D together | Likely | 3.3 (1.2 to 10) | 4.5 (1.1 to 19) |
| C and two-liner D together | Likely or possible | 3.4 (1.5 to 7.8) | 3.2 (1.2 to 8.6) |

- **CCC pilots come down in an incident about three times as often per hour as C and
  two-liner D pilots, and this holds for pilots of the same ranking.** Against two-liner
  D alone the ratio is the same size, but D's 22,769 hours hold only 2 incidents, too
  few to rule out chance.
- **The CCC incidents are among the best pilots.** 11 of the 12 likely CCC incidents
  are pilots ranked in the top 1,000, in 29,279 CCC hours; C and two-liner D pilots of
  that band flew 26,654 hours with none. The 7 on C and two-liner D are all pilots
  ranked beyond 1,000 or unranked.
- **Two CCC pilots came down together** at pao2026 on 2026-07-09: descents starting 2 s
  apart, landing 15 m apart, as after a mid-air collision. Both are counted.
- **B is as high as CCC** (0.36 per 1,000 hours), on few hours and lower-ranked pilots.
- **Adjusting for skill does not explain the CCC excess.** Standardised by ranking band,
  by the pilot's own speed skill from the speed model, or by tasks flown, CCC has 1.5 to
  1.8 times the likely incidents its pilots' skill predicts, and 2.8 to 3.7 times
  two-liner D's ratio; with possible ones included, 2.0 to 2.9 times. No interval
  excludes 1 (by experience, likely or possible: 0.98 to 11.9). Faster pilots do not
  have fewer candidates: the top half by speed skill has about the same likely rate as
  the bottom half (0.19 against 0.15 per 1,000 h), and more with possible ones included.

**Caveats.**

- **Not confirmed incidents.** Grades come from the shape of the track. The charts in
  `incidents/candidates/` were checked by eye, and the thresholds were set by looking
  at these same tracks. Event safety reports, where they exist, would confirm them.
- **Only incidents that end the flight.** A collapse recovered in the air, or a crash
  on launch or landing at low speed, does not show.
- **Where and how they fly.** CCC pilots lead more and fly the strongest conditions of
  a task. The ranking band adjusts for skill, not for how hard a pilot pushes.
- **Small numbers.** 22 likely incidents in all; one or two either way moves a class
  rate a lot.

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
