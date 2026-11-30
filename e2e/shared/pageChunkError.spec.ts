import { test } from '@playwright/test';
import { assertPageChunkFailureShowsFallback } from './flows/pageChunkError';

test.describe(() => {
	/* The SW precaches this chunk, so page.route() would never see
	   a request to abort unless service workers are blocked. */
	test.use({ serviceWorkers: 'block' });

	test('app: page chunk load failure shows error fallback', async ({
		page,
	}) => {
		await assertPageChunkFailureShowsFallback(page);
	});
});
