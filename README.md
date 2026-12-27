> This branch is the history of the CCC wings analysis from before it moved into the blog.
> The current version is in [ccc-wings on main](https://github.com/southriverai/southriverblog/tree/main/ccc-wings).

# jaap-para

- [Plan: CCC vs EN-D, measured](PLAN.md)
- [Data collected and sources](DATA.md)
- [What does a CCC wing give you over an EN-D wing?](ccc-vs-en-d.md)
- [Blog outline: CCC wings are dumb](blog/are-ccc-wings-dumb.md)
- [What pilots and designers have said about competition wings](pilot-views.md)

## Backup to the blog post

Not part of the article "CCC wings are dumb"; a separate page it can link to.

- [Pilot comments: every comment as one table](pilot-views-table.md), with who said it and a link to each. Its web page, [blog/pilot-comments.html](blog/pilot-comments.html), is built from the table with `poetry run python scripts/build_comments_page.py`.

## Running the scripts

A Poetry project on Python 3.11:

```bash
poetry env use python3.11
poetry install
```

All data, downloaded and generated, lives in `~/data/jaap-para/`, outside the repo; set
`JAAP_PARA_DATA` to use another folder. Its `README.md` describes the layout. The
scripts read and write there by default, so they need no path arguments.

| Step | Command |
| --- | --- |
| Collect registrations for a season | `poetry run python scripts/collect_airtribune.py --year 2025` |
| Glider class lookup and registration stats | `poetry run python scripts/raw_stats.py` |
| Download every task's raw track archive (kept unchanged in `igc/`) | `poetry run python scripts/fetch_igc.py --all` |
| Clean the kept tracks and measure on-course speed (one process per CPU) | `poetry run python scripts/track_speeds.py --all` |
| Speed comparison report | `poetry run python scripts/speed_model.py` |
| Final glide by class (needs the speeds and the altitude tracks) | `poetry run python scripts/final_glide.py` |
| Point clouds | `poetry run python scripts/speed_plots.py` |
| Parse the kept archives into tracks with altitude | `poetry run python scripts/build_tracks_alt.py` |
| Hours flown and incident candidates per pilot-task | `poetry run python scripts/incidents.py` |
| Incident rate report, with a chart per candidate | `poetry run python scripts/incident_model.py` |
| Incident rates adjusted for skill | `poetry run python scripts/incident_skill.py` |
| Tests (course matching, track cleaning) | `poetry run python -m unittest discover tests` |
