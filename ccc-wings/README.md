# CCC wings are dumb: the code and numbers

The analysis behind the post [CCC wings are dumb](https://southriverblog.vercel.app/posts/ccc-wings-are-dumb):
how much faster the same pilot flies on a CCC wing, measured from the GPS tracks of FAI
Category 2 competitions from 2023 to 2026.

- `scripts/`: collecting, cleaning, measuring and modelling.
- `data/`: the reports the post's numbers come from, and the glider class and line lookups.
- [DATA.md](DATA.md): sources, method and caveats. Its first speed results compare each pilot
  with the task's median pilot (about 1% for a CCC). The post uses the later model that also
  fits the strength of each field (about 3%), in `data/joint_effects_report.md`.

The charts are drawn by `site/public/ccc-wings/charts.js` from `charts.json` beside it.

## Background

These are working notes from before the post was finished. Where they differ from the post,
the post is right.

- [PLAN.md](PLAN.md): the plan for the measurements.
- [ccc-vs-en-d.md](ccc-vs-en-d.md): what a CCC wing gives you over an EN-D, before any data.
- [blog/are-ccc-wings-dumb.md](blog/are-ccc-wings-dumb.md) and
  [the draft](blog/are-ccc-wings-dumb-draft.md): the outline, and the draft with notes and
  source checks.
- [pilot-views.md](pilot-views.md) and [the table](pilot-views-table.md): 84 comments by
  pilots, designers and officials, with sources. `scripts/build_comments_page.py` turns the
  table into `blog/pilot-comments.html`.
- `blog/are-ccc-wings-dumb.html`: the old standalone page, which now redirects to the post.
  `scripts/blog_page.py` and `scripts/blog_reader.py` built it.

## The pilot tables

`data/pilots/` has one row per pilot entry or per pilot and task, with names, rankings and
results, from public Airtribune pages and tracks:

- `airtribune_registrations_<year>_cat2.csv`: who entered with which wing.
- `track_speeds.csv` and `final_glide.csv`: speed on course and final glide.
- `flights.csv`: hours flown and landing place.
- `candidates.csv`: the possible reserve throws behind the post's incident figure, with the
  report in `data/incident_report.md` and a chart per flight in `data/candidates/`. This is a
  best-effort list that the script made from published tracks. It has not been confirmed
  flight by flight.

Where the CIVL ID column held a longer number, such as a national ID typed into the wrong
box, it says `removed-1`, `removed-2` and so on.

Earlier versions of the code, notes and speed tables are on the branch
[ccc-wings-history](https://github.com/southriverai/southriverblog/tree/ccc-wings-history).

The raw tracks are not here, because they take about 12 GB. The scripts download them again
into `~/data/jaap-para` (set `JAAP_PARA_DATA` to use another folder).

## Run it

In this folder, with Python 3.11 and Poetry:

```bash
poetry install
poetry run python -m unittest discover tests
```

| Step | Command |
| --- | --- |
| Collect registrations for a season | `poetry run python scripts/collect_airtribune.py --year 2025` |
| Glider class lookup and registration stats | `poetry run python scripts/raw_stats.py` |
| Download every task's track archive | `poetry run python scripts/fetch_igc.py --all` |
| Clean the tracks and measure speed on course | `poetry run python scripts/track_speeds.py --all` |
| Parse the archives into tracks with altitude | `poetry run python scripts/build_tracks_alt.py` |
| Final glide by class | `poetry run python scripts/final_glide.py` |
| Speed report | `poetry run python scripts/speed_model.py` |
| The post's speed numbers | `poetry run python scripts/joint_effects.py` |
| Hours flown and incident candidates | `poetry run python scripts/incidents.py` |
| Incident rates, then adjusted for skill | `poetry run python scripts/incident_model.py`, `scripts/incident_skill.py` |
| The post's chart data | `poetry run python scripts/blog_charts.py` |

`data/glider_lines.csv` is kept by hand. Copy it to `reference/` in the data folder before
running the models.
