import fs from 'node:fs';
import path from 'node:path';
import type { SessionEvents } from '../../shared/chromeSession';
import { toCsv } from '../../shared/node/csv.ts';
import type { CsvRow, CsvValue } from '../../shared/node/csv.ts';
import { ALL_ROUNDS } from '../../shared/node/schemas.ts';
import type {
	MetricKind,
	RunMeta,
	SummaryRow,
} from '../../shared/node/schemas.ts';
import { summarize } from '../../shared/node/stats.ts';
import type {
	BenchTarget,
	ClickRow,
	PreloadRow,
	ProcessMemoryRow,
} from '../benchmark.types';
import {
	BENCHMARK_NAME,
	REPEAT_CLICKS_PER_TARGET,
	RESETS,
	ROUNDS,
} from '../config';
import {
	EXACT_METRICS,
	HEADLINE_METRIC,
	NOISY_METRICS,
	PRELOAD_METRICS,
} from './metrics';

export type RunResults = {
	outDir: string;
	startedAt: Date;
	durationSeconds: number;
	complete: boolean;
	calibrationMs: number;
	calibrationsMs: ReadonlyArray<number>;
	hostSpecs: string;
	browserSpecs: ReadonlyArray<string>;
	targets: ReadonlyArray<BenchTarget>;
	preloadedAtlases: ReadonlyArray<string>;
	clickRows: ReadonlyArray<ClickRow>;
	preloadRows: ReadonlyArray<PreloadRow>;
	memoryRows: ReadonlyArray<ProcessMemoryRow>;
	events: SessionEvents;
};

type MetricSpec = {
	metric: string;
	kind: MetricKind;
};

const CLICK_METRICS: ReadonlyArray<MetricSpec> = [
	...NOISY_METRICS.map((metric) => {
		return { metric, kind: 'noisy' as const };
	}),
	...EXACT_METRICS.map((metric) => {
		return { metric, kind: 'exact' as const };
	}),
];

const groupBy = <T extends CsvRow>(
	rows: ReadonlyArray<T>,
	keyOf: (row: T) => string,
): Map<string, Array<T>> => {
	const groups = new Map<string, Array<T>>();
	rows.forEach((row) => {
		const key = keyOf(row);
		groups.set(key, [...(groups.get(key) ?? []), row]);
	});
	return groups;
};

const numbersOf = (
	rows: ReadonlyArray<CsvRow>,
	metric: string,
): Array<number> => {
	return rows
		.map((row) => {
			return row[metric];
		})
		.filter((value): value is number => {
			return typeof value === 'number' && Number.isFinite(value);
		});
};

const ROUND_LABELS = Array.from({ length: ROUNDS }, (_, index) => {
	return String(index + 1);
});

const PRELOAD_SPECS: ReadonlyArray<MetricSpec> = PRELOAD_METRICS.map(
	(metric) => {
		return { metric, kind: 'noisy' as const };
	},
);

type GroupPosition = Pick<SummaryRow, 'round' | 'scenario' | 'target'>;

const summarizeGroup = (
	position: GroupPosition,
	rows: ReadonlyArray<CsvRow>,
	specs: ReadonlyArray<MetricSpec>,
): Array<SummaryRow> => {
	return specs.flatMap(({ metric, kind }) => {
		const values = numbersOf(rows, metric);
		if (values.length === 0) {
			return [];
		}
		return [{ ...position, metric, kind, ...summarize(values) }];
	});
};

const summarizeRound = (
	round: string,
	clickRows: ReadonlyArray<ClickRow>,
	preloadRows: ReadonlyArray<PreloadRow>,
): Array<SummaryRow> => {
	const clickGroups = groupBy(clickRows, (row) => {
		return `${row.scenario}|${row.target}`;
	});
	const preloadGroups = groupBy(
		preloadRows.filter((row) => {
			return row.scenario === 'first-click-after-preload';
		}),
		(row) => {
			return row.atlas;
		},
	);
	return [
		...[...clickGroups].flatMap(([key, rows]) => {
			const [scenario = '', target = ''] = key.split('|');
			return summarizeGroup(
				{ round, scenario, target },
				rows,
				CLICK_METRICS,
			);
		}),
		...[...preloadGroups].flatMap(([atlas, rows]) => {
			return summarizeGroup(
				{ round, scenario: 'preload', target: atlas },
				rows,
				PRELOAD_SPECS,
			);
		}),
	];
};

