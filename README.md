# jaap-para

- [Plan: CCC vs EN-D, measured](PLAN.md)
- [Data collected and sources](DATA.md)
- [What does a CCC wing give you over an EN-D wing?](ccc-vs-en-d.md)

## Running the scripts

A Poetry project on Python 3.11:

```bash
poetry env use python3.11
poetry install
```

Large local data (cached pages and tracks) lives in `~/data/jaap-para/`, outside the
repo; set `JAAP_PARA_DATA` to use another folder.

| Step | Command |
| --- | --- |
| Collect registrations for a season | `poetry run python scripts/collect_airtribune.py --year 2025` |
| Glider class lookup and registration stats | `poetry run python scripts/raw_stats.py data/airtribune_registrations_20*_cat2.csv` |
| Download task tracks and measure on-course speed | `poetry run python scripts/track_speeds.py --all` |
| Speed comparison report | `poetry run python scripts/speed_model.py data/track_speeds.csv` |
| Point clouds | `poetry run python scripts/speed_plots.py data/track_speeds.csv` |
