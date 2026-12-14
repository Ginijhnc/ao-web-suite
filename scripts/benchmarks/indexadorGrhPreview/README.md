# Indexador Grh preview benchmark

Measures how long the Indexador takes to render the preview after a
click on a Grh, and records why: where the time goes, what the click
read and decoded, and what it cost in CPU and memory.

Runs on Windows with the installed Google Chrome, headed. Takes about
3 to 3.5 minutes, including the build. The first run also uploads the
assets, which adds a few seconds.

Every run measures the scenarios 3 times, in 3 **rounds**. Each round
opens a fresh Chrome on the same profile, so the rounds are as
independent as separate runs. All 3 rounds land in one results folder,
and the spread between them is what tells a real change from noise.

## Running it

```bash
pnpm bench:indexador:grh-preview
```

Every run builds the app and starts its own preview on
`http://localhost:4173`, so it always measures the code on disk. If
something is already running on that port (a `pnpm preview` you
started, or one left over from a previous run), the benchmark refuses
to start. Stop it and run again.

Keep the Chrome window visible while it runs. Chrome stops painting
hidden windows, so clicks measured while it was minimized are marked
invalid and left out of the summary.

### Baseline

Run the benchmark once on the code you want to compare against. Its
folder is the baseline.

### Comparing

```bash
node scripts/benchmarks/shared/node/compare.ts <baseline run> <candidate run>
```

For timings, a change counts only when it is larger than the noise:
the biggest spread between round medians in either run, or twice the
typical MAD, whichever is larger. Counts (spinner mounted, IDB reads,
decodes, React commits...) are the
same on any PC, so any change in them is reported. If the calibration
scores differ by more than 10%, the PC was not in the same state and
the timings are not comparable.

## Folder structure

| Path | Runs in | Contents |
|---|---|---|
| `grhPreview.bench.ts` | Playwright | entry point: runs the scenarios and writes the results |
| `config.ts` | Playwright | paths, viewport, rounds, resets, repeats and timeouts |
| `page/` | the browser | the recorder. Playwright serializes it into the page, so it cannot import anything. |
| `flows/` | Playwright | seeding the profile, page actions and the scenarios |
| `analysis/` | Playwright | targets, one row per click, metric lists and the report |
| `results/` | | one folder per run |
| `../shared/` | Playwright | code any benchmark can use: Chrome session, process monitor, CDP metrics, calibration and specs |
| `../shared/node/` | plain Node | CSV, stats, file schemas and `compare.ts`. No path aliases, and imports end in `.ts`. |

## What it does

The targets are Grh 14 (static, on `a1.png`), Grh 1204 (animated, on
`a0.png`) and Arma 10 (four directions, on `a0.png`). `a0.png` and
`a1.png` are the two atlases the Indexador preloads.

A **reset** leaves the Indexador and comes back. Unmounting it clears
the texture cache, so the page preloads both atlases again.

| Scenario                    | What it does                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `first-click-after-preload` | 10 resets. Each one waits for the preload to finish, then clicks each target once. Records the preload of each atlas too.                   |
| `click-during-preload`      | 10 resets. Each one clicks one target on the first frame after its row appears, before the preload is done. The target rotates every reset. |
| `repeat-click`              | Alternates between each target and a row next to it, measuring only the clicks back on the target. 10 per target.                           |

Rows are scrolled into view by setting the list's scroll position.
The search bar is never used, because it selects the entry and would
render it before the measured click.

In `click-during-preload` the recorder clicks the row itself, from
inside the page. A click sent by Playwright arrives too late: on a
fast PC the preload is done about 200 ms after the page mounts. The
readings taken before that click (CPU, DOM nodes, heap, main thread
time) come from the Panel page, so their deltas include mounting the
Indexador.

### Assets and Chrome profile

The benchmark keeps a Chrome profile in the OS temp folder
(`ao-web-suite-bench-indexador-grh-preview`) with the assets from
`public/game_assets` already uploaded. It uploads them again only when
`public/game_assets` changed or the stored graphics do not match.

Service workers are blocked in that profile. Otherwise the PWA service
worker would serve the build from the previous run, then reload the
page once it noticed the new one.

### How it measures

Nothing in `src` is changed. A recorder is injected into the page
before the app loads (`page/recorder.ts`) and wraps the browser APIs the
preview goes through:

| Hook                                           | Records                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| `click` listeners on `window`                  | when the click happened and how long its handlers took                      |
| `IDBObjectStore.prototype.get`                 | IDB reads of the graphics store, their time and size                        |
| `createImageBitmap`                            | decode time and bitmap size                                                 |
| `CanvasRenderingContext2D.prototype.drawImage` | the first draw of each canvas and its cost, total draw calls                |
| `requestAnimationFrame`                        | callbacks still pending, to catch animation loops that outlive their canvas |
| `__REACT_DEVTOOLS_GLOBAL_HOOK__`               | React commits                                                               |
| `MutationObserver` on the document             | when the spinner is added and removed, when the page mounts, the in-page click |
| `animationstart` and computed opacity          | when the spinner actually becomes visible, since it fades in after a delay  |
| Long Animation Frames                          | long frames and the script behind the worst one                             |
| Event Timing                                   | the click's duration, when it is over 16 ms                                 |

