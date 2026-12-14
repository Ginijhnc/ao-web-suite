# Indexador Grh preview benchmark

2026-12-14T02:16:30.916Z. 3 rounds, took 164s. Calibration 55.4 ms. See specs.txt for the PC.

Every table shows all rounds together. The round medians show how much the rounds differed.

0 page errors, 0 console errors, 6 console warnings. See session.log.

## Render time: click to pixels (ms)

| Scenario | Target | n | Median | p90 | Min | Max | MAD | Round medians |
|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 30 | 314.6 | 314.8 | 313.6 | 315.1 | 0.2 | 314.7 / 314.65 / 314.35 |
| first-click-after-preload | Grh 1204 | 30 | 316.65 | 320.7 | 313.7 | 339.1 | 2.2 | 317.4 / 315.45 / 316.65 |
| first-click-after-preload | Arma 10 | 30 | 314.7 | 315 | 312.8 | 315.7 | 0.2 | 314.45 / 314.8 / 314.9 |
| click-during-preload | Grh 14 | 12 | 331.65 | 332.2 | 314.2 | 335.1 | 0.4 | 331.8 / 323.5 / 331.6 |
| click-during-preload | Grh 1204 | 9 | 331.6 | 333.1 | 315 | 333.1 | 1.5 | 331.6 / 331.8 / 315.7 |
| click-during-preload | Arma 10 | 9 | 316.6 | 348.4 | 315 | 348.4 | 1.6 | 331.3 / 331 / 315 |
| repeat-click | Grh 14 | 30 | 14.7 | 15 | 12.9 | 15.4 | 0.2 | 14.45 / 14.65 / 14.75 |
| repeat-click | Grh 1204 | 30 | 14.7 | 15.3 | 13.5 | 15.4 | 0.2 | 14.65 / 14.65 / 14.8 |
| repeat-click | Arma 10 | 30 | 14.5 | 15 | 13.7 | 15.2 | 0.25 | 14.65 / 14.55 / 14.5 |

## Where the time goes (medians, ms after the click)

Commit and textures ready are points in time. The others are durations.

| Scenario | Target | Input delay | Handler | Commit | Waited on decode | Textures ready | Reveal wait | First draw cost | Draw to paint | Spinner visible | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0.9 | 1.1 | 2 | 0 | 2 | 304.25 | 0.1 | 8.15 | 304.45 | 314.6 |
| first-click-after-preload | Grh 1204 | 0.8 | 1.1 | 1.75 | 0 | 1.75 | 303.9 | 0.1 | 9.7 | 304.05 | 316.65 |
| first-click-after-preload | Arma 10 | 0.9 | 1.2 | 2 | 0 | 2 | 305.6 | 0.2 | 7.05 | 305.6 | 314.7 |
| click-during-preload | Grh 14 | 0.6 | 0.6 | 1.1 | 153 | 153 | 154.1 | 0.2 | 17.1 | 272.65 | 331.65 |
| click-during-preload | Grh 1204 | 0.6 | 0.6 | 1.1 | 265.7 | 265.7 | 44.9 | 0.3 | 17.1 | 270.8 | 331.6 |
| click-during-preload | Arma 10 | 0.6 | 0.6 | 1.2 | 263.1 | 263.1 | 43.5 | 0.2 | 16.8 | 260.8 | 316.6 |
| repeat-click | Grh 14 | 0.7 | 1 | 1.65 | 0 | 1.65 | 0 | 0.1 | 13 | 0 | 14.7 |
| repeat-click | Grh 1204 | 0.8 | 1 | 1.8 | 0 | 1.8 | 0 | 0.1 | 12.95 | 0 | 14.7 |
| repeat-click | Arma 10 | 0.75 | 1.2 | 1.85 | 0 | 1.85 | 0 | 0.1 | 12.65 | 0 | 14.5 |

## Counts (medians, the same on any PC)

| Scenario | Target | Spinner shown | React commits | IDB reads | IDB bytes | Decodes | Decoded bytes | rAF callbacks pending | Canvases |
|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 1 |
| first-click-after-preload | Grh 1204 | 1 | 2 | 0 | 0 | 0 | 0 | 1 | 1 |
| first-click-after-preload | Arma 10 | 1 | 2 | 0 | 0 | 0 | 0 | 4 | 4 |
| click-during-preload | Grh 14 | 1 | 7 | 2 | 17789445 | 2 | 108352176 | 0 | 1 |
| click-during-preload | Grh 1204 | 1 | 8 | 2 | 17789445 | 2 | 108352176 | 1 | 1 |
| click-during-preload | Arma 10 | 1 | 7 | 2 | 17789445 | 2 | 108352176 | 4 | 4 |
| repeat-click | Grh 14 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| repeat-click | Grh 1204 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| repeat-click | Arma 10 | 0 | 1 | 0 | 0 | 0 | 0 | 4 | 4 |

