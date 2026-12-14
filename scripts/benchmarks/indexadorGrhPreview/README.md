# Indexador Grh preview benchmark

Measures how long the Indexador takes to render the preview after a
click on a Grh, and records why: where the time goes, what the click
read and decoded, and what it cost in CPU and memory.

Runs on Windows with the installed Google Chrome, headed. Takes about
1 minute when the preview server is already running. The first run
also uploads the assets, which adds a few seconds.

## Running it

```bash
pnpm build && pnpm preview        # in another terminal, leave it running
pnpm bench:indexador:grh-preview
```

If nothing answers on `http://localhost:4173`, the benchmark builds and
starts the preview itself, which adds 30 to 60 seconds.

Keep the Chrome window visible while it runs. Chrome stops painting
hidden windows, so clicks measured while it was minimized are marked
invalid and left out of the summary.

### Baseline

1. Commit or stash your changes, so the run is not marked as dirty.
2. Run the benchmark 3 times. The 3 folders together are the baseline.

Three runs show how far apart two runs of the same code land on this
PC. `compare.ts` uses that spread to tell a real change from noise.

### Comparing

```bash
node scripts/benchmarks/shared/node/compare.ts <baseline run>... <candidate run>
```

Every folder but the last is a baseline run. For timings, a change
counts only when it is larger than the noise: the spread of the
baseline medians or twice their typical MAD, whichever is larger.
Counts (spinner shown, IDB reads, decodes, React commits...) are the
same on any PC, so any change in them is reported. If the calibration
scores differ by more than 10%, the PC was not in the same state and
the timings are not comparable.

## Folder structure

| Path | Runs in | Contents |
|---|---|---|
| `grhPreview.bench.ts` | Playwright | entry point: runs the scenarios and writes the results |
| `config.ts` | Playwright | paths, viewport, resets, repeats and timeouts |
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
| `MutationObserver` on the document             | when the spinner shows and hides, when the page mounts, the in-page click   |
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
| `summary.md`         | the tables to read first                                                                      |
| `summary.csv`        | median, p90, min, max, MAD and mean per scenario, target and metric. `compare.ts` reads this. |
| `clicks.csv`         | one row per click with every metric                                                           |
| `preload.csv`        | one row per atlas and reset                                                                   |
| `process-memory.csv` | renderer and GPU process memory after each scenario                                           |
| `specs.txt`          | the PC, Chrome and the settings                                                               |
| `run.json`           | calibration score, duration, error counts                                                     |
| `session.log`        | progress, page errors and console messages                                                    |

### Columns in clicks.csv

Times are in ms after the click unless they say otherwise.

| Column                                                                                 | Meaning                                                                                                           |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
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
| `spinnerShown`                                                                         | 1 if the spinner was painted                                                                                      |
| `spinnerVisibleMs`                                                                     | how long it stayed                                                                                                |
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
