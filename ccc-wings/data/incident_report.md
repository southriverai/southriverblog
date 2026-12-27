# Incidents by glider class: incidents

- Pilot-tasks: 43,668, 124,611 hours airborne, 106 events, 461 tasks
- Candidates: 44: 22 likely incidents, 14 possible, 8 tracker artefacts (not counted)
- A candidate is a flight that ends in a long, fast descent straight to the ground. Likely: it starts with a sudden plunge, as a collapse or a spin does, and ends away from the field the other pilots land in. Possible: a steady descent, which may be big ears or a B-stall flown on purpose. See `scripts/incidents.py`; each candidate below links a chart to check by eye.

## Raw, by class

| Class | Pilot-tasks | Pilots | Hours | Likely | Per 1,000 hours (95% interval) | Likely or possible | Per 1,000 hours (95% interval) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B | 3,649 | 607 | 8,441 | 3 | 0.36 (0.07 to 1.04) | 5 | 0.59 (0.19 to 1.38) |
| C | 19,653 | 1,600 | 53,168 | 5 | 0.09 (0.03 to 0.22) | 7 | 0.13 (0.05 to 0.27) |
| D two-liner | 7,401 | 775 | 22,769 | 2 | 0.09 (0.01 to 0.32) | 4 | 0.18 (0.05 to 0.45) |
| D three-liner | 108 | 19 | 296 | 0 | 0.00 (0.00 to 12.47) | 1 | 3.38 (0.09 to 18.83) |
| CCC | 12,521 | 772 | 39,086 | 12 | 0.31 (0.16 to 0.54) | 19 | 0.49 (0.29 to 0.76) |
| A | 59 | 12 | 85 | 0 | 0.00 (0.00 to 43.30) | 0 | 0.00 (0.00 to 43.30) |
| D lines unknown | 277 | 61 | 767 | 0 | 0.00 (0.00 to 4.81) | 0 | 0.00 (0.00 to 4.81) |

## Rate ratio against two-liner D

Exact: from how the candidates of the two classes split, given their hours. Same ranking band: Mantel-Haenszel across the CIVL ranking bands (1 to 300, 301 to 1,000, 1,001 to 3,000, over 3,000 or unranked), so each class is compared with two-liner D pilots of the same band. A ratio above 1 means more per hour than two-liner D. Where one side has none, the exact interval still bounds the ratio on one side.

**Likely**

| Class | Raw, exact (95% interval) | Same ranking band (95% interval) |
| --- | --- | --- |
| B | 4.05 (0.46 to 48.44) | 2.62 (0.59 to 11.54) |
| C | 1.07 (0.18 to 11.24) | 0.85 (0.17 to 4.32) |
| D three-liner | 0.00 (0.00 to 409.76) | not defined: none on one side |
| CCC | 3.50 (0.78 to 32.15) | 3.32 (0.52 to 21.27) |

**Likely or possible**

| Class | Raw, exact (95% interval) | Same ranking band (95% interval) |
| --- | --- | --- |
| B | 3.37 (0.73 to 16.99) | 2.90 (0.67 to 12.62) |
| C | 0.75 (0.19 to 3.49) | 0.67 (0.19 to 2.34) |
| D three-liner | 19.24 (0.39 to 194.42) | 14.73 (2.09 to 103.95) |
| CCC | 2.77 (0.92 to 11.18) | 2.48 (0.65 to 9.47) |

**CCC against C and D two-liner together**

| Count | CCC | C and D two-liner | Raw, exact (95% interval) | Same ranking band (95% interval) |
| --- | --- | --- | --- | --- |
| likely | 12 in 39,086 h | 7 in 75,937 h | 3.33 (1.21 to 9.98) | 4.54 (1.08 to 19.18) |
| likely or possible | 19 in 39,086 h | 11 in 75,937 h | 3.36 (1.52 to 7.81) | 3.17 (1.17 to 8.61) |

## Hours by CIVL ranking band

| Band | B hours (likely, possible) | C hours (likely, possible) | D two-liner hours (likely, possible) | D three-liner hours (likely, possible) | CCC hours (likely, possible) |
| --- | --- | --- | --- | --- | --- |
| 1 to 300 | 45 (0, 0) | 3,178 (0, 1) | 1,819 (0, 0) | 0 (0, 0) | 16,546 (6, 4) |
| 301 to 1,000 | 175 (0, 0) | 13,303 (0, 0) | 8,354 (0, 1) | 9 (0, 1) | 12,733 (5, 3) |
| 1,001 to 3,000 | 1,790 (2, 0) | 21,849 (3, 1) | 8,386 (1, 1) | 161 (0, 0) | 4,402 (0, 0) |
| over 3,000 or unranked | 6,431 (1, 2) | 14,839 (2, 0) | 4,209 (1, 0) | 126 (0, 0) | 5,405 (1, 0) |