A click ends when every canvas the target needs (1 for a Grh, 4 for
Arma 10) has drawn, plus one frame.

Around each click it also reads Chrome's own counters through the
DevTools protocol (`Performance.getMetrics`), and the CPU time of the
renderer and GPU processes through PowerShell. In
`first-click-after-preload` it reads their memory before and after
each click too, including GPU memory.

## Output

Each run writes to `results/<date>-<time>/`.

| File                 | Contents                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `summary.md`         | the tables to read first, all rounds together, with the round medians next to the render time |
| `summary.csv`        | median, p90, min, max, MAD and mean per scenario, target and metric, for all rounds together (`round` is `all`) and for each round. `compare.ts` reads this. |
| `clicks.csv`         | one row per click with every metric and its round                                             |
| `preload.csv`        | one row per atlas, reset and round                                                            |
| `process-memory.csv` | renderer and GPU process memory at the start of each round and after each scenario            |
| `specs.txt`          | the PC, Chrome and the settings                                                               |
| `run.json`           | rounds, calibration score (median of the rounds), duration, error counts                      |
| `session.log`        | progress, page errors and console messages                                                    |

### Columns in clicks.csv

Times are in ms after the click unless they say otherwise.

| Column                                                                                 | Meaning                                                                                                           |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `round`                                                                                | which of the 3 rounds the click belongs to                                                                        |
| `totalClickToPixelsMs`                                                                 | click until the frame after the last canvas drew. The headline number.                                            |
| `preloadStateAtClick`                                                                  | state of the target's atlases at the click: `not-started`, `reading`, `decoding` or `ready`                       |
| `inputDelayMs`                                                                         | click event time until the first handler ran                                                                      |
| `handlerMs`                                                                            | time spent in click handlers, React included                                                                      |
| `commitMs`                                                                             | first React commit after the click                                                                                |
| `waitedOnDecodeMs`                                                                     | when the target's atlas finished decoding, if that happened after the click                                       |
| `texturesReadyMs`                                                                      | the later of the commit and the decode                                                                            |
| `revealWaitMs`                                                                         | textures ready until the canvas mounted. This is the time React waits before swapping the spinner for the canvas. |
| `firstDrawCostMs`                                                                      | time inside the first `drawImage` of each canvas, summed                                                          |
| `drawToPaintMs`                                                                        | last first draw until the next frame                                                                              |
| `spinnerMounted`                                                                       | 1 if the spinner was added to the page, visible or not: the app was in its loading state                          |
| `spinnerMountedMs`                                                                     | how long the spinner stayed in the page                                                                           |
| `spinnerVisible`                                                                       | 1 if the spinner actually became visible. It fades in after a delay, so short waits never show it.                |
| `spinnerVisibleMs`                                                                     | how long it was visible                                                                                           |
| `eventDurationMs`                                                                      | Event Timing duration of the click, empty when under 16 ms                                                        |
| `reactCommits`                                                                         | React commits between the click and the paint                                                                     |
| `idbReads`, `idbBytes`                                                                 | IDB reads the click started                                                                                       |
| `decodes`, `decodedBytes`                                                              | decodes the click started                                                                                         |
| `longFrames`, `longFrameBlockingMs`, `longFrameTopScript`                              | long animation frames during the click                                                                            |
| `drawCalls`                                                                            | every `drawImage` call during the click, animations included                                                      |
| `pendingAnimationFrames`                                                               | rAF callbacks waiting after the click. Should equal the number of animated canvases.                              |
| `canvasCount`                                                                          | canvases in the page after the click                                                                              |
| `scriptMs`, `layoutMs`, `styleMs`, `taskMs`                                            | main thread time from `Performance.getMetrics`                                                                    |
| `layoutCount`, `styleCount`                                                            | layouts and style recalculations                                                                                  |
| `domNodesDelta`, `listenersDelta`                                                      | DOM nodes and event listeners added                                                                               |
| `heapUsedMb`, `heapTotalMb`, `heapDeltaMb`                                             | JS heap after the click and its change                                                                            |
| `rendererCpuMs`, `gpuCpuMs`                                                            | CPU time of the renderer and GPU processes                                                                        |
| `rendererPrivateMb`, `rendererPrivateDeltaMb`, `gpuPrivateDeltaMb`, `gpuMemoryDeltaMb` | process memory, only in `first-click-after-preload`                                                               |
| `invalid`                                                                              | the window was hidden during the click                                                                            |
