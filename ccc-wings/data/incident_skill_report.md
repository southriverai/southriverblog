# Skill-adjusted incident rates by glider class

- From `incidents/flights.csv` as read at this run: 44,876 pilot-tasks; 43,332 used, 123,759 hours airborne. Candidates: likely 22 (0.18 per 1,000 hours); likely or possible 36 (0.29 per 1,000 hours).
- Left out: 79 left out by incidents.py (altitude glitches near the end), 360 left out by incidents.py (flight under 10 minutes), 633 left out by incidents.py (never airborne), 1 left out by incidents.py (no altitude), 135 left out by incidents.py (short track), 59 of class A, 277 of class D lines unknown.
- Candidates are flights ending in a long, fast descent to the ground, graded likely or possible by incidents.py, not confirmed incidents (see incident_report.md). Artefacts are not counted.
- Method: indirect standardisation. Each skill stratum's candidate rate is taken over all classes; a class's expected count is what its own pilots, with their skill and hours, would show at those rates. SIR is observed over expected: above 1 means more candidates than its pilots' skill predicts. The skill-adjusted rate is SIR times the overall rate. Exact Poisson intervals.

## Adjusted for civl ranking band

The December 2026 ranking, earned partly with the wing.

### Counting likely

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 3 | 1.4 | 2.19 (0.45 to 6.41) | 0.39 (0.08 to 1.14) | 0.36 |
| C | 53,168 | 5 | 8.8 | 0.57 (0.18 to 1.33) | 0.10 (0.03 to 0.24) | 0.09 |
| D two-liner | 22,769 | 2 | 3.8 | 0.53 (0.06 to 1.92) | 0.09 (0.01 to 0.34) | 0.09 |
| D three-liner | 296 | 0 | 0.0 | 0.00 (0.00 to 76.85) | 0.00 (0.00 to 13.66) | 0.00 |
| CCC | 39,086 | 12 | 8.0 | 1.49 (0.77 to 2.61) | 0.27 (0.14 to 0.46) | 0.31 |

CCC against two-liner D, skill-adjusted: 2.81; 95% interval 0.63 to 25.89.

### Counting likely or possible

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 5 | 1.9 | 2.61 (0.85 to 6.09) | 0.76 (0.25 to 1.77) | 0.59 |
| C | 53,168 | 7 | 13.6 | 0.51 (0.21 to 1.06) | 0.15 (0.06 to 0.31) | 0.13 |
| D two-liner | 22,769 | 4 | 6.1 | 0.65 (0.18 to 1.67) | 0.19 (0.05 to 0.49) | 0.18 |
| D three-liner | 296 | 1 | 0.1 | 15.10 (0.38 to 84.15) | 4.39 (0.11 to 24.48) | 3.38 |
| CCC | 39,086 | 19 | 14.3 | 1.33 (0.80 to 2.08) | 0.39 (0.23 to 0.60) | 0.49 |

CCC against two-liner D, skill-adjusted: 2.04; 95% interval 0.68 to 8.23.

## Adjusted for speed skill

Quartiles over 2,772 pilots of their own on-course speed with the wing's effect taken off (speed model); pilots never timed form a fifth stratum.

### Counting likely

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 3 | 1.7 | 1.79 (0.37 to 5.23) | 0.32 (0.07 to 0.93) | 0.36 |
| C | 53,168 | 5 | 9.0 | 0.55 (0.18 to 1.29) | 0.10 (0.03 to 0.23) | 0.09 |
| D two-liner | 22,769 | 2 | 4.0 | 0.50 (0.06 to 1.82) | 0.09 (0.01 to 0.32) | 0.09 |
| D three-liner | 296 | 0 | 0.1 | 0.00 (0.00 to 70.18) | 0.00 (0.00 to 12.48) | 0.00 |
| CCC | 39,086 | 12 | 7.3 | 1.65 (0.85 to 2.88) | 0.29 (0.15 to 0.51) | 0.31 |

CCC against two-liner D, skill-adjusted: 3.28; 95% interval 0.73 to 30.16.

### Counting likely or possible

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 5 | 2.3 | 2.22 (0.72 to 5.17) | 0.64 (0.21 to 1.50) | 0.59 |
| C | 53,168 | 7 | 14.0 | 0.50 (0.20 to 1.03) | 0.15 (0.06 to 0.30) | 0.13 |
| D two-liner | 22,769 | 4 | 6.7 | 0.60 (0.16 to 1.53) | 0.17 (0.05 to 0.44) | 0.18 |
| D three-liner | 296 | 1 | 0.1 | 12.96 (0.33 to 72.19) | 3.77 (0.10 to 21.00) | 3.38 |
| CCC | 39,086 | 19 | 13.0 | 1.46 (0.88 to 2.28) | 0.43 (0.26 to 0.66) | 0.49 |

CCC against two-liner D, skill-adjusted: 2.45; 95% interval 0.81 to 9.91.

## Adjusted for competition experience

Tasks flown in the data, 2023 to 2026: a proxy for current comp experience.

