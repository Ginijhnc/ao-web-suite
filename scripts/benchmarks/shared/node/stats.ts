export type MetricSummary = {
	n: number;
	median: number;
	p90: number;
	min: number;
	max: number;
	mad: number;
	mean: number;
};

export const round = (value: number, digits = 2): number => {
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
};

const sortAscending = (values: ReadonlyArray<number>): Array<number> => {
	return [...values].sort((first, second) => {
		return first - second;
	});
};

export const median = (values: ReadonlyArray<number>): number => {
	const sorted = sortAscending(values);
	const middle = Math.floor(sorted.length / 2);
	if (sorted.length === 0) {
		return Number.NaN;
	}
	if (sorted.length % 2 === 1) {
		return sorted[middle] ?? Number.NaN;
	}
	return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
};

export const percentile = (
	values: ReadonlyArray<number>,
	rank: number,
): number => {
	const sorted = sortAscending(values);
	const index = Math.min(
		sorted.length - 1,
		Math.max(0, Math.ceil((rank / 100) * sorted.length) - 1),
	);
	return sorted[index] ?? Number.NaN;
};

export const medianAbsoluteDeviation = (
	values: ReadonlyArray<number>,
): number => {
	const center = median(values);
	return median(
		values.map((value) => {
			return Math.abs(value - center);
		}),
	);
};

export const summarize = (
	values: ReadonlyArray<number>,
): MetricSummary => {
	const total = values.reduce((sum, value) => {
		return sum + value;
	}, 0);
	return {
		n: values.length,
		median: round(median(values)),
		p90: round(percentile(values, 90)),
		min: round(Math.min(...values)),
		max: round(Math.max(...values)),
		mad: round(medianAbsoluteDeviation(values)),
		mean: round(total / values.length),
	};
};
