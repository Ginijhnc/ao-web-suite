# Indexador Grh preview benchmark

2026-12-14T02:31:16.798Z. 3 rounds, took 154s. Calibration 55.8 ms. See specs.txt for the PC.

Every table shows all rounds together. The round medians show how much the rounds differed.

0 page errors, 0 console errors, 6 console warnings. See session.log.

## Render time: click to pixels (ms)

| Scenario | Target | n | Median | p90 | Min | Max | MAD | Round medians |
|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 30 | 314.4 | 316.9 | 313.7 | 327.1 | 0.2 | 314.5 / 314.35 / 314.35 |
| first-click-after-preload | Grh 1204 | 30 | 316.15 | 323 | 314 | 347.2 | 1.75 | 318.3 / 315.3 / 314.75 |
| first-click-after-preload | Arma 10 | 30 | 314.5 | 317.5 | 313.6 | 325.1 | 0.3 | 314.4 / 314.55 / 314.55 |
| click-during-preload | Grh 14 | 12 | 331.35 | 332.1 | 314.3 | 333.1 | 0.5 | 323.15 / 331.35 / 331.3 |
| click-during-preload | Grh 1204 | 9 | 331.6 | 348 | 313.1 | 348 | 3.4 | 332 / 331.4 / 331.6 |
| click-during-preload | Arma 10 | 9 | 331.7 | 347.6 | 304.8 | 347.6 | 15.9 | 331.7 / 331.7 / 315.7 |
| repeat-click | Grh 14 | 30 | 14.15 | 14.5 | 5 | 14.5 | 0.15 | 14.1 / 14.15 / 14.3 |
| repeat-click | Grh 1204 | 30 | 14.1 | 14.4 | 9.9 | 14.5 | 0.2 | 14.1 / 14.1 / 14.4 |
| repeat-click | Arma 10 | 30 | 14.1 | 14.5 | 7.7 | 15.3 | 0.2 | 14.1 / 14 / 14.35 |

## Where the time goes (medians, ms after the click)

Commit and textures ready are points in time. The others are durations. Spinner mounted is how long the app was in its loading state. Spinner visible is how long you could actually see the spinner, since it fades in after a delay.

| Scenario | Target | Input delay | Handler | Commit | Waited on decode | Textures ready | Reveal wait | First draw cost | Draw to paint | Spinner mounted | Spinner visible | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0.9 | 1.1 | 1.9 | 0 | 1.9 | 304.1 | 0.2 | 8.85 | 304.25 | 0 | 314.4 |
| first-click-after-preload | Grh 1204 | 0.7 | 1 | 1.7 | 0 | 1.7 | 304.4 | 0.1 | 9.5 | 304.85 | 0 | 316.15 |
| first-click-after-preload | Arma 10 | 0.8 | 1.2 | 1.85 | 0 | 1.85 | 304.7 | 0.15 | 8.25 | 304.55 | 0 | 314.5 |
| click-during-preload | Grh 14 | 0.6 | 0.5 | 1.1 | 143 | 143 | 168.8 | 0.2 | 17.15 | 273.9 | 0 | 331.35 |
| click-during-preload | Grh 1204 | 0.6 | 0.5 | 1.1 | 254.2 | 254.2 | 61 | 0.2 | 17.1 | 274.5 | 0 | 331.6 |
| click-during-preload | Arma 10 | 0.6 | 0.5 | 1.1 | 244.4 | 244.4 | 59.1 | 0.4 | 17 | 272.4 | 0 | 331.7 |
| repeat-click | Grh 14 | 0.7 | 0.9 | 1.6 | 0 | 1.6 | 0 | 0.1 | 12.55 | 0 | 0 | 14.15 |
| repeat-click | Grh 1204 | 0.7 | 1 | 1.65 | 0 | 1.65 | 0 | 0.1 | 12.5 | 0 | 0 | 14.1 |
| repeat-click | Arma 10 | 0.7 | 1.15 | 1.8 | 0 | 1.8 | 0 | 0.1 | 12.3 | 0 | 0 | 14.1 |

## Counts (medians, the same on any PC)

| Scenario | Target | Spinner mounted | Spinner visible | React commits | IDB reads | IDB bytes | Decodes | Decoded bytes | rAF callbacks pending | Canvases |
|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 1 |
| first-click-after-preload | Grh 1204 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 1 |
| first-click-after-preload | Arma 10 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | 4 | 4 |
| click-during-preload | Grh 14 | 1 | 0 | 7 | 2 | 17789445 | 2 | 108352176 | 0 | 1 |
| click-during-preload | Grh 1204 | 1 | 0 | 8 | 2 | 17789445 | 2 | 108352176 | 1 | 1 |
| click-during-preload | Arma 10 | 1 | 0 | 7 | 2 | 17789445 | 2 | 108352176 | 4 | 4 |
| repeat-click | Grh 14 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| repeat-click | Grh 1204 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| repeat-click | Arma 10 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 4 | 4 |

