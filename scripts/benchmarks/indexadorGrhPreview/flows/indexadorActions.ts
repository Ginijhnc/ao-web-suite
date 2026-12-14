import { INDICE_ROW_HEIGHT_PX } from '@Constants/indexador';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { IndexadorTestHelpers } from '../../../../e2e/indexador/helpers/IndexadorTestHelpers';
import { OverviewTestHelpers } from '../../../../e2e/overview/helpers/OverviewTestHelpers';
import { SidebarTestHelpers } from '../../../../e2e/shared/helpers/SidebarTestHelpers';
import { readCdpMetrics } from '../../shared/cdpMetrics';
import type { BenchSession } from '../../shared/chromeSession';
import { buildClickRow } from '../analysis/clickRow';
import type {
	BenchTarget,
	BenchTargetEntry,
	ClickRow,
	ScenarioName,
} from '../benchmark.types';
import {
	CLICK_TIMEOUT_MS,
	PRELOAD_TIMEOUT_MS,
	SCROLL_MARGIN_ROWS,
} from '../config';
import type { RecorderSnapshot } from '../page/recorder.types';

export const takeSnapshot = async (
	page: Page,
	since: number,
): Promise<RecorderSnapshot> => {
	const snapshot = await page.evaluate((from) => {
		return window.benchRecorder?.snapshot(from);
	}, since);
	if (!snapshot) {
		throw new Error('The recorder is not installed in the page');
	}
	return snapshot;
};

const readNow = (page: Page): Promise<number> => {
	return page.evaluate(() => {
		return performance.now();
	});
};

const waitFrames = async (page: Page): Promise<void> => {
	await page.evaluate(() => {
		return new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					resolve();
				});
			});
		});
	});
};

const leaveIndexador = async (page: Page): Promise<void> => {
	await SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.OVERVIEW,
	).click();
	await expect(page).toHaveURL(ROUTES.OVERVIEW);
	await OverviewTestHelpers.waitForOverviewElements(page);
};

const enterIndexador = async (page: Page): Promise<number> => {
	const mark = await readNow(page);
	await SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.INDEXADOR,
	).click();
	await expect(page).toHaveURL(ROUTES.INDEXADOR);
	return mark;
};

export const resetIndexador = async (page: Page): Promise<number> => {
	await leaveIndexador(page);
	return enterIndexador(page);
};

export const waitForPreload = async (
	page: Page,
	mark: number,
	atlasCount: number,
): Promise<RecorderSnapshot> => {
	await page.waitForFunction(
		({ from, count }) => {
			const loads =
				window.benchRecorder
					?.snapshot(from)
					.textureLoads.filter((load) => {
						return load.idbStart >= from;
					}) ?? [];
			const finished = loads.filter((load) => {
				return load.decodeEnd !== null || load.failed;
			});
			return (
				finished.length >= count &&
				finished.length === loads.length
			);
		},
		{ from: mark, count: atlasCount },
		{ polling: 50, timeout: PRELOAD_TIMEOUT_MS },
	);
	const snapshot = await takeSnapshot(page, mark);
	const failed = snapshot.textureLoads.find((load) => {
		return load.failed;
	});
	if (failed) {
		throw new Error(`Preloading ${failed.atlas} failed`);
	}
	return snapshot;
};

export const revealRow = async (
	page: Page,
	listTitle: string,
	entry: BenchTargetEntry,
): Promise<Locator> => {
	const list = IndexadorTestHelpers.getList(page, listTitle);
	const row = list.getByRole('button', { name: entry.rowName });
	const viewport = list.locator('xpath=ancestor::div[@tabindex="0"][1]');
	await viewport.evaluate(
		(element, { top, rowHeight, margin }) => {
			const fits =
				top >= element.scrollTop &&
				top + rowHeight <=
					element.scrollTop + element.clientHeight;
			if (!fits) {
				element.scrollTop = Math.max(0, top - margin * rowHeight);
			}
		},
		{
			top: entry.rowIndex * INDICE_ROW_HEIGHT_PX,
			rowHeight: INDICE_ROW_HEIGHT_PX,
			margin: SCROLL_MARGIN_ROWS,
		},
	);
	await expect(row).toBeInViewport();
	return row;
};

