# Outline: Are CCC wings dumb?

Working title. Draft outline, 2026-12-20. Numbers are from 2023 to 2026 FAI Category 2
events on Airtribune; sources and method are in [DATA.md](../DATA.md).

**Audience:** XC pilots in general (decided 2026-12-20). Most fly EN-B or EN-C, some
two-liner D, and many look at the CCC wings the fast pilots fly. Assume they know what
an EN class is and what a speed bar does; explain everything competition-specific
(CIVL ranking, Category 1 and 2, task scoring, gaggles).

**The hook in one line:** the fastest pilots you see fly CCC wings, so a CCC wing must
be fast. In competitions, the same pilot is about 1% faster on CCC than on a two-liner
EN-D, and the data cannot rule out 0%. Is the wing worth what it asks of you?

**Proposed answer:** for an XC pilot, mostly no. The wing buys almost nothing on course;
the pilots on it explain nearly all of the visible gap. A season of flying is worth
about as much. CCC makes sense for a small group of competition pilots, for reasons that
have little to do with XC.

## Disclaimer (the post opens with this)

- First lines of the post, before anything else: I have never flown a C, D or CCC wing,
  and maybe never will.
- So this is a post about data, not about how these wings feel. Nothing in it comes
  from my own experience of flying them: handling, workload and collapse behaviour come
  from the certification rules and from what others report, and should be read that
  way.
- Possible upside to say in one line: I have no wing of my own to justify.
- Keep it to two or three sentences; it sets the tone, it is not an apology.

## 1. The question

- Open on the familiar scene: the pilots who leave you behind on a big day are on
  CCC wings. Easy conclusion: get one.
- Jargon box, kept short:
  - **EN A to D**: the certification classes most readers fly; D is the least
    forgiving certified class.
  - **CCC** (CIVL Competition Class): competition wings, certified under a separate
    standard in which the test pilot may intervene during collapse tests. Required at
    world and continental championships.
  - **Two-liner**: a wing with two main line rows per side instead of three; less drag,
    more performance, and behaviour closer to CCC. Almost all current EN-D wings are
    two-liners, and two-liner EN-C wings now exist too.
- Why "dumb": a CCC wing gives up passive safety (less self-recovery, more violent
  collapses at speed, constant active flying) for performance. Recap from
  [ccc-vs-en-d.md](../ccc-vs-en-d.md).
- That trade only makes sense if the performance is real. So: how much faster is a CCC
  wing for the same pilot?

## 2. Why "the fast pilots fly CCC" proves nothing

- Explain the CIVL ranking in one sentence: a world ranking of competition pilots, built
  from results; rank 1 is the best.
- Who flies what in these competitions: median rank 354 on CCC, 1,156 on D, 1,708 on C.
  78% of entries from the top 300 are on CCC.
- Raw numbers: CCC pilots are 2.6% faster than D pilots and finish more often (79%
  against 72%). Easy to read as "the wing".
- The point to land: that gap is mostly the pilots. Better pilots buy CCC wings; the
  wings do not make them better pilots. Analogy for readers: the fastest cyclists ride
  the most expensive bikes.
- Figure: `speed_cloud_by_rank.png`, restyled (every timed pilot-task by ranking,
  coloured by class).

## 3. How it was measured, in plain terms

- Why competition data, when the readers fly XC: it is the only place where many pilots
  fly the same course on the same day, so the weather and the route drop out. Free XC
  flights cannot be compared that cleanly.
- What was used: public GPS tracks (IGC files) from 99 Category 2 events, about 37,600
  pilot-tasks. Category 2 is the level below the championships, where CCC and EN wings
  fly the same tasks.
- What was measured: speed over the middle of the course (from 30% to 80% of it), as a
  share of the median pilot's speed that day.
- The key trick, the part readers should remember: pilots who flew both a D and a CCC
  are each compared with themselves. Their improvement over the years is taken out, so
  "got better" is not credited to the wing.
- Pilots who did not make it are counted too (30% of pilot-tasks landed out), so the
  answer is not only about the good days.
- Method detail goes in a linked appendix, not the post.

## 4. The answer: about 1%

- Headline: CCC +0.9% for the same pilot (-0.9% to +2.9%).
- Make it concrete: on a day the median pilot flies 30 km/h, a median pilot does
  28.8 km/h on a two-liner D and 29.0 on a CCC. Over 100 km that is about
  1.5 minutes in 3.5 hours. A top-10% pilot: 33.7 against 34.0.
