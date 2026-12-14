# Indexador Grh preview benchmark

2026-12-14T22:40:09.785Z. 3 rounds, took 123s. Calibration 55.7 ms. See specs.txt for the PC.

Every table shows all rounds together. The round medians show how much the rounds differed.

0 page errors, 0 console errors, 6 console warnings. See session.log.

## Render time: click to pixels (ms)

| Scenario | Target | n | Median | p90 | Min | Max | MAD | Round medians |
|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 30 | 14.2 | 14.5 | 6 | 15.2 | 0.2 | 13.95 / 14.35 / 14.2 |
| first-click-after-preload | Grh 1204 | 30 | 14.55 | 16.7 | 13.9 | 26.6 | 0.55 | 14.6 / 14.4 / 14.75 |
| first-click-after-preload | Arma 10 | 30 | 14.45 | 14.7 | 13.7 | 15.3 | 0.15 | 14.4 / 14.45 / 14.55 |
| click-during-preload | Grh 14 | 12 | 331.2 | 331.7 | 314.5 | 348.2 | 0.45 | 324.35 / 331.35 / 331.25 |
| click-during-preload | Grh 1204 | 9 | 331.4 | 333.5 | 315.6 | 333.5 | 0.6 | 330.8 / 331.5 / 331.8 |
| click-during-preload | Arma 10 | 9 | 330.5 | 357.8 | 314.6 | 357.8 | 8.6 | 315.7 / 321.9 / 330.8 |
| repeat-click | Grh 14 | 30 | 14.2 | 14.5 | 6.6 | 14.6 | 0.2 | 14.3 / 14.2 / 14.15 |
| repeat-click | Grh 1204 | 30 | 14.2 | 14.5 | 8 | 15.1 | 0.2 | 14.25 / 14.15 / 14.15 |
| repeat-click | Arma 10 | 30 | 14.2 | 14.6 | 11.1 | 15.4 | 0.3 | 14.25 / 14.15 / 14.2 |

## Where the time goes (medians, ms after the click)

Commit and textures ready are points in time. The others are durations. Spinner mounted is how long the app was in its loading state. Spinner visible is how long you could actually see the spinner, since it fades in after a delay.

| Scenario | Target | Input delay | Handler | Commit | Waited on decode | Textures ready | Reveal wait | First draw cost | Draw to paint | Spinner mounted | Spinner visible | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0.9 | 1.2 | 2 | 0 | 2 | 0 | 0.1 | 12.2 | 0 | 0 | 14.2 |
| first-click-after-preload | Grh 1204 | 0.7 | 1.15 | 1.8 | 0 | 1.8 | 0 | 0.1 | 12.8 | 0 | 0 | 14.55 |
| first-click-after-preload | Arma 10 | 0.8 | 1.4 | 2.1 | 0 | 2.1 | 0 | 0.1 | 12.3 | 0 | 0 | 14.45 |
| click-during-preload | Grh 14 | 0.6 | 0.55 | 1.15 | 142.25 | 142.25 | 174.4 | 0.2 | 17.1 | 274.35 | 0 | 331.2 |
| click-during-preload | Grh 1204 | 0.6 | 0.5 | 1.1 | 249.7 | 249.7 | 54 | 0.2 | 17 | 274.3 | 0 | 331.4 |
| click-during-preload | Arma 10 | 0.6 | 0.5 | 1.1 | 247.6 | 247.6 | 63.9 | 0.3 | 17 | 273.9 | 0 | 330.5 |
| repeat-click | Grh 14 | 0.7 | 0.9 | 1.6 | 0 | 1.6 | 0 | 0.1 | 12.65 | 0 | 0 | 14.2 |
| repeat-click | Grh 1204 | 0.7 | 1 | 1.6 | 0 | 1.6 | 0 | 0.1 | 12.6 | 0 | 0 | 14.2 |
| repeat-click | Arma 10 | 0.7 | 1.1 | 1.7 | 0 | 1.7 | 0 | 0.1 | 12.4 | 0 | 0 | 14.2 |

## Counts (medians, the same on any PC)

| Scenario | Target | Spinner mounted | Spinner visible | React commits | IDB reads | IDB bytes | Decodes | Decoded bytes | rAF callbacks pending | Canvases |
|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| first-click-after-preload | Grh 1204 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| first-click-after-preload | Arma 10 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 4 | 4 |
| click-during-preload | Grh 14 | 1 | 0 | 7 | 2 | 17789445 | 2 | 108352176 | 0 | 1 |
| click-during-preload | Grh 1204 | 1 | 0 | 8 | 2 | 17789445 | 2 | 108352176 | 1 | 1 |
| click-during-preload | Arma 10 | 1 | 0 | 7 | 2 | 17789445 | 2 | 108352176 | 4 | 4 |
| repeat-click | Grh 14 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| repeat-click | Grh 1204 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| repeat-click | Arma 10 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 4 | 4 |