### Counting likely

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 3 | 1.7 | 1.72 (0.35 to 5.02) | 0.31 (0.06 to 0.89) | 0.36 |
| C | 53,168 | 5 | 9.4 | 0.53 (0.17 to 1.24) | 0.09 (0.03 to 0.22) | 0.09 |
| D two-liner | 22,769 | 2 | 4.1 | 0.48 (0.06 to 1.75) | 0.09 (0.01 to 0.31) | 0.09 |
| D three-liner | 296 | 0 | 0.1 | 0.00 (0.00 to 63.93) | 0.00 (0.00 to 11.37) | 0.00 |
| CCC | 39,086 | 12 | 6.7 | 1.80 (0.93 to 3.15) | 0.32 (0.17 to 0.56) | 0.31 |

CCC against two-liner D, skill-adjusted: 3.72; 95% interval 0.83 to 34.26.

### Counting likely or possible

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 5 | 2.9 | 1.75 (0.57 to 4.09) | 0.51 (0.17 to 1.19) | 0.59 |
| C | 53,168 | 7 | 15.4 | 0.45 (0.18 to 0.93) | 0.13 (0.05 to 0.27) | 0.13 |
| D two-liner | 22,769 | 4 | 6.7 | 0.59 (0.16 to 1.52) | 0.17 (0.05 to 0.44) | 0.18 |
| D three-liner | 296 | 1 | 0.1 | 10.68 (0.27 to 59.48) | 3.11 (0.08 to 17.30) | 3.38 |
| CCC | 39,086 | 19 | 10.9 | 1.74 (1.05 to 2.72) | 0.51 (0.31 to 0.79) | 0.49 |

CCC against two-liner D, skill-adjusted: 2.94; 95% interval 0.98 to 11.87.

## Adjusted for ranking band and speed skill

Both together, 20 strata; with so few candidates the expected counts get noisy.

### Counting likely

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 3 | 1.7 | 1.81 (0.37 to 5.28) | 0.32 (0.07 to 0.94) | 0.36 |
| C | 53,168 | 5 | 8.4 | 0.59 (0.19 to 1.38) | 0.11 (0.03 to 0.25) | 0.09 |
| D two-liner | 22,769 | 2 | 3.7 | 0.53 (0.06 to 1.93) | 0.09 (0.01 to 0.34) | 0.09 |
| D three-liner | 296 | 0 | 0.1 | 0.00 (0.00 to 53.82) | 0.00 (0.00 to 9.57) | 0.00 |
| CCC | 39,086 | 12 | 8.1 | 1.48 (0.77 to 2.59) | 0.26 (0.14 to 0.46) | 0.31 |

CCC against two-liner D, skill-adjusted: 2.78; 95% interval 0.62 to 25.53.

### Counting likely or possible

| Class | Hours | Candidates | Expected from skill | SIR (95% interval) | Skill-adjusted per 1,000 h (95% interval) | Crude per 1,000 h |
| --- | --- | --- | --- | --- | --- | --- |
| B | 8,441 | 5 | 2.2 | 2.32 (0.75 to 5.41) | 0.67 (0.22 to 1.57) | 0.59 |
| C | 53,168 | 7 | 12.8 | 0.54 (0.22 to 1.12) | 0.16 (0.06 to 0.33) | 0.13 |
| D two-liner | 22,769 | 4 | 6.1 | 0.65 (0.18 to 1.67) | 0.19 (0.05 to 0.49) | 0.18 |
| D three-liner | 296 | 1 | 0.1 | 11.14 (0.28 to 62.04) | 3.24 (0.08 to 18.05) | 3.38 |
| CCC | 39,086 | 19 | 14.8 | 1.29 (0.77 to 2.01) | 0.37 (0.23 to 0.58) | 0.49 |

CCC against two-liner D, skill-adjusted: 1.97; 95% interval 0.65 to 7.96.

## Candidate rate by stratum, all classes

| Stratum | Hours | Likely | Per 1,000 h | Likely or possible | Per 1,000 h |
| --- | --- | --- | --- | --- | --- |
| 1 to 300 | 21,588 | 6 | 0.28 | 11 | 0.51 |
| 1,001 to 3,000 | 36,588 | 6 | 0.16 | 8 | 0.22 |
| 301 to 1,000 | 34,573 | 5 | 0.14 | 10 | 0.29 |
| over 3,000 or unranked | 31,010 | 5 | 0.16 | 7 | 0.23 |
| never timed | 1,993 | 1 | 0.50 | 1 | 0.50 |
| speed Q1 | 17,087 | 3 | 0.18 | 4 | 0.23 |
| speed Q2 | 31,128 | 4 | 0.13 | 5 | 0.16 |
| speed Q3 | 37,037 | 7 | 0.19 | 14 | 0.38 |
| speed Q4 | 36,514 | 7 | 0.19 | 12 | 0.33 |
| 1 to 5 tasks | 10,009 | 3 | 0.30 | 5 | 0.50 |
| 16 to 40 | 50,499 | 9 | 0.18 | 14 | 0.28 |
| 6 to 15 | 26,993 | 5 | 0.19 | 8 | 0.30 |
| no CIVL ID | 362 | 0 | 0.00 | 0 | 0.00 |
| over 40 | 35,896 | 5 | 0.14 | 9 | 0.25 |