const buildSummaryRows = (results: RunResults): Array<SummaryRow> => {
	const validClicks = results.clickRows.filter((row) => {
		return !row.invalid;
	});
	const roundNumbers = [
		...new Set(
			validClicks.map((row) => {
				return row.round;
			}),
		),
	];
	return [
		...summarizeRound(ALL_ROUNDS, validClicks, results.preloadRows),
		...roundNumbers.flatMap((roundNumber) => {
			return summarizeRound(
				String(roundNumber),
				validClicks.filter((row) => {
					return row.round === roundNumber;
				}),
				results.preloadRows.filter((row) => {
					return row.round === roundNumber;
				}),
			);
		}),
	];
};

const formatCell = (value: number | string | undefined): string => {
	if (value === undefined || Number.isNaN(value)) {
		return '';
	}
	return String(value);
};

const csvCell = (value: CsvValue | undefined): string => {
	return value === undefined || value === null ? '' : String(value);
};

const table = (
	headers: ReadonlyArray<string>,
	rows: ReadonlyArray<ReadonlyArray<number | string | undefined>>,
): Array<string> => {
	return [
		`| ${headers.join(' | ')} |`,
		`|${headers
			.map(() => {
				return '---';
			})
			.join('|')}|`,
		...rows.map((row) => {
			return `| ${row.map(formatCell).join(' | ')} |`;
		}),
		'',
	];
};

const makeLookup = (summaryRows: ReadonlyArray<SummaryRow>) => {
	const byKey = new Map(
		summaryRows.map((row) => {
			return [
				`${row.round}|${row.scenario}|${row.target}|${row.metric}`,
				row,
			];
		}),
	);
	return (
		scenario: string,
		target: string,
		metric: string,
		round: string = ALL_ROUNDS,
	): SummaryRow | undefined => {
		return byKey.get(`${round}|${scenario}|${target}|${metric}`);
	};
};

