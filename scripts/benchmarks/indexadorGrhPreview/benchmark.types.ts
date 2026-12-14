import type { CsvRow } from '../shared/node/csv.ts';

export type BenchTargetEntry = {
	id: number;
	rowIndex: number;
	rowName: RegExp;
	labels: ReadonlyArray<string>;
};

export type BenchTarget = BenchTargetEntry & {
	name: string;
	listTitle: string;
	atlases: ReadonlyArray<string>;
	neighbour: BenchTargetEntry;
};

export type ScenarioName =
	| 'first-click-after-preload'
	| 'click-during-preload'
	| 'repeat-click';

export type PreloadState =
	| 'not-started'
	| 'reading'
	| 'decoding'
	| 'ready';

export type ClickRow = CsvRow & {
	round: number;
	scenario: ScenarioName;
	target: string;
	reset: number;
	repeat: number;
	invalid: boolean;
	preloadStateAtClick: PreloadState;
	totalClickToPixelsMs: number;
};

export type PreloadRow = CsvRow & {
	round: number;
	scenario: ScenarioName;
	reset: number;
	atlas: string;
};

export type ProcessMemoryRow = CsvRow & {
	round: number;
	point: string;
};
