import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';
import { runCalibration } from '../shared/calibration';
import { closeSession, createLogger } from '../shared/chromeSession';
import {
	collectBrowserSpecs,
	collectHostSpecs,
	readGitState,
} from '../shared/specs';
import { writeResults } from './analysis/report';
import { resolveTargets } from './analysis/targets';
import { RESULTS_DIR, RUN_TIMEOUT_MS } from './config';
import { resetIndexador, waitForPreload } from './flows/indexadorActions';
import {
	recordProcessMemory,
	runClickDuringPreload,
	runFirstClickAfterPreload,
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

type RunInfo = {
	calibrationMs: number;
	browserSpecs: ReadonlyArray<string>;
};

const warmUp = async (state: BenchState): Promise<RunInfo> => {
	const { page, cdp, monitor } = state.session;
	const mark = await resetIndexador(page);
	await waitForPreload(page, mark, state.preloadedAtlasCount);
	await monitor.refreshProcesses();
	const calibrationMs = await runCalibration(page);
	const browserSpecs = await collectBrowserSpecs(page, cdp);
	await recordProcessMemory(state, 'start');
	state.log(`calibration ${calibrationMs} ms`);
	return { calibrationMs, browserSpecs };
};

const runBenchmark = async (): Promise<void> => {
	const startedAt = new Date();
	const git = readGitState();
	const { targets, preloadedAtlases, graphicsFileCount } =
		resolveTargets();
	const outDir = path.join(RESULTS_DIR, formatStamp(startedAt));
	fs.mkdirSync(outDir, { recursive: true });
	const log = createLogger(path.join(outDir, 'session.log'));
	const hostSpecsPromise = collectHostSpecs();
	const session = await openSeededSession(log, graphicsFileCount);
	const state: BenchState = {
		session,
		targets,
		preloadedAtlasCount: preloadedAtlases.length,
		clickRows: [],
		preloadRows: [],
		memoryRows: [],
		log,
	};
	let info: RunInfo = { calibrationMs: Number.NaN, browserSpecs: [] };
	let complete = false;
	try {
		info = await warmUp(state);
		await runFirstClickAfterPreload(state);
		await runClickDuringPreload(state);
		await runRepeatClick(state);
		complete = true;
	} finally {
		writeResults({
			...state,
			...info,
			outDir,
			git,
			startedAt,
			durationSeconds: Math.round(
				(Date.now() - startedAt.getTime()) / 1000,
			),
			complete,
			hostSpecs: await hostSpecsPromise,
			preloadedAtlases,
			events: session.events,
		});
		await closeSession(session);
		log(`done, results in ${outDir}`);
	}
};

test('indexador: time to render the Grh preview', async () => {
	test.setTimeout(RUN_TIMEOUT_MS);
	await runBenchmark();
});
