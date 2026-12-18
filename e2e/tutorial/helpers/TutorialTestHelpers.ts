import { ROUTES } from '@Constants/routes';
import type { Locator, Page } from '@playwright/test';

const getIndexacionCard = (page: Page): Locator => {
	return page.getByRole('link', { name: /Indexación/ });
};

const waitForTutorialList = async (page: Page): Promise<void> => {
	await page.waitForURL(ROUTES.TUTORIAL);
	await getIndexacionCard(page).waitFor({ state: 'visible' });
};

export const TutorialTestHelpers = {
	getIndexacionCard,
	waitForTutorialList,
};
