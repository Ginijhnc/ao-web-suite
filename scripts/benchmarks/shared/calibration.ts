import type { Page } from '@playwright/test';
import { median, round } from './node/stats.ts';

const CALIBRATION_RUNS = 7;

export const runCalibration = async (page: Page): Promise<number> => {
	const durations = await page.evaluate((runs) => {
		const runOnce = (): number => {
			const start = performance.now();
			const values = Array.from({ length: 200_000 }, (_, index) => {
				return (index * 7919) % 100_003;
			});
			values.sort((first, second) => {
				return first - second;
			});
			const text = JSON.stringify(values.slice(0, 50_000));
			const parsed: unknown = JSON.parse(text);
			const total = values.reduce((sum, value) => {
				return sum + Math.sqrt(value);
			}, 0);
			return Array.isArray(parsed) && total > 0
				? performance.now() - start
				: Number.NaN;
		};
		return Array.from({ length: runs }, runOnce);
	}, CALIBRATION_RUNS);
	return round(median(durations));
};
