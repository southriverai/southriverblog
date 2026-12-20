# Outline: Are CCC wings dumb?

Working title. Draft outline, 2026-12-20. Numbers are from 2023 to 2026 FAI Category 2
events on Airtribune; sources and method are in [DATA.md](../DATA.md).

**The hook in one line:** in Category 2 tasks, the same pilot is about 1% faster on a
CCC wing than on a two-liner EN-D, and the data cannot rule out 0%. Everyone at the top
flies CCC anyway. Is that dumb, or is the 1% worth more than it looks?

**Proposed answer:** for most pilots, mostly yes; for a small group, no. The wing buys
almost nothing on course; the pilots on it explain nearly all of the visible gap. What
it does buy is Category 1 eligibility and leverage in a ranking where tiny speed
differences become many places.

## 1. The question

- Why "dumb": a CCC wing gives up passive safety (test pilot may intervene in the
  collapse tests, more violent collapses at speed, higher workload) for performance.
  Short recap from [ccc-vs-en-d.md](../ccc-vs-en-d.md).
- The trade only makes sense if the performance is real. So: how much faster is it,
  for the same pilot?
- What "EN-D" means here: in competitions it is almost only two-liners (94% of D
  entries; Zeno 2 alone is 58%). Three-liner D is not in this comparison.

## 2. Why the obvious comparison lies

- Who flies what: median CIVL rank 354 on CCC, 1,156 on D, 1,708 on C. 78% of top-300
  entries are on CCC.
- Raw numbers: CCC pilots are 2.6% faster than D pilots and finish more often (79%
  against 72%). Easy to read as "the wing".
- The point to land: that gap is mostly the pilots. Ranking correction alone is not
  enough either, since the ranking is partly earned with the wing.
- Figure: `speed_cloud_by_rank.png` (every timed pilot-task by CIVL ranking, coloured
  by class).

## 3. How it was measured (keep short, link to the method)

- 99 events, about 37,600 pilot-tasks from public IGC track archives. Results pages are
  closed to automated access, so courses and speeds were rebuilt from the tracks.
- On-course speed over the middle of the course (30% to 80%), divided by the task
  median: same day, same course, so weather and task drop out.
- The key trick: pilots who flew both classes (546 timed on more than one class; 180
  timed on both D and CCC), each compared with themselves, with a yearly improvement
  trend so "got better over time" is not credited to the wing.
- Land-outs counted separately (30% of pilot-tasks), so the answer is not only about
  the good days.
- Box or sidebar: what was skipped and why (163 of 540 task archives).

## 4. The answer: about 1%

- Headline: CCC +0.9% for the same pilot (-0.9% to +2.9%).
- Every method lands between 0% and 3%; none finds a large gap. Table of the methods
  (raw, per pilot, plain average, same ranking, land-outs counted).
- In km/h on a 30 km/h median task: 28.8 on D against 29.0 on CCC for a median pilot;
  33.7 against 34.0 for a top-10% pilot.
- Land-outs: the same pilot finishes no more often on CCC (+0.8 points, -1.7 to +3.3).
  CCC's higher raw finish rate is the pilots.
- Figure: `pilots_on_both.png` (each pilot timed on both).

## 5. So why does everyone at the top fly one?

The case that it is not dumb:

- **Category 1 eligibility.** Worlds and continentals are CCC only. For those pilots it
  is not a choice.
- **Leverage at the top.** Among CCC pilots, speed barely changes with ranking (0.4% per
  halving of rank). Near the top, 1% is a lot of places. Rough conversion: a pilot
  ranked 1,000 on D to about 545 on CCC, but the interval is 160 to 1,855. Present it
  as "could be a lot, could be nothing".
- **What the measure misses.** Only the middle of the course: leading out front alone,
  the start and the final glide are left out. Glide at full bar in a final glide is
  exactly where CCC is meant to win. Be honest that this is a blind spot.
- **Conformity / signalling.** Pilots copy the people they want to beat; a CCC wing
  says "I'm serious". Opinion, label it as such.

## 6. The cost side (what we cannot yet measure)

- No source gives incidents per hour by class with skill taken out (checked
  2026-12-20).
- What exists: French fatality share by class (EN-D 4% of pilots and 13% of deaths;
  CCC rests on one or two cases and cannot be placed); DHV 2024 on two-liner collapse
  behaviour that the EN tests do not show.
- Two-liner D is itself close to CCC in design, so part of the risk question is "are
  two-liners dumb?" Worth one paragraph, not a detour.
- What would answer it: reserve throws and crashes in competition tracks, with hours
  per class as exposure. Tease as a follow-up post.

## 7. The surprise: EN-C

- The same pilot looks 2.7% faster on C than on two-liner D, and places higher with
  land-outs counted. Unexplained.
- One guess: pilots are slow in their first season on a new D. Or the D year is the
  year a pilot is pushing hardest in harder comps.
- Meanwhile D is losing share to C (27% of entries in 2023 to 14% in 2026; C 33% to
  52%). The field may be voting with its wallet.
- Decide: keep as a teaser, or cut because it distracts from the CCC story.

## 8. Verdict

- For a Category 2 or XC pilot: the wing is worth about 1% on course, probably less
  than a season of practice (the yearly trend is +1.1%). If the CCC costs you margin
  or nerves, that is a bad trade.
- For a pilot chasing Category 1 or the top of the ranking: rational, and maybe the
  only option.
- Closing line idea: the wing is not dumb; buying it to get faster mostly is.

## Open decisions

| Question | Options |
| --- | --- |
| Audience | Competition pilots (assume they know WPRS, Cat 1/2), or XC pilots generally (explain more) |
| Tone | Provocative title with a careful body, or a more neutral title such as "How much faster is a CCC wing?" |
| Where it goes | Own blog, a forum such as paraglidingforum.com, or Cross Country magazine; changes length and depth |
| Method depth | Inline, or a short version with a linked methods appendix |
| Section 7 (EN-C) | Keep as a teaser, or cut |
| Names | No pilot names in the post; the data has them, the post should not |

## Before publishing

- Check the numbers against a fresh run of `scripts/speed_model.py`.
- Restyle the two figures for a blog (readable labels, one message each).
- Ask Airtribune for task results access; real course data would close the "middle of
  the course only" caveat, at least for leading and the final glide.
