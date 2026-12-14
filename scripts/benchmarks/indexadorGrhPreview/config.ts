import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BENCH_DIR = path.dirname(fileURLToPath(import.meta.url));

export const RESULTS_DIR = path.join(BENCH_DIR, 'results');

export const BASE_URL = 'http://localhost:4173';

export const PROFILE_DIR = path.join(
	os.tmpdir(),
	'ao-web-suite-bench-indexador-grh-preview',
);

export const ASSETS_HASH_FILE = path.join(
	PROFILE_DIR,
	'bench-assets-hash.txt',
);

export const BENCHMARK_NAME = 'Indexador Grh preview';

export const VIEWPORT = { width: 1600, height: 900 } as const;

export const ROUNDS = 3;

export const RESETS = 10;

export const REPEAT_CLICKS_PER_TARGET = 10;

export const CLICK_TIMEOUT_MS = 20_000;

export const PRELOAD_TIMEOUT_MS = 60_000;

export const RUN_TIMEOUT_MS = 15 * 60 * 1000;

export const SCROLL_MARGIN_ROWS = 5;
