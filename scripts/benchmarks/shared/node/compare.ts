import fs from 'node:fs';
import path from 'node:path';
import { parseSimpleCsv } from './csv.ts';
import { ALL_ROUNDS, runMetaSchema, summaryRowSchema } from './schemas.ts';
import type { SummaryRow } from './schemas.ts';
import { median, round } from './stats.ts';

const CALIBRATION_TOLERANCE = 0.1;

type MetricRows = {
	all: SummaryRow;
	rounds: Array<SummaryRow>;
};

type RunSummary = {
	dir: string;
	benchmark: string | undefined;
	headlineMetric: string | undefined;
	calibrationMs: number | null;
	metrics: Map<string, MetricRows>;
};

type Comparison = SummaryRow & {
	baseline: number;
	delta: number;
	noise: number | null;
	verdict: string;
};

const keyOf = (row: SummaryRow): string => {
	return `${row.scenario}|${row.target}|${row.metric}`;
};

const groupByMetric = (
	rows: ReadonlyArray<SummaryRow>,
): Map<string, MetricRows> => {
	const rounds = rows.filter((row) => {
		return row.round !== ALL_ROUNDS;
	});
	return new Map(
		rows
			.filter((row) => {
				return row.round === ALL_ROUNDS;
			})
			.map((all) => {
				const key = keyOf(all);
				return [
					key,
					{
						all,
						rounds: rounds.filter((row) => {
							return keyOf(row) === key;
						}),
					},
				];
			}),
	);
};

const readRun = (dir: string): RunSummary => {
	const meta = runMetaSchema.safeParse(
		JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8')),
	);
	if (!meta.success) {
		throw new Error(`${dir}/run.json: ${meta.error.message}`);
	}
	const rows = parseSimpleCsv(
		fs.readFileSync(path.join(dir, 'summary.csv'), 'utf8'),
	).map((raw) => {
		const row = summaryRowSchema.safeParse(raw);
		if (!row.success) {
			throw new Error(`${dir}/summary.csv: ${row.error.message}`);
		}
		return row.data;
	});
	return {
		dir,
		benchmark: meta.data.benchmark,
		headlineMetric: meta.data.headlineMetric,
		calibrationMs: meta.data.calibrationMs,
		metrics: groupByMetric(rows),
	};
};

const describeNoisyChange = (delta: number, noise: number): string => {
	if (Math.abs(delta) <= noise) {
		return 'within noise';
	}
	return delta < 0 ? 'lower' : 'higher';
};

const spreadOf = (rows: ReadonlyArray<SummaryRow>): number => {
	if (rows.length < 2) {
		return 0;
	}
	const medians = rows.map((row) => {
		return row.median;
	});
	return Math.max(...medians) - Math.min(...medians);
};

const compareMetric = (
	candidate: MetricRows,
	baselines: ReadonlyArray<MetricRows>,
): Comparison => {
	const baseline = round(
		median(
			baselines.map((metric) => {
				return metric.all.median;
			}),
		),
	);
	const delta = round(candidate.all.median - baseline);
	if (candidate.all.kind === 'exact') {
		return {
			...candidate.all,
			baseline,
			delta,
			noise: null,
			verdict: delta === 0 ? 'same' : 'changed',
		};
	}
	const measured = [candidate, ...baselines];
	const roundSpreads = measured.map((metric) => {
		return spreadOf(metric.rounds);
	});
	const runSpread = spreadOf(
		baselines.map((metric) => {
			return metric.all;
		}),
	);
	const typicalMad = median(
		measured.map((metric) => {
			return metric.all.mad;
		}),
	);
	const noise = round(
		Math.max(...roundSpreads, runSpread, 2 * typicalMad),
	);
	return {
		...candidate.all,
		baseline,
		delta,
		noise,
		verdict: describeNoisyChange(delta, noise),
	};
};

const compareRuns = (
	baselines: ReadonlyArray<RunSummary>,
	candidate: RunSummary,
): Array<Comparison> => {
	return [...candidate.metrics].flatMap(([key, metric]) => {
		const baselineMetrics = baselines.flatMap((run) => {
			const match = run.metrics.get(key);
			return match ? [match] : [];
		});
		return baselineMetrics.length > 0
			? [compareMetric(metric, baselineMetrics)]
			: [];
	});
};

