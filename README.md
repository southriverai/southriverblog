# jaap-para

- [Plan: CCC vs EN-D, measured](PLAN.md)
- [Data collected and sources](DATA.md)
- [What does a CCC wing give you over an EN-D wing?](ccc-vs-en-d.md)
- [Blog outline: Are CCC wings dumb?](blog/are-ccc-wings-dumb.md)
- [What pilots and designers have said about competition wings](pilot-views.md)
- [The same comments as one table, with who said it and a link to each](pilot-views-table.md)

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
| Measure on-course speed from the kept archives | `poetry run python scripts/track_speeds.py --all` |
| Speed comparison report | `poetry run python scripts/speed_model.py` |
| Point clouds | `poetry run python scripts/speed_plots.py` |
| Parse the kept archives into tracks with altitude | `poetry run python scripts/build_tracks_alt.py` |
| Hours flown and incident candidates per pilot-task | `poetry run python scripts/incidents.py` |
| Incident rate report, with a chart per candidate | `poetry run python scripts/incident_model.py` |
