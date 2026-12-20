# Plan: CCC vs EN-D, measured

The question in [ccc-vs-en-d.md](ccc-vs-en-d.md) is answered there from how the classes
are certified. This project tries to answer it from data, in three parts:

1. **Raw flight statistics** for EN-D and CCC wings.
2. **Competence-corrected XC speed**: how much faster a CCC wing is once the pilot's
   skill is taken out.
3. **Competence-corrected incident rate**: how much more often CCC wings are in incidents
   per hour flown, once the pilot's skill is taken out.

Part 1 comes first because parts 2 and 3 are built on it.

## The core problem

Raw numbers mix the wing with the pilot. CCC wings are flown mostly by the best
competition pilots, so a raw comparison credits the wing with the pilot's skill. On speed
that makes CCC look faster than it is. On incidents the bias can go either way, since
CCC pilots fly more hours, in harder conditions, but with more skill.

The correction rests on two ideas:

- **Compare like with like.** In a competition task every pilot flies the same course on
  the same day, so conditions drop out.
- **Measure the pilot separately from the wing.** Use the pilot's CIVL ranking (WPRS) as a
  covariate. Pilots who switched from EN-D to CCC are the strongest evidence, because
  each one is their own control.

## Class definitions

- **CCC**: CIVL Competition Class.
- **EN-D**: certified EN D. Split into two-liners and three-liners, since modern
  two-liner EN-D wings may sit much closer to CCC than older EN-D wings do. In
  2023 to 2026 competitions 94% of EN-D entries were two-liners, so competition data
  can only answer the question for two-liner EN-D; three-liners would need XContest.
- Map each glider model, and the year it was made, to its class with a lookup table built
  from manufacturer and certification data. Results list the glider model, not its class.

## Part 1: raw flight statistics

Per class, and per year:

- number of pilots, flights and hours
- distribution of flight distance, duration and average speed
- for competitions: share of pilots reaching goal, speed to goal, distance flown

### Sources

