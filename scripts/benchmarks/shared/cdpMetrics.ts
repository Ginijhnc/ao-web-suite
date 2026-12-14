import type { CDPSession } from '@playwright/test';

export type CdpMetrics = Record<string, number>;

export const readCdpMetrics = async (
	cdp: CDPSession,
): Promise<CdpMetrics> => {
	const { metrics } = await cdp.send('Performance.getMetrics');
	return Object.fromEntries(
		metrics.map((metric) => {
			return [metric.name, metric.value];
		}),
	);
};
