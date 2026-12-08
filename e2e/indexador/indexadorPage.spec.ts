import { test } from '@playwright/test';
import { assertCorruptAtlasShowsError } from './flows/indexadorCorruptAtlas';
import { assertPreviewRendersGrhsAndAnimations } from './flows/indexadorPreview';
import { assertSearchJumpsToTypedId } from './flows/indexadorSearch';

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

test('indexador: searching an id jumps to it in the targeted índice', async ({
	page,
}) => {
	await assertSearchJumpsToTypedId(page);
});