| Source | What it gives | Access |
| --- | --- | --- |
| Competition results: [CIVL competitions](https://civlcomps.org/event/pg-worlds-2025/results), [PWCA scoring](https://scoring.pwca.org/superfinal-2023/task3.html), [AirScore](https://fai.org/sites/default/files/civl/documents/competition_results_overall.pdf), [Airtribune](https://airtribune.com/13th-fai-world-paragliding-championship/results/task151/comp/overall) | Per task: pilot, CIVL ID, glider model, distance, time, goal | Public result pages and PDFs |
| WPRS ranking ([CIVL](https://fai.org/node/24522)) | Pilot competence over time | Public; bulk download not confirmed |
| XContest | Free XC flights with glider model, distance, speed | No documented public API. Ask XContest for data access before collecting anything |

## Part 2: competence-corrected XC speed

**Data:** competition tasks that have both EN-D and CCC pilots. FAI Category 1 events
are CCC only, so the mixed data comes from Category 2 events, national leagues and
open classes.

**Model:** for each pilot on each task,

`log(speed) ~ class + task + pilot skill`

- `task` is a fixed effect, which removes course and weather.
- `pilot skill` is the WPRS ranking at the time, plus a per-pilot effect where a pilot
  appears on both classes.
- Only pilots who reach goal have a speed. Pilots who land out are kept through their
  distance, treated as censored, so the model does not compare only the pilots who did
  well.

**Output:** the CCC speed advantage as a percentage, with a confidence interval, for an
average pilot, and how it changes with skill level.

**Check:** repeat on XContest flights, matching flights from the same site on the same
day, if access is granted.

**Status (2026-12-20):** done from the public task tracks, without the task results:
CCC is about 1% faster than two-liner D for the same pilot (-0.5% to +2.2%). Method,
results and caveats are in [DATA.md](DATA.md#speed-from-tracks-2023-to-2026-category-2).
The ranking is not used as the skill measure, since it is itself earned partly by the
wing's speed; each pilot is compared with themselves instead. Counting land-outs, by
placing every pilot in each task, gives the same answer: about +0.9% in speed terms. Figures as of the course matching
fix and track cleaning on 2026-12-20.

## Part 3: competence-corrected incident rate

**Numerator:** incidents per class (collapses needing a reserve, injury accidents,
fatalities), with the pilot's experience where it is recorded.

**Denominator:** hours flown per class, from part 1. Without it a count of incidents
says nothing, since CCC wings are a small share of all flying.

**Model:** Poisson regression with hours as the exposure,

`incidents ~ class + pilot experience band + offset(log(hours))`

**In competitions** the data is tighter: incidents per task start, per class, with WPRS
as the competence measure, using stewards' and safety reports.

### Sources

| Source | What it gives | Limitations |
| --- | --- | --- |
| [DHV annual accident statistics](https://www.dhv.de/media/seiten/02_fliegen/Sicherheit/Unfaelle/Dateien/Unfallstatistik/Gleitschirm/2024_Unfallstatistik_GS.pdf), 1996 to 2024 | Case descriptions naming the glider and its class | PDFs, no totals by class; German pilots only; DHV says reporting is incomplete. Ask DHV's safety department for the case data |
| FFVL, SHV and BHPA incident reports | Same for France, Switzerland and the UK | Formats and class detail vary |
| Competition safety and stewards' reports | Reserve deployments and accidents per task | Not published for every event |

### What is already published

Checked 2026-12-20. No source gives incidents per hour by class with skill taken out.

- **France** ([Secuparapente, via Lu-Glidz](https://lu-glidz.blogspot.com/2020/02/eine-bemerkenswerte-unfallstatistik.html)):
  share of pilots against share of fatal accidents by class. EN-C 16% of pilots and
  28% of deaths, EN-D 4% and 13%, CCC 1% and 2%. Per pilot EN-D comes out at about twice
  EN-C; CCC rests on one or two deaths and cannot be placed. Per pilot, not per hour,
  and D and CCC pilots fly more.
- **DHV 2024** ([accident analysis](https://sc-hw.at/wp-content/uploads/2026/01/DHV_Unfallanalyse_2024.pdf)):
  collapse incidents with cravat and spiral on two-liner EN-C nearly doubled in a year,
  and the DHV says the EN tests with folding lines do not show how these wings behave.
- **Competition tracks** could give hours flown per class exactly, and a reserve throw or
  crash shows in a track. With tens of cases at most, that could tell a doubling of
  risk, not a 20% difference.

### Status (2026-12-20)

Done from the competition tracks alone, with no reports requested: hours flown per
class and flights that end in an incident-shaped descent, graded likely or possible.
CCC comes out at about three times the incident rate per hour of C and two-liner D
together, for pilots of the same ranking band (95% interval about 1.1 to 19). Against
two-liner D alone there are too few D incidents to tell. Results and caveats are in
[DATA.md](DATA.md), under Incidents from tracks.

## Known weaknesses

- **Reporting bias.** Incidents are under-reported, possibly at different rates per
  class (competition incidents are more likely to be recorded).
- **Selection.** Pilots choose their wing. Within-pilot comparisons help, but a pilot
  moving to CCC is also getting better over time.
- **Small numbers.** Serious CCC incidents are rare, so intervals will be wide.
- **Different flying.** Competition tasks on CCC wings are flown in stronger conditions
  than many EN-D flights.

## Data collected

See [DATA.md](DATA.md) for what has been collected, how, and which sources are closed to
automated collection.

## Next steps

1. Ask Airtribune for permission to read task results (its `/api/` is closed to
   automated access by robots.txt), or for an export. This unlocks part 2.
2. Ask CIVL for competition results data, since civlcomps.org is closed to automated
   access.
3. Ask XContest and DHV for data access.
4. Check the line counts marked "not checked" in `reference/glider_lines.csv` in the data folder.
5. Add seasons before 2023 if part 2 needs more pilots who changed class.
6. Part 3: check the likely incidents against event safety or stewards' reports where
   they are published, and add seasons before 2023 for more two-liner D hours.
7. Rerun `track_speeds.py --all`: it now parses the kept archives in `igc/`, which adds
   two RAR-packed tasks (bayramoren-xc-open-2023) that the old download could not read.