const calibrationWarning = (
	baselines: ReadonlyArray<RunSummary>,
	candidate: RunSummary,
): Array<string> => {
	const values = baselines.flatMap((run) => {
		return run.calibrationMs === null ? [] : [run.calibrationMs];
	});
	if (values.length === 0 || candidate.calibrationMs === null) {
		return ['**Warning:** a run has no calibration score.', ''];
	}
	const reference = median(values);
	const drift = Math.abs(candidate.calibrationMs - reference) / reference;
	if (drift <= CALIBRATION_TOLERANCE) {
		return [];
	}
	return [
		`**Warning:** calibration differs by ${round(drift * 100, 1)}% (${reference} ms against ${candidate.calibrationMs} ms). The PC was not in the same state, so timings are not comparable. Counts still are.`,
		'',
	];
};

const comparisonTable = (
	comparisons: ReadonlyArray<Comparison>,
	withMetric: boolean,
): Array<string> => {
	const headers = [
		'Scenario',
		'Target',
		...(withMetric ? ['Metric'] : []),
		'Baseline',
		'Candidate',
		'Delta',
		'Noise',
		'Verdict',
	];
	return [
		`| ${headers.join(' | ')} |`,
		`|${headers
			.map(() => {
				return '---';
			})
			.join('|')}|`,
		...comparisons.map((row) => {
			return `| ${[
				row.scenario,
				row.target,
				...(withMetric ? [row.metric] : []),
				row.baseline,
				row.median,
				row.delta,
				row.noise ?? '',
				row.verdict,
			].join(' | ')} |`;
		}),
		'',
	];
};

const headlineSection = (
	comparisons: ReadonlyArray<Comparison>,
	headlineMetric: string | undefined,
): Array<string> => {
	if (headlineMetric === undefined) {
		return [];
	}
	return [
		`## ${headlineMetric} (medians)`,
		'',
		...comparisonTable(
			comparisons.filter((row) => {
				return row.metric === headlineMetric;
			}),
			false,
		),
	];
};

const changesSection = (
	comparisons: ReadonlyArray<Comparison>,
	headlineMetric: string | undefined,
): Array<string> => {
	const changed = comparisons.filter((row) => {
		return (
			row.metric !== headlineMetric &&
			row.verdict !== 'within noise' &&
			row.verdict !== 'same'
		);
	});
	return [
		headlineMetric === undefined
			? '## Metrics that changed beyond noise'
			: '## Other metrics that changed beyond noise',
		'',
		...(changed.length > 0
			? comparisonTable(changed, true)
			: ['None.', '']),
	];
};

const describeRun = (run: RunSummary): string => {
	return path.basename(run.dir);
};

const main = (): void => {
	const dirs = process.argv.slice(2).map((dir) => {
		return path.resolve(dir);
	});
	const candidateDir = dirs[dirs.length - 1];
	if (dirs.length < 2 || candidateDir === undefined) {
		process.stdout.write(
			'Usage: node scripts/benchmarks/shared/node/compare.ts <baseline run> <candidate run>\n',
		);
		process.exitCode = 1;
		return;
	}
	const baselines = dirs.slice(0, -1).map(readRun);
	const candidate = readRun(candidateDir);
	const comparisons = compareRuns(baselines, candidate);
	const headlineMetric =
		candidate.headlineMetric ??
		baselines.find((run) => {
			return run.headlineMetric !== undefined;
		})?.headlineMetric;
	const title =
		candidate.benchmark ??
		path.basename(path.dirname(path.dirname(candidateDir)));
	process.stdout.write(
		[
			`# ${title}: comparison`,
			'',
			`Baseline: ${baselines.map(describeRun).join(', ')}`,
			`Candidate: ${describeRun(candidate)}`,
			'',
			...calibrationWarning(baselines, candidate),
			...headlineSection(comparisons, headlineMetric),
			...changesSection(comparisons, headlineMetric),
		].join('\n'),
	);
	process.stdout.write('\n');
};

main();
