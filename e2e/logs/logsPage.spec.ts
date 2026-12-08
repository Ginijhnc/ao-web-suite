import { test } from '@playwright/test';
import { assertDialogChunkFailureBehaviour } from './flows/logsChunkError';
import {
	assertDeleteCancelKeepsRow,
	assertDeleteConfirmRemovesRow,
	assertDeleteDialogRendersContent,
} from './flows/logsDeletion';
import {
	assertCopyButtonBehavior,
	assertDetailDialogRendersContent,
	assertScrollHintVisibleThenHides,
} from './flows/logsDetailDialog';
import {
	assertEmptyStateWhenNoLogs,
	assertErrorFilterShowsOnlyErrors,
	assertFilterResetsToPage1,
	assertLastPageShowsRemainingEntries,
	assertPage2UpdatesRowsAndSummary,
	assertRowShowsLevelBadgeAndDate,
	assertSearchClearButtonRestoresResults,
	assertSearchClearButtonVisibility,
	assertSearchFiltersByMessage,
	assertSearchResetsToPage1,
	assertSortToggleResetsPageAndReversesOrder,
	assertTableRendersFirstPage,
	assertWarnFilterShowsOnlyWarns,
} from './flows/logsPage';
import { assertRowMenuStaysOpenAtBottom } from './flows/logsRowMenu';

test('logs page: renders table with first page of entries', async ({
	page,
}) => {
	await assertTableRendersFirstPage(page);
});

test('logs page: navigating to page 2 updates rows and summary', async ({
	page,
}) => {
	await assertPage2UpdatesRowsAndSummary(page);
});

test('logs page: last page shows remaining entries', async ({ page }) => {
	await assertLastPageShowsRemainingEntries(page);
});

test('logs page: sort toggle resets to page 1 and reverses order', async ({
	page,
}) => {
	await assertSortToggleResetsPageAndReversesOrder(page);
});

test('logs page: each row shows a level badge and a formatted date', async ({
	page,
}) => {
	await assertRowShowsLevelBadgeAndDate(page);
});

test('logs page: shows "Sin logs" when store is empty', async ({
	page,
}) => {
	await assertEmptyStateWhenNoLogs(page);
});

test('logs page: error filter shows only error entries', async ({
	page,
}) => {
	await assertErrorFilterShowsOnlyErrors(page);
});

test('logs page: warn filter shows only warn entries', async ({
	page,
}) => {
	await assertWarnFilterShowsOnlyWarns(page);
});

test('logs page: changing filter resets pagination to page 1', async ({
	page,
}) => {
	await assertFilterResetsToPage1(page);
});

test('logs page: search input filters entries by message', async ({
	page,
}) => {
	await assertSearchFiltersByMessage(page);
});

test('logs page: search input resets pagination to page 1', async ({
	page,
}) => {
	await assertSearchResetsToPage1(page);
});

test('logs page: clear button is hidden with no input and visible with text', async ({
	page,
}) => {
	await assertSearchClearButtonVisibility(page);
});

test('logs page: clear button resets search and restores full results', async ({
	page,
}) => {
	await assertSearchClearButtonRestoresResults(page);
});

test('logs page: detail dialog renders log content', async ({ page }) => {
	await assertDetailDialogRendersContent(page);
});

test('logs page: scroll hint is visible on overflow and hides after scroll', async ({
	page,
}) => {
	await assertScrollHintVisibleThenHides(page);
});

test('logs page: copy button copies message, swaps icon, and shows toast', async ({
	page,
}) => {
	await assertCopyButtonBehavior(page);
});

test('logs page: delete dialog renders correct content', async ({
	page,
}) => {
	await assertDeleteDialogRendersContent(page);
});

test('logs page: cancelling delete keeps the row in the table', async ({
	page,
}) => {
	await assertDeleteCancelKeepsRow(page);
});

test('logs page: confirming delete removes the entry from the table', async ({
	page,
}) => {
	await assertDeleteConfirmRemovesRow(page);
});

test(
	'logs page: row menu stays open at the bottom of the page and closes on wheel scroll',
	{ tag: '@firefox' },
	async ({ page }) => {
		await assertRowMenuStaysOpenAtBottom(page);
	},
);

test.describe(() => {
	/* The SW precaches this chunk, so page.route() would never see
	   a request to abort unless service workers are blocked. */
	test.use({ serviceWorkers: 'block' });

	test('logs page: dialog chunk load failure shows toast and logs the error', async ({
		page,
	}) => {
		await assertDialogChunkFailureBehaviour(page);
	});
});
