import { defineConfig, devices } from '@playwright/test';
import os from 'os';

export default defineConfig({
	testDir: './e2e',
	tsconfig: './tsconfig.json',
	snapshotPathTemplate: '{testDir}/../fixtures/{arg}{ext}',
	updateSnapshots: 'none',
	timeout: 30000,
	expect: {
		timeout: 10000,
	},
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: 1,
	// Use 2 workers in CI for stability, and a quarter of the available CPU cores locally
	workers: process.env.CI
		? 2
		: Math.max(1, Math.floor(os.cpus().length / 4)),
	// In CI, list prints per-test durations and blob lets shard reports be merged
	reporter: process.env.CI ? [['list'], ['blob']] : 'html',
	use: {
		viewport: { width: 1920, height: 1080 },
		headless: true,
		screenshot: 'only-on-failure',
		video: 'retain-on-failure',
		baseURL: 'http://localhost:4173',
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'firefox',
			use: { ...devices['Desktop Firefox'] },
			grep: /@firefox/,
		},
	],
	webServer: {
		command: 'pnpm build && pnpm preview',
		url: 'http://localhost:4173',
		reuseExistingServer: !process.env.CI,
	},
});
