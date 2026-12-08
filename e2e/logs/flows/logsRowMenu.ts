import { expect, type Page } from '@playwright/test';
import { LogsTestHelpers } from '../helpers/LogsTestHelpers';
import { loadFixture, seedAndNavigate } from './logsSetup';

const VIEWPORT = { width: 1920, height: 927 };
const STAY_OPEN_CHECK_MS = 700;
const BOTTOM_ROW_INDEXES = [9, 8, 7, 6, 5] as const;

const readScrollY = (page: Page): Promise<number> => {
	return page.evaluate(() => {
		return window.scrollY;
	});
};

const openRowMenuAndAssertItStaysOpen = async (
	page: Page,
	rowIndex: number,
): Promise<void> => {
	const scrollYBeforeOpening = await readScrollY(page);
	await LogsTestHelpers.getRowMenuButton(page, rowIndex).click();
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();

	await page.waitForTimeout(STAY_OPEN_CHECK_MS);
	await expect(menu).toBeVisible();
	const scrollYAfterOpening = await readScrollY(page);
	// Also guards against the Firefox scrollbar shift when the menu opens
	expect(scrollYAfterOpening).toBe(scrollYBeforeOpening);
};

const closeRowMenuByClickingOutside = async (
	page: Page,
): Promise<void> => {
	await page.mouse.click(VIEWPORT.width / 2, VIEWPORT.height / 2);
	const menu = page.getByRole('menu');
	await expect(menu).not.toBeAttached();
};

export const assertRowMenuStaysOpenAtBottom = async (
	page: Page,
): Promise<void> => {
	await page.setViewportSize(VIEWPORT);
	await seedAndNavigate(page, loadFixture());
	await LogsTestHelpers.waitForLogsTable(page);

	await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height / 2);
	await page.mouse.wheel(0, 600);
	await expect
		.poll(() => {
			return page.evaluate(() => {
				const root = document.documentElement;
				return (
					window.scrollY + window.innerHeight >=
					root.scrollHeight - 1
				);
			});
		})
		.toBe(true);

	await BOTTOM_ROW_INDEXES.reduce(async (previous, rowIndex) => {
		await previous;
		await openRowMenuAndAssertItStaysOpen(page, rowIndex);
		await closeRowMenuByClickingOutside(page);
	}, Promise.resolve());

	await openRowMenuAndAssertItStaysOpen(page, BOTTOM_ROW_INDEXES[0]);
	await page.mouse.wheel(0, -300);
	const menu = page.getByRole('menu');
	await expect(menu).not.toBeAttached();
};
