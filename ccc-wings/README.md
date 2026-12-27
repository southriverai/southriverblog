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

## What is not here

Pilots who died in accidents are not named in the comments.

Tables and tracks with one row per pilot are left out, because they hold names, rankings and
landing places. The incident report is left out too: its list of single flights could point
to a pilot. The scripts rebuild all of it from public pages into `~/data/jaap-para` (set
`JAAP_PARA_DATA` to use another folder). The tracks take about 12 GB.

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
