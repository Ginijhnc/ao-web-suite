import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { BASE_URL, BENCH_DIR } from './config';

const repoRoot = path.resolve(BENCH_DIR, '..', '..', '..');

export default defineConfig({
	testDir: BENCH_DIR,
	testMatch: 'grhPreview.bench.ts',
	tsconfig: path.join(repoRoot, 'tsconfig.json'),
	outputDir: path.join(repoRoot, 'test-results', 'indexadorGrhPreview'),
	timeout: 0,
	expect: {
		timeout: 10_000,
	},
	workers: 1,
	retries: 0,
	fullyParallel: false,
	reporter: 'list',
	webServer: {
		command: 'pnpm build && pnpm preview',
		url: BASE_URL,
		cwd: repoRoot,
		reuseExistingServer: false,
		timeout: 300_000,
	},
});
