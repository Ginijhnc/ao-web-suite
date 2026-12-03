import { test } from '@playwright/test';
import { assertCorruptAtlasShowsError } from './flows/indexadorCorruptAtlas';
import { assertPreviewRendersGrhsAndAnimations } from './flows/indexadorPreview';

test('indexador: renders static, animated and directional previews', async ({
	page,
}) => {
	await assertPreviewRendersGrhsAndAnimations(page);
});

test('indexador: a corrupt atlas shows an error and logs it', async ({
	page,
}) => {
	await assertCorruptAtlasShowsError(page);
});
