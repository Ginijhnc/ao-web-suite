import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { HomeTestHelpers } from '../../home/helpers/HomeTestHelpers';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { TutorialTestHelpers } from '../helpers/TutorialTestHelpers';

export const opensIndexacionFromTutorialList = async (
	page: Page,
): Promise<void> => {
	await HomeTestHelpers.navigateToHomePage(page);

	const tutorialNavLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.TUTORIAL,
	);
	await tutorialNavLink.click();
	await page.waitForURL(ROUTES.TUTORIAL);

	await TutorialTestHelpers.getIndexacionCard(page).click();

	await page.waitForURL(ROUTES.TUTORIAL_INDEXACION);
	await expect(page).toHaveURL(ROUTES.TUTORIAL_INDEXACION);

	const title = page.getByRole('heading', {
		level: 1,
		name: 'Manual de Indexación',
	});
	await expect(title).toBeVisible();

	const image = page.getByRole('img', {
		name: /Grh696=1-9010-0-0-178-272/,
	});
	await image.scrollIntoViewIfNeeded();

	await expect
		.poll(async () => {
			return image.evaluate((element: HTMLImageElement) => {
				return element.naturalWidth;
			});
		})
		.toBeGreaterThan(0);
};

export const redirectsUnknownSlugToTutorialList = async (
	page: Page,
): Promise<void> => {
	await page.goto(`${ROUTES.TUTORIAL}/no-existe`);

	await TutorialTestHelpers.waitForTutorialList(page);
	await expect(page).toHaveURL(ROUTES.TUTORIAL);

	const indexacionCard = TutorialTestHelpers.getIndexacionCard(page);
	await expect(indexacionCard).toBeVisible();
};

export const redirectsUpcomingTutorialToTutorialList = async (
	page: Page,
): Promise<void> => {
	await page.goto(ROUTES.TUTORIAL_DATEO);

	await TutorialTestHelpers.waitForTutorialList(page);
	await expect(page).toHaveURL(ROUTES.TUTORIAL);

	const indexacionCard = TutorialTestHelpers.getIndexacionCard(page);
	await expect(indexacionCard).toBeVisible();
};
