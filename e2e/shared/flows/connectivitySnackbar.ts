import { APP_MESSAGES } from '@Constants/messages';
import { expect, type Page } from '@playwright/test';
import { HomeTestHelpers } from '../../home/helpers/HomeTestHelpers';
import { GeneralTestHelpers } from '../helpers/GeneralTestHelpers';

export const assertOfflineSnackbarAppearsWhenConnectionDrops = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);

	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	await expect(offlineSnackbar).toBeHidden();

	await page.context().setOffline(true);

	await expect(offlineSnackbar).toBeVisible();
};

export const assertBackOnlineSnackbarReplacesOfflineAndAutoHides = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);

	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	const backOnlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.BACK_ONLINE });

	await page.context().setOffline(true);
	await expect(offlineSnackbar).toBeVisible();

	await page.context().setOffline(false);

	await expect(backOnlineSnackbar).toBeVisible();
	await expect(offlineSnackbar).toBeHidden();
	await expect(backOnlineSnackbar).toBeHidden();
};

export const assertDismissedSnackbarReappearsOnNextDisconnect = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);

	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	const backOnlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.BACK_ONLINE });
	const closeButton = offlineSnackbar.getByRole('button', {
		name: 'Cerrar notificación',
	});

	await page.context().setOffline(true);
	await expect(offlineSnackbar).toBeVisible();

	await closeButton.click();
	await expect(offlineSnackbar).toBeHidden();

	await page.context().setOffline(false);
	await expect(backOnlineSnackbar).toBeVisible();

	await page.context().setOffline(true);
	await expect(offlineSnackbar).toBeVisible();
};

export const assertCachedAppRendersOfflineWithSnackbar = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);
	await page.waitForFunction(() => {
		return navigator.serviceWorker.controller !== null;
	});

	await page.context().setOffline(true);
	await page.reload();

	await HomeTestHelpers.waitForHomePageElements(page);
	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	await expect(offlineSnackbar).toBeVisible();
};

export const assertOfflineSnackbarStacksAboveFab = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);

	const fab = HomeTestHelpers.getDemoFab(page);
	await expect(fab).toBeVisible();

	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	await page.context().setOffline(true);
	await expect(offlineSnackbar).toBeVisible();

	const viewport = page.viewportSize();
	if (!viewport) {
		throw new Error('Viewport size is not set');
	}
	const fabBox = await GeneralTestHelpers.getBox(fab);

	await expect
		.poll(async () => {
			return (await GeneralTestHelpers.getBox(offlineSnackbar))
				.bottom;
		})
		.toBeLessThanOrEqual(fabBox.top);

	const snackbarBox = await GeneralTestHelpers.getBox(offlineSnackbar);
	expect(snackbarBox.left).toBeGreaterThanOrEqual(0);
	expect(snackbarBox.right).toBeLessThanOrEqual(viewport.width);
	expect(fabBox.left).toBeGreaterThanOrEqual(0);
	expect(fabBox.right).toBeLessThanOrEqual(viewport.width);
	expect(fabBox.bottom).toBeLessThanOrEqual(viewport.height);
};

export const assertOfflineSnackbarSitsAtBottomWithoutFab = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);
	await HomeTestHelpers.waitForHomePageElements(page);
	await HomeTestHelpers.clickDemoFab(page);

	const fab = HomeTestHelpers.getDemoFab(page);
	await expect(fab).toBeHidden();

	const offlineSnackbar = page
		.getByRole('status')
		.filter({ hasText: APP_MESSAGES.OFFLINE });
	await page.context().setOffline(true);
	await expect(offlineSnackbar).toBeVisible();

	const viewport = page.viewportSize();
	if (!viewport) {
		throw new Error('Viewport size is not set');
	}
	const maxBottomGapPx = 32;

	await expect
		.poll(async () => {
			return (await GeneralTestHelpers.getBox(offlineSnackbar))
				.bottom;
		})
		.toBeGreaterThanOrEqual(viewport.height - maxBottomGapPx);

	const snackbarBox = await GeneralTestHelpers.getBox(offlineSnackbar);
	expect(snackbarBox.bottom).toBeLessThanOrEqual(viewport.height);
	expect(snackbarBox.left).toBeGreaterThanOrEqual(0);
	expect(snackbarBox.right).toBeLessThanOrEqual(viewport.width);
};