## Main thread, CPU and memory (medians)

| Scenario | Target | Long frames | Blocking ms | Script ms | Layout ms | Style ms | Task ms | Renderer CPU ms | GPU process CPU ms | Draw calls | Heap MB | Heap delta MB | DOM nodes delta | Renderer private delta MB | GPU memory delta MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| first-click-after-preload | Grh 14 | 0 | 0 | 1.7 | 0.13 | 1.04 | 11.11 | 15.63 | 15.63 | 1 | 12.17 | 0.49 | 3 | 0.01 | -16.08 |
| first-click-after-preload | Grh 1204 | 0 | 0 | 1.81 | 0.13 | 1.14 | 11.98 | 31.25 | 31.25 | 1 | 15.33 | 0.47 | 3 | 0.26 | 64.28 |
| first-click-after-preload | Arma 10 | 0 | 0 | 2.02 | 0.16 | 0.86 | 11.1 | 31.25 | 15.63 | 5 | 16.33 | 0.49 | 9 | 0.03 | 0.12 |
| click-during-preload | Grh 14 | 0 | 0 | 30.71 | 5.29 | 36.78 | 171.13 | 500 | 148.44 | 1 | 11.77 | -3.94 | -799.5 |  |  |
| click-during-preload | Grh 1204 | 0 | 0 | 32.3 | 5.55 | 37.26 | 163.59 | 500 | 125 | 1 | 14.46 | 1.88 | 851 |  |  |
| click-during-preload | Arma 10 | 0 | 0 | 30.92 | 5.38 | 36.01 | 152 | 468.75 | 140.63 | 4 | 14.62 | 1.78 | 745 |  |  |
| repeat-click | Grh 14 | 0 | 0 | 1.3 | 0.13 | 0.81 | 9.7 | 15.63 | 7.82 | 1 | 17.56 | 0.42 | 3 |  |  |
| repeat-click | Grh 1204 | 0 | 0 | 1.4 | 0.13 | 0.69 | 9.74 | 15.63 | 15.63 | 1 | 18.28 | 0.44 | 3 |  |  |
| repeat-click | Arma 10 | 0 | 0 | 1.57 | 0.16 | 0.67 | 10.08 | 15.63 | 31.25 | 4 | 19.06 | 0.44 | 9 |  |  |

## Texture state at click (click-during-preload)

| Target | not-started | reading | decoding | ready |
|---|---|---|---|---|
| Grh 14 | 12 | 0 | 0 | 0 |
| Grh 1204 | 9 | 0 | 0 | 0 |
| Arma 10 | 9 | 0 | 0 | 0 |

## Preload (first-click-after-preload resets, medians)

| Atlas | n | File MB | Decoded MB | IDB ms | Decode ms | Started after mount ms | Done after mount ms |
|---|---|---|---|---|---|---|---|
| a0.png | 30 | 10.67 | 64 | 11.15 | 153.7 | 28.1 | 209.35 |
| a1.png | 30 | 6.29 | 39.33 | 15.3 | 84.8 | -2.45 | 100.8 |

## Process memory (MB, read after each scenario)

| Round | Point | Renderer working set | Renderer private | Renderer GPU memory | GPU process working set | GPU process private | GPU process GPU memory |
|---|---|---|---|---|---|---|---|
| 1 | start | 411.13 | 270.14 | 0 | 290.24 | 226.26 | 169.09 |
| 1 | first-click-after-preload | 639.07 | 426.7 | 0 | 684.15 | 555.08 | 457.27 |
| 1 | click-during-preload | 784.46 | 571.66 | 0 | 743.75 | 614.56 | 479.84 |
| 1 | repeat-click | 511.17 | 293.64 | 0 | 560.46 | 430.57 | 334.63 |
| 2 | start | 413.6 | 275.36 | 0 | 281.95 | 218 | 167.11 |
| 2 | first-click-after-preload | 676.38 | 467.39 | 0 | 759.75 | 631.16 | 456.52 |
| 2 | click-during-preload | 523.6 | 313.04 | 0 | 779.64 | 650.91 | 478.73 |
| 2 | repeat-click | 513.45 | 298.94 | 0 | 564.05 | 434.72 | 335.15 |
| 3 | start | 409.13 | 267.48 | 0 | 280.47 | 216.28 | 164.6 |
| 3 | first-click-after-preload | 639.92 | 427.81 | 0 | 755.44 | 626.69 | 455.53 |
| 3 | click-during-preload | 524.97 | 312.1 | 0 | 774.3 | 645.17 | 479.82 |
| 3 | repeat-click | 510.7 | 293.41 | 0 | 557.61 | 427.9 | 334.01 |