- Every way of measuring it lands between 0% and 3%; none finds a large gap. A small
  table, not the full methods table.
- Getting home: the same pilot is no more likely to finish on CCC (+0.8 points, -1.7 to
  +3.3). The CCC pilots' higher finish rate is the pilots.
- Figure: `pilots_on_both.png`, restyled (each pilot on both wings).

## 5. What competition data cannot tell an XC pilot

The honest limits, framed for readers who mostly fly alone:

- **Gaggles.** Competition pilots fly in groups and share thermals. The measured stretch
  is mostly gaggle flying. Leading out front alone, which is what solo XC is, was not
  measured, and that is where glide at speed matters most.
- **Final glides and long transitions on bar** are left out too, and that is exactly
  where a CCC wing is designed to win.
- So the 1% is for flying with others in the middle of a task. Solo XC could show a
  bigger gap. A check on XContest flights (same site, same day) would answer it; access
  has not been granted yet.
- Say plainly: this is the strongest argument for CCC, and the data here neither
  supports nor rules it out.

## 6. Why the competition pilots fly them anyway

Keep short; it explains the scene from section 1.

- **They have to.** World and continental championships are CCC only.
- **Small gains, big rankings.** At the top, everyone is close, so 1% is many places.
  Rough conversion: a pilot ranked 1,000 on D might reach about 545 on CCC, but the
  range is 160 to 1,855. None of this applies to an XC pilot.
- **Fashion.** Pilots copy the people they want to beat. Opinion; label it as such.

## 7. The safety side (what we cannot yet measure)

- No published source gives accidents per hour by class with pilot skill taken out
  (checked 2026-12-20).
- What exists: in France, EN-D wings were 4% of pilots and 13% of deaths; CCC rests on
  one or two cases and cannot be placed. The DHV says collapse behaviour of two-liner
  EN-C wings is not shown by the EN tests.
- For readers: two-liner D and two-liner C are closer to CCC than their letters
  suggest. The question is partly "are two-liners dumb?" One paragraph, not a detour.
- What would answer it: reserve throws and crashes detected in competition tracks, with
  hours per class. Tease as a follow-up post.

## 8. What about EN-C?

Promoted from a side note: for an XC audience, many of whom fly C, this may be the most
useful finding.

- The same pilot looks 2.7% faster on C than on two-liner D, and places higher with
  land-outs counted. No sign of a D advantage at all.
- Not explained, and flag it as such: one guess is pilots being slow in their first
  season on a new D; another is that the D years are the years pilots fly harder
  events.
- Competition pilots are moving the same way: D fell from 27% of entries in 2023 to 14%
  in 2026, while C rose from 33% to 52%.
- Careful wording: "no evidence that D or CCC makes you faster than a modern C", not
  "C is faster".

## 9. Verdict

- For an XC pilot: a CCC wing is worth about 1% in the conditions that could be
  measured, which is about what one season of flying adds (+1.1% a year in the data).
  It costs margin, money and nerves. As a way to get faster, buying one is mostly dumb.
- The open door: solo flying and long glides on bar were not measured. A pilot who
  flies big solo lines in strong conditions, with the skill to handle the wing, may
  get more than 1%. Nobody has shown it yet.
- For a pilot heading for championships: not dumb, and not optional.
- Closing line idea: the wing is not dumb; buying it to get faster mostly is.

## Open decisions

| Question | Options |
| --- | --- |
| Audience | Decided 2026-12-20: XC pilots generally |
| Tone | Provocative title with a careful body, or a more neutral title such as "How much faster is a CCC wing?" |
| Where it goes | Own blog, a forum such as paraglidingforum.com, or Cross Country magazine; changes length and depth |
| Method depth | Recommended: short version in the post, method in a linked appendix |
| Section 8 (EN-C) | Recommended: keep, since many readers fly C |
| Names | No pilot names in the post; the data has them, the post should not |

## Before publishing

- Check the numbers against a fresh run of `scripts/speed_model.py`.
- Restyle the two figures for a blog (readable labels, one message each, no ranking
  axis jargon without a caption).
- Ask XContest for flight data: a same-site, same-day comparison of solo XC flights is
  the check this audience will ask for.
- Ask Airtribune for task results access; real course data would close the "middle of
  the course only" caveat, at least for leading and the final glide.
