# Indexador Grh preview benchmark

2026-12-14T01:58:14.060Z (uncommitted changes). Took 58s. Calibration 55.9 ms. See specs.txt for the PC.

0 page errors, 0 console errors, 1 console warnings. See session.log.

## Render time: click to pixels (ms)

| Scenario                  | Target   | n   | Median | p90   | Min   | Max   | MAD  |
| ------------------------- | -------- | --- | ------ | ----- | ----- | ----- | ---- |
| first-click-after-preload | Grh 14   | 10  | 313.9  | 314.3 | 313.3 | 314.4 | 0.15 |
| first-click-after-preload | Grh 1204 | 10  | 319.15 | 322.5 | 315.7 | 348.7 | 1.8  |
| first-click-after-preload | Arma 10  | 10  | 314.5  | 314.6 | 313.7 | 329.3 | 0.2  |
| click-during-preload      | Grh 14   | 4   | 330.4  | 331.5 | 321.1 | 331.5 | 0.6  |
| click-during-preload      | Grh 1204 | 3   | 331.3  | 333.7 | 330.9 | 333.7 | 0.4  |
| click-during-preload      | Arma 10  | 3   | 333.5  | 344.2 | 328.4 | 344.2 | 5.1  |
| repeat-click              | Grh 14   | 10  | 13.7   | 14.5  | 5     | 14.5  | 0.3  |
| repeat-click              | Grh 1204 | 10  | 13.8   | 14.3  | 7.8   | 15    | 0.3  |
| repeat-click              | Arma 10  | 10  | 13.95  | 14.1  | 8     | 14.8  | 0.2  |

## Where the time goes (medians, ms after the click)

Commit and textures ready are points in time. The others are durations.

| Scenario                  | Target   | Input delay | Handler | Commit | Waited on decode | Textures ready | Reveal wait | First draw cost | Draw to paint | Spinner visible | Total  |
| ------------------------- | -------- | ----------- | ------- | ------ | ---------------- | -------------- | ----------- | --------------- | ------------- | --------------- | ------ |
| first-click-after-preload | Grh 14   | 0.9         | 1       | 1.85   | 0                | 1.85           | 304.95      | 0.15            | 6.75          | 305.05          | 313.9  |
| first-click-after-preload | Grh 1204 | 0.8         | 1       | 1.75   | 0                | 1.75           | 306.45      | 0.1             | 10            | 306.45          | 319.15 |
| first-click-after-preload | Arma 10  | 0.85        | 1.2     | 1.95   | 0                | 1.95           | 306.5       | 0.15            | 6.2           | 306.5           | 314.5  |
| click-during-preload      | Grh 14   | 0.85        | 0.6     | 1.45   | 147.9            | 147.9          | 164.75      | 0.35            | 16.15         | 275.95          | 330.4  |
| click-during-preload      | Grh 1204 | 0.7         | 0.5     | 1.2    | 264.8            | 264.8          | 49          | 0.2             | 17.1          | 272.9           | 331.3  |
| click-during-preload      | Arma 10  | 0.6         | 0.5     | 1.1    | 262.2            | 262.2          | 64.8        | 0.3             | 16.7          | 276.5           | 333.5  |
| repeat-click              | Grh 14   | 0.7         | 1       | 1.7    | 0                | 1.7            | 0           | 0.1             | 12.15         | 0               | 13.7   |
| repeat-click              | Grh 1204 | 0.7         | 1.1     | 1.75   | 0                | 1.75           | 0           | 0.1             | 12.15         | 0               | 13.8   |
| repeat-click              | Arma 10  | 0.8         | 1.2     | 1.85   | 0                | 1.85           | 0           | 0.1             | 12.15         | 0               | 13.95  |

## Counts (medians, the same on any PC)

| Scenario                  | Target   | Spinner shown | React commits | IDB reads | IDB bytes | Decodes | Decoded bytes | rAF callbacks pending | Canvases |
| ------------------------- | -------- | ------------- | ------------- | --------- | --------- | ------- | ------------- | --------------------- | -------- |
| first-click-after-preload | Grh 14   | 1             | 2             | 0         | 0         | 0       | 0             | 0                     | 1        |
| first-click-after-preload | Grh 1204 | 1             | 2             | 0         | 0         | 0       | 0             | 1                     | 1        |
| first-click-after-preload | Arma 10  | 1             | 2             | 0         | 0         | 0       | 0             | 4                     | 4        |
| click-during-preload      | Grh 14   | 1             | 7             | 2         | 17789445  | 2       | 108352176     | 0                     | 1        |
| click-during-preload      | Grh 1204 | 1             | 8             | 2         | 17789445  | 2       | 108352176     | 1                     | 1        |
| click-during-preload      | Arma 10  | 1             | 7             | 2         | 17789445  | 2       | 108352176     | 4                     | 4        |
| repeat-click              | Grh 14   | 0             | 1             | 0         | 0         | 0       | 0             | 0                     | 1        |
| repeat-click              | Grh 1204 | 0             | 1             | 0         | 0         | 0       | 0             | 1                     | 1        |
| repeat-click              | Arma 10  | 0             | 1             | 0         | 0         | 0       | 0             | 4                     | 4        |