## Tracks left out, by class

A track is left out when its altitude near the end of the flight cannot be read, it has no flight in it, or its flight is under ten minutes. If one class lost far more than another, the comparison would lean.

| Class | Pilot-tasks | Left out | Share | altitude glitches near the end | flight under 10 minutes | never airborne | no altitude | short track |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B | 3,836 | 187 | 4.9% | 3 | 66 | 103 | 0 | 15 |
| C | 20,184 | 531 | 2.6% | 15 | 206 | 281 | 0 | 29 |
| D two-liner | 7,605 | 204 | 2.7% | 24 | 40 | 107 | 1 | 32 |
| D three-liner | 118 | 10 | 8.5% | 0 | 4 | 5 | 0 | 1 |
| CCC | 12,772 | 251 | 2.0% | 37 | 39 | 118 | 0 | 57 |
| A | 70 | 11 | 15.7% | 0 | 2 | 9 | 0 | 0 |
| D lines unknown | 291 | 14 | 4.8% | 0 | 3 | 10 | 0 | 1 |

## What these hours can show

- If CCC had 1.5x the two-liner D rate, at the overall rate of likely incidents seen here CCC would show about 10.4 against 4.0 on two-liner D.
- If CCC had 2x the two-liner D rate, at the overall rate of likely incidents seen here CCC would show about 13.8 against 4.0 on two-liner D.
- If CCC had 3x the two-liner D rate, at the overall rate of likely incidents seen here CCC would show about 20.7 against 4.0 on two-liner D.
- If CCC had 5x the two-liner D rate, at the overall rate of likely incidents seen here CCC would show about 34.5 against 4.0 on two-liner D.

With fewer than about ten on each side, only a ratio of several times could be told apart from chance.

## Candidates

A best-effort list that the script made from published tracks. It has not been confirmed flight by flight.