const armClick = async (
	page: Page,
	labels: ReadonlyArray<string>,
): Promise<void> => {
	await page.evaluate((expected) => {
		window.benchRecorder?.armClick(expected);
	}, labels);
};

const isSelected = async (row: Locator): Promise<boolean> => {
	return (await row.getAttribute('aria-pressed')) === 'true';
};

const waitForPaint = async (page: Page): Promise<void> => {
	await page.waitForFunction(
		() => {
			const click = window.benchRecorder?.snapshot(
				Number.POSITIVE_INFINITY,
			).click;
			return click?.paintAt !== null && click?.paintAt !== undefined;
		},
		null,
		{ polling: 10, timeout: CLICK_TIMEOUT_MS },
	);
	await waitFrames(page);
};

export const selectWithoutMeasuring = async (
	page: Page,
	listTitle: string,
	entry: BenchTargetEntry,
): Promise<void> => {
	const row = await revealRow(page, listTitle, entry);
	if (await isSelected(row)) {
		return;
	}
	await armClick(page, entry.labels);
	await row.click();
	await waitForPaint(page);
};

export type MeasuredClick = {
	round: number;
	scenario: ScenarioName;
	target: BenchTarget;
	reset: number;
	repeat: number;
	withMemory: boolean;
};

const measure = async (
	session: BenchSession,
	click: MeasuredClick,
	trigger: () => Promise<void>,
): Promise<ClickRow> => {
	const { page, cdp, monitor } = session;
	const memoryBefore = click.withMemory
		? await monitor.readMemory()
		: null;
	const cpuBefore = await monitor.readCpu();
	const metricsBefore = await readCdpMetrics(cdp);
	const before = await takeSnapshot(page, Number.POSITIVE_INFINITY);
	await trigger();
	await waitForPaint(page);
	const after = await takeSnapshot(page, before.now);
	const metricsAfter = await readCdpMetrics(cdp);
	const cpuAfter = await monitor.readCpu();
	const memoryAfter = click.withMemory
		? await monitor.readMemory()
		: null;
	const canvasCount = await page.locator('canvas').count();
	return buildClickRow({
		...click,
		before,
		after,
		metricsBefore,
		metricsAfter,
		cpuBefore,
		cpuAfter,
		memoryBefore,
		memoryAfter,
		canvasCount,
	});
};

export const measureClick = async (
	session: BenchSession,
	click: MeasuredClick,
): Promise<ClickRow> => {
	const { page } = session;
	const { target } = click;
	const row = await revealRow(page, target.listTitle, target);
	if (await isSelected(row)) {
		throw new Error(
			`${target.name} is already selected, clicking it would not render it again`,
		);
	}
	return measure(session, click, async () => {
		await armClick(page, target.labels);
		await row.click();
	});
};

export type ClickAtMount = {
	row: ClickRow;
	mark: number;
};

export const measureClickAtMount = async (
	session: BenchSession,
	click: MeasuredClick,
): Promise<ClickAtMount> => {
	const { page } = session;
	const { target } = click;
	await leaveIndexador(page);
	let mark = 0;
	const row = await measure(session, click, async () => {
		await page.evaluate(
			({ labels, autoClick }) => {
				window.benchRecorder?.armAutoClick(labels, autoClick);
			},
			{
				labels: target.labels,
				autoClick: {
					listTitle: target.listTitle,
					rowPattern: target.rowName.source,
					scrollTop: Math.max(
						0,
						(target.rowIndex - SCROLL_MARGIN_ROWS) *
							INDICE_ROW_HEIGHT_PX,
					),
				},
			},
		);
		mark = await enterIndexador(page);
	});
	return { row, mark };
};
