import {
	measureClick,
	measureClickAtMount,
	resetIndexador,
	selectWithoutMeasuring,
	waitForPreload,
} from './indexadorActions';
import type { BenchSession, Logger } from '../../shared/chromeSession';
import { buildPreloadRows } from '../analysis/clickRow';
import type {
	BenchTarget,
	ClickRow,
	PreloadRow,
	ProcessMemoryRow,
} from '../benchmark.types';
import { REPEAT_CLICKS_PER_TARGET, RESETS } from '../config';

export type BenchState = {
	session: BenchSession;
	targets: ReadonlyArray<BenchTarget>;
	preloadedAtlasCount: number;
	clickRows: Array<ClickRow>;
	preloadRows: Array<PreloadRow>;
	memoryRows: Array<ProcessMemoryRow>;
	log: Logger;
};

const range = (length: number): Array<number> => {
	return Array.from({ length }, (_, index) => {
		return index;
	});
};

const runInSequence = async <T>(
	items: ReadonlyArray<T>,
	step: (item: T) => Promise<void>,
): Promise<void> => {
	await items.reduce<Promise<void>>(async (previous, item) => {
		await previous;
		await step(item);
	}, Promise.resolve());
};

export const recordProcessMemory = async (
	state: BenchState,
	point: string,
): Promise<void> => {
	const memory = await state.session.monitor.readMemory();
	state.memoryRows.push({ point, ...memory });
	state.log(
		`${point}: renderer ${memory.rendererPrivateMb} MB private, GPU process ${memory.gpuPrivateMb} MB private, ${memory.rendererGpuMemoryMb + memory.gpuGpuMemoryMb} MB GPU memory`,
	);
};

const addClick = (state: BenchState, row: ClickRow): void => {
	state.clickRows.push(row);
	const spinner = row['spinnerShown'] === 1 ? 'shown' : 'not shown';
	state.log(
		`${row.scenario} ${row.target}: ${row.totalClickToPixelsMs} ms, textures ${row.preloadStateAtClick} at click, spinner ${spinner}`,
	);
};

export const runFirstClickAfterPreload = async (
	state: BenchState,
): Promise<void> => {
	const scenario = 'first-click-after-preload';
	const { page } = state.session;
	await runInSequence(range(RESETS), async (reset) => {
		const mark = await resetIndexador(page);
		const snapshot = await waitForPreload(
			page,
			mark,
			state.preloadedAtlasCount,
		);
		state.preloadRows.push(
			...buildPreloadRows(snapshot, mark, scenario, reset),
		);
		await runInSequence(state.targets, async (target) => {
			addClick(
				state,
				await measureClick(state.session, {
					scenario,
					target,
					reset,
					repeat: 0,
					withMemory: true,
				}),
			);
		});
	});
	await recordProcessMemory(state, scenario);
};

export const runClickDuringPreload = async (
	state: BenchState,
): Promise<void> => {
	const scenario = 'click-during-preload';
	const { page } = state.session;
	await runInSequence(range(RESETS), async (reset) => {
		const target = state.targets[reset % state.targets.length];
		if (!target) {
			throw new Error('No targets to click');
		}
		const { row, mark } = await measureClickAtMount(state.session, {
			scenario,
			target,
			reset,
			repeat: 0,
			withMemory: false,
		});
		addClick(state, row);
		const snapshot = await waitForPreload(
			page,
			mark,
			state.preloadedAtlasCount,
		);
		state.preloadRows.push(
			...buildPreloadRows(snapshot, mark, scenario, reset),
		);
	});
	await recordProcessMemory(state, scenario);
};

export const runRepeatClick = async (state: BenchState): Promise<void> => {
	const scenario = 'repeat-click';
	const { page } = state.session;
	await runInSequence(state.targets, async (target) => {
		await selectWithoutMeasuring(page, target.listTitle, target);
		await runInSequence(
			range(REPEAT_CLICKS_PER_TARGET),
			async (repeat) => {
				await selectWithoutMeasuring(
					page,
					target.listTitle,
					target.neighbour,
				);
				addClick(
					state,
					await measureClick(state.session, {
						scenario,
						target,
						reset: 0,
						repeat,
						withMemory: false,
					}),
				);
			},
		);
	});
	await recordProcessMemory(state, scenario);
};
