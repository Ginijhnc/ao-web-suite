import { test } from '@playwright/test';
import { assertProgressBarAppearsOnSlowNavigation } from './flows/navigationProgressBar';

test.describe(() => {
	/* This test throttles the network to simulate a slow navigation,
	   but a SW serves precached chunks locally, bypassing the network
	   entirely. Without this, the throttle would have nothing to slow
	   down and the progress bar would never show. */
	test.use({ serviceWorkers: 'block' });

	test('navigation progress bar: appears during slow navigation and disappears when done', async ({
		page,
	}) => {
		await assertProgressBarAppearsOnSlowNavigation(page);
	});
});