## Main thread, CPU and memory (medians)

| Scenario | Target | Long frames | Blocking ms | Script ms | Layout ms | Style ms | Task ms | Renderer CPU ms | GPU process CPU ms | Draw calls | Heap MB | Heap delta MB | DOM nodes delta | Renderer private delta MB | GPU memory delta MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0 | 0 | 3.21 | 0.3 | 1.37 | 14.84 | 31.25 | 31.25 | 1 | 12.18 | 0.56 | 4 | 0.04 | 24.14 |
| first-click-after-preload | Grh 1204 | 0 | 0 | 3.22 | 0.28 | 1.34 | 15.48 | 54.69 | 54.69 | 1 | 15.44 | 0.54 | 4 | 0.06 | 63.81 |
| first-click-after-preload | Arma 10 | 0 | 0 | 3.58 | 0.35 | 1.21 | 15.97 | 46.88 | 62.5 | 5 | 16.56 | 0.57 | 13 | -0.05 | -5.13 |
| click-during-preload | Grh 14 | 0 | 0 | 29.68 | 5.34 | 38.28 | 174.3 | 468.76 | 140.63 | 1 | 11.83 | -3.92 | -593.5 |  |  |
| click-during-preload | Grh 1204 | 0 | 0 | 31.19 | 5.88 | 39.16 | 177.22 | 515.63 | 171.88 | 1 | 14.58 | 1.9 | 853 |  |  |
| click-during-preload | Arma 10 | 0 | 0 | 29.6 | 5.14 | 41.24 | 159.53 | 468.75 | 140.63 | 4 | 14.68 | 1.79 | 745 |  |  |
| repeat-click | Grh 14 | 0 | 0 | 1.35 | 0.13 | 0.87 | 9.88 | 31.25 | 15.63 | 1 | 18.1 | 0.42 | 3 |  |  |
| repeat-click | Grh 1204 | 0 | 0 | 1.49 | 0.13 | 0.73 | 10.05 | 15.63 | 15.63 | 1 | 18.63 | 0.43 | 3 |  |  |
| repeat-click | Arma 10 | 0 | 0 | 1.67 | 0.16 | 0.79 | 10.82 | 31.25 | 23.44 | 4 | 21.46 | 0.44 | 9 |  |  |

## Texture state at click (click-during-preload)

| Target | not-started | reading | decoding | ready |
|---|---|---|---|---|
| Grh 14 | 12 | 0 | 0 | 0 |
| Grh 1204 | 9 | 0 | 0 | 0 |
| Arma 10 | 9 | 0 | 0 | 0 |

## Preload (first-click-after-preload resets, medians)

| Atlas | n | File MB | Decoded MB | IDB ms | Decode ms | Started after mount ms | Done after mount ms |
|---|---|---|---|---|---|---|---|
| a0.png | 30 | 10.67 | 64 | 9.8 | 151.25 | 26.75 | 202.7 |
| a1.png | 30 | 6.29 | 39.33 | 14.55 | 81.95 | -3.25 | 98.3 |

## Process memory (MB, read after each scenario)

| Round | Point | Renderer working set | Renderer private | Renderer GPU memory | GPU process working set | GPU process private | GPU process GPU memory |
|---|---|---|---|---|---|---|---|
| 1 | start | 413.15 | 275.86 | 0 | 281.3 | 217.35 | 166.36 |
| 1 | first-click-after-preload | 537.98 | 329.61 | 0 | 689.22 | 560.57 | 450.21 |
| 1 | click-during-preload | 508.91 | 295.96 | 0 | 773.04 | 643.97 | 480.46 |
| 1 | repeat-click | 518.61 | 305.2 | 0 | 538.68 | 408.8 | 337.07 |
| 2 | start | 413.14 | 273.11 | 0 | 280.8 | 215.67 | 166.07 |
| 2 | first-click-after-preload | 506.04 | 294.86 | 0 | 692.6 | 562.84 | 449.58 |
| 2 | click-during-preload | 670.99 | 455.79 | 0 | 756.82 | 626.96 | 479.58 |
| 2 | repeat-click | 514.64 | 300.48 | 0 | 534.23 | 403.52 | 334.18 |
| 3 | start | 413.03 | 273.43 | 0 | 286.77 | 222.63 | 169.79 |
| 3 | first-click-after-preload | 536.25 | 326.11 | 0 | 691.91 | 563.04 | 449.04 |
| 3 | click-during-preload | 509 | 294.29 | 0 | 753.18 | 624.28 | 478.06 |
| 3 | repeat-click | 521.17 | 307.55 | 0 | 532.16 | 402.58 | 336.39 |
