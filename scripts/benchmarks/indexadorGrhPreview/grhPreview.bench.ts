import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';
import { runCalibration } from '../shared/calibration';
import { closeSession, createLogger } from '../shared/chromeSession';
import type { Logger, SessionEvents } from '../shared/chromeSession';
import { median, round } from '../shared/node/stats.ts';
import { collectBrowserSpecs, collectHostSpecs } from '../shared/specs';
import { writeResults } from './analysis/report';
import { resolveTargets } from './analysis/targets';
import type { ResolvedTargets } from './analysis/targets';
import type {
	ClickRow,
	PreloadRow,
	ProcessMemoryRow,
} from './benchmark.types';
import { RESULTS_DIR, ROUNDS, RUN_TIMEOUT_MS } from './config';
import { resetIndexador, waitForPreload } from './flows/indexadorActions';
import {
	range,
	recordProcessMemory,
	runClickDuringPreload,
	runFirstClickAfterPreload,
	runInSequence,
	runRepeatClick,
} from './flows/scenarios';
import type { BenchState } from './flows/scenarios';
import { openSeededSession } from './flows/seeding';

const pad = (value: number): string => {
	return String(value).padStart(2, '0');
};

const formatStamp = (date: Date): string => {
	const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
	const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
	return `${day}-${time}`;
};

type RunData = {
	log: Logger;
	resolved: ResolvedTargets;
	clickRows: Array<ClickRow>;
	preloadRows: Array<PreloadRow>;
	memoryRows: Array<ProcessMemoryRow>;
	calibrationsMs: Array<number>;
	browserSpecs: Array<string>;
	events: SessionEvents;
};

const warmUp = async (state: BenchState): Promise<number> => {
	const { page, monitor } = state.session;
	const mark = await resetIndexador(page);
	await waitForPreload(page, mark, state.preloadedAtlasCount);
	await monitor.refreshProcesses();
	const calibrationMs = await runCalibration(page);
	await recordProcessMemory(state, 'start');
	state.log(`round ${state.round} calibration ${calibrationMs} ms`);
	return calibrationMs;
};

const addEvents = (total: SessionEvents, events: SessionEvents): void => {
	total.pageErrors += events.pageErrors;
	total.consoleErrors += events.consoleErrors;
	total.consoleWarnings += events.consoleWarnings;
};

const runRound = async (data: RunData, roundNumber: number): Promise<void> => {
	const { log, resolved } = data;
	log(`round ${roundNumber} of ${ROUNDS}`);
	const session = await openSeededSession(log, resolved.graphicsFileCount);
	const state: BenchState = {
		round: roundNumber,
		session,
		targets: resolved.targets,
		preloadedAtlasCount: resolved.preloadedAtlases.length,
		clickRows: data.clickRows,
		preloadRows: data.preloadRows,
		memoryRows: data.memoryRows,
		log,
	};
	try {
		data.calibrationsMs.push(await warmUp(state));
		if (data.browserSpecs.length === 0) {
			data.browserSpecs.push(
				...(await collectBrowserSpecs(session.page, session.cdp)),
			);
		}
		await runFirstClickAfterPreload(state);
		await runClickDuringPreload(state);
		await runRepeatClick(state);
	} finally {
		addEvents(data.events, session.events);
		await closeSession(session);
	}
};

const runBenchmark = async (): Promise<void> => {
	const startedAt = new Date();
	const resolved = resolveTargets();
	const outDir = path.join(RESULTS_DIR, formatStamp(startedAt));
	fs.mkdirSync(outDir, { recursive: true });
	const data: RunData = {
		log: createLogger(path.join(outDir, 'session.log')),
		resolved,
		clickRows: [],
		preloadRows: [],
		memoryRows: [],
		calibrationsMs: [],
		browserSpecs: [],
		events: { pageErrors: 0, consoleErrors: 0, consoleWarnings: 0 },
	};
	const hostSpecsPromise = collectHostSpecs();
	let complete = false;
	try {
		await runInSequence(range(ROUNDS), async (index) => {
			await runRound(data, index + 1);
		});
		complete = true;
	} finally {
		writeResults({
			...data,
			outDir,
			startedAt,
			durationSeconds: Math.round(
				(Date.now() - startedAt.getTime()) / 1000,
			),
			complete,
			calibrationMs: round(median(data.calibrationsMs)),
			hostSpecs: await hostSpecsPromise,
			targets: resolved.targets,
			preloadedAtlases: resolved.preloadedAtlases,
		});
		data.log(`done, results in ${outDir}`);
	}
};

test('indexador: time to render the Grh preview', async () => {
	test.setTimeout(RUN_TIMEOUT_MS);
	await runBenchmark();
});