| Event | Task | Class | Glider | Grade | Kind | Drop | Onset, mean sink (m/s) | Ground speed (km/h) | Others landed within 1 km | Chart |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| montegrappa-trophy-2023 | 2023-04-07 | CCC | ozone/enzo3 | likely | reserve | 298 m in 46 s | -8.4, -6.1 | 12.9 | 1 | candidates/001-likely-montegrappa-trophy-2023-2023-04-07.png |
| montegrappa-trophy-2023 | 2023-04-08 | D two-liner | ozone/zeno2 | likely | reserve | 746 m in 118 s | -12.0, -6.2 | 15.8 | 0 | candidates/002-likely-montegrappa-trophy-2023-2023-04-08.png |
| fo2023 | 2023-05-05 | CCC | ozone/enzo3 | likely | reserve | 290 m in 38 s | -12.3, -7.3 | 15.4 | 0 | candidates/003-likely-fo2023-2023-05-05.png |
| no2023 | 2023-06-19 | B | nova/mentor7light | likely | reserve | 488 m in 92 s | -10.7, -5.3 | 22.6 | 4 | candidates/004-likely-no2023-2023-06-19.png |
| bpc2023 | 2023-09-07 | CCC | ozone/enzo3 | likely | fast drop | 104 m in 16 s | -8.1, -6.4 | 25.0 | 0 | candidates/005-likely-bpc2023-2023-09-07.png |
| epc2024 | 2024-05-30 | CCC | ozone/enzo3 | likely | reserve | 465 m in 66 s | -11.6, -6.9 | 22.1 | 0 | candidates/006-likely-epc2024-2024-05-30.png |
| us-open-paragliding-2024 | 2024-06-29 | CCC | ozone/enzo3 | likely | reserve | 227 m in 38 s | -10.3, -5.7 | 18.8 | 1 | candidates/007-likely-us-open-paragliding-2024-2024-06-29.png |
| us-open-paragliding-2024 | 2024-06-29 | D two-liner | ozone/zeolitegt | likely | reserve | 1026 m in 176 s | -8.5, -5.8 | 15.7 | 1 | candidates/008-likely-us-open-paragliding-2024-2024-06-29.png |
| monarca2025 | 2025-01-15 | CCC | ozone/enzo3 | likely | reserve | 81 m in 18 s | -11.9, -4.6 | 8.8 | 0 | candidates/009-likely-monarca2025-2025-01-15.png |
| cn2025 | 2025-01-31 | CCC | ozone/enzo3 | likely | reserve | 690 m in 120 s | -10.6, -5.7 | 18.4 | 0 | candidates/010-likely-cn2025-2025-01-31.png |
| cn2025 | 2025-02-01 | CCC | niviuk/icepeakxone | likely | reserve | 783 m in 112 s | -10.2, -7.0 | 17.1 | 0 | candidates/011-likely-cn2025-2025-02-01.png |
| fo2025 | 2025-06-22 | C | phi/allegro | likely | reserve | 203 m in 24 s | -10.7, -8.0 | 18.7 | 0 | candidates/012-likely-fo2025-2025-06-22.png |
| srs-2025-3 | 2025-07-03 | C | ozone/photon | likely | reserve | 162 m in 24 s | -9.7, -6.5 | 15.0 | 0 | candidates/013-likely-srs-2025-3-2025-07-03.png |
| 21th-monarca-paragldiding-open-2026 | 2026-01-12 | CCC | ozone/enzo | likely | reserve | 1056 m in 178 s | -12.8, -5.9 | 20.3 | 0 | candidates/014-likely-21th-monarca-paragldiding-open-2026-2026-01-12.png |
| 21th-monarca-paragldiding-open-2026 | 2026-01-14 | CCC | ozone/enzo3 | likely | reserve | 86 m in 18 s | -11.2, -4.7 | 18.2 | 0 | candidates/015-likely-21th-monarca-paragldiding-open-2026-2026-01-14.png |
| 21th-monarca-paragldiding-open-2026 | 2026-01-15 | C | ozone/photon | likely | reserve | 899 m in 140 s | -8.5, -6.4 | 22.0 | 0 | candidates/016-likely-21th-monarca-paragldiding-open-2026-2026-01-15.png |
| bwo2026 | 2026-02-14 | C | 777/queen3 | likely | reserve | 459 m in 84 s | -9.2, -5.5 | 15.4 | 0 | candidates/017-likely-bwo2026-2026-02-14.png |
| pao2026 | 2026-07-09 | CCC | niviuk/icepeakxone | likely | reserve | 860 m in 124 s | -9.9, -6.9 | 17.2 | 1 | candidates/018-likely-pao2026-2026-07-09.png |
| pao2026 | 2026-07-09 | CCC | ozone/enzo3 | likely | reserve | 853 m in 122 s | -10.1, -7.0 | 15.6 | 1 | candidates/019-likely-pao2026-2026-07-09.png |
| pao2026 | 2026-07-10 | C | niviuk/artik6 | likely | reserve | 1832 m in 284 s | -8.7, -6.4 | 19.9 | 0 | candidates/020-likely-pao2026-2026-07-10.png |
| bst2026 | 2026-09-15 | B | flow/freedom2 | likely | reserve | 371 m in 36 s | -13.4, -9.9 | 14.7 | 0 | candidates/021-likely-bst2026-2026-09-15.png |
| bst2026 | 2026-09-18 | B | ozone/rush | likely | fast drop | 169 m in 20 s | -11.8, -8.2 | 33.1 | 1 | candidates/022-likely-bst2026-2026-09-18.png |
| us-open-paragliding-2023 | 2023-06-26 | CCC | gin/boomerang12 | possible | reserve | 1059 m in 208 s | -6.5, -5.1 | 16.5 | 1 | candidates/023-possible-us-open-paragliding-2023-2023-06-26.png |
| fo2024 | 2024-04-26 | D three-liner | ozone/lm7 | possible | reserve | 157 m in 32 s | -5.5, -4.8 | 24.2 | 0 | candidates/024-possible-fo2024-2024-04-26.png |
| us-open-paragliding-2024 | 2024-06-28 | CCC | ozone/enzo | possible | reserve | 131 m in 26 s | -5.5, -5.0 | 15.5 | 0 | candidates/025-possible-us-open-paragliding-2024-2024-06-28.png |
| us-open-paragliding-2024 | 2024-06-29 | CCC | ozone/enzo3 | possible | reserve | 397 m in 78 s | -6.0, -5.1 | 16.1 | 0 | candidates/026-possible-us-open-paragliding-2024-2024-06-29.png |
| bpo2024 | 2024-07-09 | D two-liner | ozone/zeno2 | possible | reserve | 100 m in 20 s | -5.4, -4.8 | 17.8 | 0 | candidates/027-possible-bpo2024-2024-07-09.png |
| 2024-south-africa | 2024-12-19 | B | ozone/buzzz7 | possible | reserve | 146 m in 28 s | -6.4, -5.0 | 24.0 | 0 | candidates/028-possible-2024-south-africa-2024-12-19.png |
| ozone-chelan-open-2025 | 2025-06-16 | B | ozone/rush6 | possible | reserve | 195 m in 40 s | -5.7, -4.8 | 17.9 | 0 | candidates/029-possible-ozone-chelan-open-2025-2025-06-16.png |
| us-open-paragliding-2025 | 2025-06-23 | D two-liner | ozone/zeno2 | possible | reserve | 660 m in 110 s | -7.5, -6.0 | 17.8 | 0 | candidates/030-possible-us-open-paragliding-2025-2025-06-23.png |
| us-open-paragliding-2025 | 2025-06-25 | CCC | ozone/enzo3 | possible | reserve | 232 m in 42 s | -6.8, -5.5 | 16.4 | 0 | candidates/031-possible-us-open-paragliding-2025-2025-06-25.png |
| belgian-paragliding-open-2025 | 2025-07-09 | CCC | ozone/enzo3 | possible | reserve | 290 m in 56 s | -6.2, -5.1 | 18.4 | 0 | candidates/032-possible-belgian-paragliding-open-2025-2025-07-09.png |
| openacional2026 | 2026-01-23 | CCC | ozone/enzo3 | possible | reserve | 616 m in 102 s | -7.0, -6.0 | 13.2 | 0 | candidates/033-possible-openacional2026-2026-01-23.png |
| srs-2026-3 | 2026-06-12 | C | gin/gto3 | possible | reserve | 96 m in 22 s | -4.8, -4.3 | 23.6 | 0 | candidates/034-possible-srs-2026-3-2026-06-12.png |
| us-open-paragliding-2026 | 2026-06-22 | CCC | ozone/enzo | possible | reserve | 442 m in 80 s | -6.3, -5.5 | 16.1 | 0 | candidates/035-possible-us-open-paragliding-2026-2026-06-22.png |
| srs-2026-5 | 2026-08-28 | C | bgd/cure3 | possible | reserve | 367 m in 52 s | -10.2, -6.9 | 17.4 | 70 | candidates/036-possible-srs-2026-5-2026-08-28.png |
| roldanillo2023 | 2023-01-27 | D two-liner | ozone/zeno2 | artefact: gap in the track | fast drop | 291 m in 98 s | -16.2, -9.7 | 64.7 | 0 | candidates/037-artefact-roldanillo2023-2023-01-27.png |
| americas2023 | 2023-02-02 | D two-liner | niviuk/peak5 | artefact: altitude filled in by the tracker | reserve | 338 m in 66 s | -5.9, -5.1 | 18.2 | 2 | candidates/038-artefact-americas2023-2023-02-02.png |
| nrw-cup-2023 | 2023-04-30 | B | skywalk/cumeo | artefact: gap in the track | reserve | 129 m in 127 s | -9.6, -7.3 | 21.6 | 0 | candidates/039-artefact-nrw-cup-2023-2023-04-30.png |
| srs-2023-2 | 2023-06-07 | C | airdesign/volt4 | artefact: gap in the track | fast drop | 438 m in 36 s | -20.1, -13.5 | 45.6 | 50 | candidates/040-artefact-srs-2023-2-2023-06-07.png |
| srs-2023-2 | 2023-06-07 | C | ozone/photon | artefact: gap in the track | reserve | 85 m in 19 s | -6.4, -5.5 | 16.0 | 50 | candidates/041-artefact-srs-2023-2-2023-06-07.png |
| v2_bwo2024 | 2024-02-01 | C | ozone/photon | artefact: altitude filled in by the tracker | reserve | 564 m in 114 s | -5.3, -4.9 | 22.8 | 0 | candidates/042-artefact-v2_bwo2024-2024-02-01.png |
| niviukcolombia2024 | 2024-02-09 | CCC | niviuk/icepeakxone | artefact: altitude filled in by the tracker | reserve | 334 m in 66 s | -12.8, -5.0 | 23.5 | 0 | candidates/043-artefact-niviukcolombia2024-2024-02-09.png |
| niviukcolombia2024 | 2024-02-09 | CCC | ozone/enzo3 | artefact: altitude filled in by the tracker | reserve | 103 m in 22 s | -36.4, -4.6 | 15.8 | 0 | candidates/044-artefact-niviukcolombia2024-2024-02-09.png |
