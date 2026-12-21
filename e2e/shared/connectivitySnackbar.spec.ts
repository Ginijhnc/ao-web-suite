import { test } from '@playwright/test';
import {
	assertBackOnlineSnackbarReplacesOfflineAndAutoHides,
	assertCachedAppRendersOfflineWithSnackbar,
	assertDismissedSnackbarReappearsOnNextDisconnect,
	assertOfflineSnackbarAppearsWhenConnectionDrops,
	assertOfflineSnackbarSitsAtBottomWithoutFab,
	assertOfflineSnackbarStacksAboveFab,
} from './flows/connectivitySnackbar';

test('connectivity: offline snackbar appears when the connection drops', async ({
	page,
}) => {
	await assertOfflineSnackbarAppearsWhenConnectionDrops(page);
});

test('connectivity: back online snackbar replaces the offline one and auto hides', async ({
	page,
}) => {
	await assertBackOnlineSnackbarReplacesOfflineAndAutoHides(page);
});

test('connectivity: dismissed offline snackbar reappears on the next disconnect', async ({
	page,
}) => {
	await assertDismissedSnackbarReappearsOnNextDisconnect(page);
});

test('connectivity: cached app renders offline with the snackbar visible', async ({
	page,
}) => {
	await assertCachedAppRendersOfflineWithSnackbar(page);
});

test('connectivity: offline snackbar stacks above the fab on desktop', async ({
	page,
}) => {
	await assertOfflineSnackbarStacksAboveFab(page);
});

test('connectivity: offline snackbar sits at the bottom once the fab is gone on desktop', async ({
	page,
}) => {
	await assertOfflineSnackbarSitsAtBottomWithoutFab(page);
});

test.describe('mobile viewport', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('connectivity: offline snackbar stacks above the fab on mobile', async ({
		page,
	}) => {
		await assertOfflineSnackbarStacksAboveFab(page);
	});

	test('connectivity: offline snackbar sits at the bottom once the fab is gone on mobile', async ({
		page,
	}) => {
		await assertOfflineSnackbarSitsAtBottomWithoutFab(page);
	});
});