## Main thread, CPU and memory (medians)

| Scenario | Target | Long frames | Blocking ms | Script ms | Layout ms | Style ms | Task ms | Renderer CPU ms | GPU process CPU ms | Draw calls | Heap MB | Heap delta MB | DOM nodes delta | Renderer private delta MB | GPU memory delta MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0 | 0 | 3.33 | 0.34 | 1.69 | 16.35 | 46.88 | 62.5 | 1 | 12.19 | 0.56 | 4 | 0.06 | 24.15 |
| first-click-after-preload | Grh 1204 | 0 | 0 | 3.31 | 0.3 | 1.74 | 17.86 | 62.5 | 62.5 | 1 | 15.37 | 0.54 | 4 | 0.06 | 63.83 |
| first-click-after-preload | Arma 10 | 0 | 0 | 3.98 | 0.39 | 1.46 | 17.63 | 46.88 | 46.88 | 5 | 16.49 | 0.57 | 13 | 0.04 | -5.13 |
| click-during-preload | Grh 14 | 0 | 0 | 32.66 | 5.18 | 39.6 | 173.68 | 546.88 | 140.63 | 1 | 14.51 | 1.73 | 729.5 |  |  |
| click-during-preload | Grh 1204 | 0 | 0 | 34.34 | 5.64 | 43.2 | 196.08 | 578.13 | 156.25 | 1 | 11.83 | -3.92 | -1074 |  |  |
| click-during-preload | Arma 10 | 0 | 0 | 32.3 | 5.31 | 41.97 | 168.79 | 531.25 | 187.5 | 4 | 14.6 | 1.85 | 744 |  |  |
| repeat-click | Grh 14 | 0 | 0 | 1.49 | 0.13 | 1.16 | 11.41 | 23.44 | 15.63 | 1 | 19.92 | 0.42 | 3 |  |  |
| repeat-click | Grh 1204 | 0 | 0 | 1.7 | 0.14 | 0.95 | 11.9 | 31.25 | 15.63 | 2 | 18.76 | 0.44 | 3 |  |  |
| repeat-click | Arma 10 | 0 | 0 | 1.89 | 0.16 | 1.02 | 12.49 | 39.07 | 15.63 | 8 | 19.94 | 0.44 | 9 |  |  |

## Texture state at click (click-during-preload)

| Target | not-started | reading | decoding | ready |
|---|---|---|---|---|
| Grh 14 | 12 | 0 | 0 | 0 |
| Grh 1204 | 9 | 0 | 0 | 0 |
| Arma 10 | 9 | 0 | 0 | 0 |

## Preload (first-click-after-preload resets, medians)

| Atlas | n | File MB | Decoded MB | IDB ms | Decode ms | Started after mount ms | Done after mount ms |
|---|---|---|---|---|---|---|---|
| a0.png | 30 | 10.67 | 64 | 14.4 | 157.45 | 30.25 | 216.7 |
| a1.png | 30 | 6.29 | 39.33 | 16.15 | 89.5 | -2.6 | 108.85 |

## Process memory (MB, read after each scenario)

| Round | Point | Renderer working set | Renderer private | Renderer GPU memory | GPU process working set | GPU process private | GPU process GPU memory |
|---|---|---|---|---|---|---|---|
| 1 | start | 426.89 | 290.88 | 0 | 283.94 | 219.4 | 168.48 |
| 1 | first-click-after-preload | 643.86 | 433.35 | 0 | 668.67 | 539.3 | 449.8 |
| 1 | click-during-preload | 801 | 590.36 | 0 | 728.2 | 598.39 | 479.72 |
| 1 | repeat-click | 527.31 | 316.11 | 0 | 534.42 | 404.1 | 338.03 |
| 2 | start | 417.62 | 277.05 | 0 | 280.11 | 215.78 | 164.4 |
| 2 | first-click-after-preload | 538.01 | 321.36 | 0 | 666.41 | 537.28 | 449.83 |
| 2 | click-during-preload | 511.07 | 294.52 | 0 | 726.77 | 597.54 | 478.39 |
| 2 | repeat-click | 526.6 | 310.77 | 0 | 534.54 | 404.61 | 336.03 |
| 3 | start | 413.27 | 269.73 | 0 | 275.91 | 211.82 | 164.43 |
| 3 | first-click-after-preload | 635.41 | 416.07 | 0 | 720.84 | 592.15 | 450.08 |
| 3 | click-during-preload | 791.1 | 571.7 | 0 | 782.17 | 653.35 | 481.04 |
| 3 | repeat-click | 515.66 | 295.64 | 0 | 528.84 | 399.14 | 336.59 |