const groupKeys = (
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<[string, string]> => {
	const keys = new Set(
		summaryRows
			.filter((row) => {
				return row.round === ALL_ROUNDS && row.scenario !== 'preload';
			})
			.map((row) => {
				return `${row.scenario}|${row.target}`;
			}),
	);
	return [...keys].map((key) => {
		const [scenario = '', target = ''] = key.split('|');
		return [scenario, target];
	});
};

const medianTable = (
	summaryRows: ReadonlyArray<SummaryRow>,
	columns: ReadonlyArray<[string, string]>,
): Array<string> => {
	const lookup = makeLookup(summaryRows);
	return table(
		[
			'Scenario',
			'Target',
			...columns.map(([label]) => {
				return label;
			}),
		],
		groupKeys(summaryRows).map(([scenario, target]) => {
			return [
				scenario,
				target,
				...columns.map(([, metric]) => {
					return lookup(scenario, target, metric)?.median;
				}),
			];
		}),
	);
};

const renderTimeSection = (
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<string> => {
	const lookup = makeLookup(summaryRows);
	return [
		'## Render time: click to pixels (ms)',
		'',
		...table(
			[
				'Scenario',
				'Target',
				'n',
				'Median',
				'p90',
				'Min',
				'Max',
				'MAD',
				'Round medians',
			],
			groupKeys(summaryRows).map(([scenario, target]) => {
				const row = lookup(scenario, target, HEADLINE_METRIC);
				const roundMedians = ROUND_LABELS.map((roundLabel) => {
					return formatCell(
						lookup(scenario, target, HEADLINE_METRIC, roundLabel)
							?.median,
					);
				}).join(' / ');
				return [
					scenario,
					target,
					row?.n,
					row?.median,
					row?.p90,
					row?.min,
					row?.max,
					row?.mad,
					roundMedians,
				];
			}),
		),
	];
};

const breakdownSection = (
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<string> => {
	return [
		'## Where the time goes (medians, ms after the click)',
		'',
		'Commit and textures ready are points in time. The others are durations. Spinner mounted is how long the app was in its loading state. Spinner visible is how long you could actually see the spinner, since it fades in after a delay.',
		'',
		...medianTable(summaryRows, [
			['Input delay', 'inputDelayMs'],
			['Handler', 'handlerMs'],
			['Commit', 'commitMs'],
			['Waited on decode', 'waitedOnDecodeMs'],
			['Textures ready', 'texturesReadyMs'],
			['Reveal wait', 'revealWaitMs'],
			['First draw cost', 'firstDrawCostMs'],
			['Draw to paint', 'drawToPaintMs'],
			['Spinner mounted', 'spinnerMountedMs'],
			['Spinner visible', 'spinnerVisibleMs'],
			['Total', 'totalClickToPixelsMs'],
		]),
	];
};

const countsSection = (
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<string> => {
	return [
		'## Counts (medians, the same on any PC)',
		'',
		...medianTable(summaryRows, [
			['Spinner mounted', 'spinnerMounted'],
			['Spinner visible', 'spinnerVisible'],
			['React commits', 'reactCommits'],
			['IDB reads', 'idbReads'],
			['IDB bytes', 'idbBytes'],
			['Decodes', 'decodes'],
			['Decoded bytes', 'decodedBytes'],
			['rAF callbacks pending', 'pendingAnimationFrames'],
			['Canvases', 'canvasCount'],
		]),
	];
};

const mainThreadSection = (
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<string> => {
	return [
		'## Main thread, CPU and memory (medians)',
		'',
		...medianTable(summaryRows, [
			['Long frames', 'longFrames'],
			['Blocking ms', 'longFrameBlockingMs'],
			['Script ms', 'scriptMs'],
			['Layout ms', 'layoutMs'],
			['Style ms', 'styleMs'],
			['Task ms', 'taskMs'],
			['Renderer CPU ms', 'rendererCpuMs'],
			['GPU process CPU ms', 'gpuCpuMs'],
			['Draw calls', 'drawCalls'],
			['Heap MB', 'heapUsedMb'],
			['Heap delta MB', 'heapDeltaMb'],
			['DOM nodes delta', 'domNodesDelta'],
			['Renderer private delta MB', 'rendererPrivateDeltaMb'],
			['GPU memory delta MB', 'gpuMemoryDeltaMb'],
		]),
	];
};

const preloadStateSection = (
	clickRows: ReadonlyArray<ClickRow>,
): Array<string> => {
	const states = [
		'not-started',
		'reading',
		'decoding',
		'ready',
	] as const;
	const groups = groupBy(
		clickRows.filter((row) => {
			return row.scenario === 'click-during-preload';
		}),
		(row) => {
			return row.target;
		},
	);
	return [
		'## Texture state at click (click-during-preload)',
		'',
		...table(
			['Target', ...states],
			[...groups].map(([target, rows]) => {
				return [
					target,
					...states.map((state) => {
						return rows.filter((row) => {
							return row.preloadStateAtClick === state;
						}).length;
					}),
				];
			}),
		),
	];
};

const preloadSection = (
	results: RunResults,
	summaryRows: ReadonlyArray<SummaryRow>,
): Array<string> => {
	const lookup = makeLookup(summaryRows);
	return [
		'## Preload (first-click-after-preload resets, medians)',
		'',
		...table(
			[
				'Atlas',
				'n',
				'File MB',
				'Decoded MB',
				'IDB ms',
				'Decode ms',
				'Started after mount ms',
				'Done after mount ms',
			],
			results.preloadedAtlases.map((atlas) => {
				const sample = results.preloadRows.find((row) => {
					return row.atlas === atlas;
				});
				return [
					atlas,
					lookup('preload', atlas, 'decodeMs')?.n,
					csvCell(sample?.['fileMb']),
					csvCell(sample?.['decodedMb']),
					...PRELOAD_METRICS.map((metric) => {
						return lookup('preload', atlas, metric)?.median;
					}),
				];
			}),
		),
	];
};

const memorySection = (
	memoryRows: ReadonlyArray<ProcessMemoryRow>,
): Array<string> => {
	const columns = [
		'rendererWorkingSetMb',
		'rendererPrivateMb',
		'rendererGpuMemoryMb',
		'gpuWorkingSetMb',
		'gpuPrivateMb',
		'gpuGpuMemoryMb',
	];
	return [
		'## Process memory (MB, read after each scenario)',
		'',
		...table(
			[
				'Round',
				'Point',
				'Renderer working set',
				'Renderer private',
				'Renderer GPU memory',
				'GPU process working set',
				'GPU process private',
				'GPU process GPU memory',
			],
			memoryRows.map((row) => {
				return [
					row.round,
					row.point,
					...columns.map((column) => {
						return csvCell(row[column]);
					}),
				];
			}),
		),
	];
};

const warningsSection = (results: RunResults): Array<string> => {
	const invalid = results.clickRows.filter((row) => {
		return row.invalid;
	}).length;
	const { pageErrors, consoleErrors, consoleWarnings } = results.events;
	return [
		...(results.complete
			? []
			: [
					'**Incomplete:** the run stopped early. See session.log.',
					'',
				]),
		...(invalid > 0
			? [
					`**${invalid} clicks left out:** the window was hidden or minimized while they were measured.`,
					'',
				]
			: []),
		...(pageErrors + consoleErrors + consoleWarnings > 0
			? [
					`${pageErrors} page errors, ${consoleErrors} console errors, ${consoleWarnings} console warnings. See session.log.`,
					'',
				]
			: []),
	];
};

const buildSummaryMarkdown = (
	results: RunResults,
	summaryRows: ReadonlyArray<SummaryRow>,
): string => {
	return [
		`# ${BENCHMARK_NAME} benchmark`,
		'',
		`${results.startedAt.toISOString()}. ${ROUNDS} rounds, took ${results.durationSeconds}s. Calibration ${results.calibrationMs} ms. See specs.txt for the PC.`,
		'',
		'Every table shows all rounds together. The round medians show how much the rounds differed.',
		'',
		...warningsSection(results),
		...renderTimeSection(summaryRows),
		...breakdownSection(summaryRows),
		...countsSection(summaryRows),
		...mainThreadSection(summaryRows),
		...preloadStateSection(results.clickRows),
		...preloadSection(results, summaryRows),
		...memorySection(results.memoryRows),
	].join('\n');
};

const describeTarget = (target: BenchTarget): string => {
	return `${target.name}: ${target.labels.join(', ')} on ${target.atlases.join(', ')}, neighbour ${target.neighbour.id}`;
};

const buildSpecs = (results: RunResults): string => {
	return [
		`date: ${results.startedAt.toISOString()}`,
		`calibration: ${results.calibrationMs} ms (rounds: ${results.calibrationsMs.join(', ')} ms)`,
		'',
		'== Host',
		results.hostSpecs,
		'',
		'== Browser',
		...results.browserSpecs,
		'',
		'== Software',
		`node: ${process.version}`,
		'',
		'== Settings',
		`rounds: ${ROUNDS}`,
		`resets per scenario: ${RESETS}`,
		`repeat clicks per target: ${REPEAT_CLICKS_PER_TARGET}`,
		`preloaded atlases: ${results.preloadedAtlases.join(', ')}`,
		...results.targets.map(describeTarget),
		'',
	].join('\n');
};

const buildMeta = (results: RunResults): RunMeta => {
	return {
		benchmark: BENCHMARK_NAME,
		headlineMetric: HEADLINE_METRIC,
		date: results.startedAt.toISOString(),
		rounds: ROUNDS,
		calibrationMs: Number.isNaN(results.calibrationMs)
			? null
			: results.calibrationMs,
		durationSeconds: results.durationSeconds,
		...results.events,
	};
};

export const writeResults = (results: RunResults): void => {
	const write = (fileName: string, content: string): void => {
		fs.writeFileSync(path.join(results.outDir, fileName), content);
	};
	const summaryRows = buildSummaryRows(results);
	write('clicks.csv', toCsv(results.clickRows));
	write('preload.csv', toCsv(results.preloadRows));
	write('process-memory.csv', toCsv(results.memoryRows));
	write('summary.csv', toCsv(summaryRows));
	write('summary.md', buildSummaryMarkdown(results, summaryRows));
	write('specs.txt', buildSpecs(results));
	write('run.json', `${JSON.stringify(buildMeta(results), null, 2)}\n`);
};