## Main thread, CPU and memory (medians)

| Scenario                  | Target   | Long frames | Blocking ms | Script ms | Layout ms | Style ms | Task ms | Renderer CPU ms | GPU process CPU ms | Draw calls | Heap MB | Heap delta MB | DOM nodes delta | Renderer private delta MB | GPU memory delta MB |
| ------------------------- | -------- | ----------- | ----------- | --------- | --------- | -------- | ------- | --------------- | ------------------ | ---------- | ------- | ------------- | --------------- | ------------------------- | ------------------- |
| first-click-after-preload | Grh 14   | 0           | 0           | 3.39      | 0.39      | 1.96     | 17.19   | 46.88           | 46.88              | 1          | 12.38   | 0.56          | 4               | 0.2                       | 10.43               |
| first-click-after-preload | Grh 1204 | 0           | 0           | 3.49      | 0.28      | 1.85     | 18.49   | 54.69           | 70.32              | 1          | 15.46   | 0.54          | 4               | 0.02                      | 63.76               |
| first-click-after-preload | Arma 10  | 0           | 0           | 4.03      | 0.47      | 1.6      | 17.94   | 46.88           | 46.88              | 5          | 16.33   | 0.56          | 13              | -0.17                     | -2.69               |
| click-during-preload      | Grh 14   | 0           | 0           | 34.75     | 5.28      | 40.2     | 195.35  | 585.94          | 132.82             | 1          | 11.82   | -5.27         | -1235.5         |                           |                     |
| click-during-preload      | Grh 1204 | 0           | 0           | 36.33     | 6.67      | 43.1     | 174.19  | 453.13          | 125                | 1          | 14.54   | 1.88          | 851             |                           |                     |
| click-during-preload      | Arma 10  | 0           | 0           | 35.24     | 5.74      | 45.8     | 176.15  | 437.5           | 156.25             | 4          | 17.36   | 1.8           | 744             |                           |                     |
| repeat-click              | Grh 14   | 0           | 0           | 1.53      | 0.13      | 1.25     | 11.89   | 15.63           | 23.44              | 1          | 18.11   | 0.42          | 3               |                           |                     |
| repeat-click              | Grh 1204 | 0           | 0           | 1.78      | 0.14      | 1.18     | 12.43   | 31.25           | 31.25              | 2          | 18.51   | 0.43          | 3               |                           |                     |
| repeat-click              | Arma 10  | 0           | 0           | 2.03      | 0.16      | 1.2      | 13.55   | 31.25           | 31.25              | 8          | 21.31   | 0.44          | 9               |                           |                     |

## Texture state at click (click-during-preload)

| Target   | not-started | reading | decoding | ready |
| -------- | ----------- | ------- | -------- | ----- |
| Grh 14   | 4           | 0       | 0        | 0     |
| Grh 1204 | 3           | 0       | 0        | 0     |
| Arma 10  | 3           | 0       | 0        | 0     |

## Preload (first-click-after-preload resets, medians)

| Atlas  | n   | File MB | Decoded MB | IDB ms | Decode ms | Started after mount ms | Done after mount ms |
| ------ | --- | ------- | ---------- | ------ | --------- | ---------------------- | ------------------- |
| a0.png | 10  | 10.67   | 64         | 16.6   | 160       | 26.1                   | 215.45              |
| a1.png | 10  | 6.29    | 39.33      | 15.6   | 89.25     | -3.35                  | 108.4               |

## Process memory (MB, read after each scenario)

| Point                     | Renderer working set | Renderer private | Renderer GPU memory | GPU process working set | GPU process private | GPU process GPU memory |
| ------------------------- | -------------------- | ---------------- | ------------------- | ----------------------- | ------------------- | ---------------------- |
| start                     | 417.05               | 273.26           | 0                   | 280.23                  | 215.24              | 165.6                  |
| first-click-after-preload | 517.08               | 298.88           | 0                   | 693.44                  | 563.67              | 451.62                 |
| click-during-preload      | 510.87               | 292.55           | 0                   | 713.81                  | 583.84              | 480.59                 |
| repeat-click              | 522.52               | 303.63           | 0                   | 532.21                  | 401.66              | 336.11                 |
