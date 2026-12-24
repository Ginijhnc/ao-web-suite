import { test } from '@playwright/test';
import { assertCorruptAtlasShowsError } from './flows/indexadorCorruptAtlas';
import { assertCropPastImageDrawsTrimmed } from './flows/indexadorCropPastImage';
import { assertEditPreviewShowsMissingGrh } from './flows/indexadorEditPreview';
import { assertEditSavesAndSurvivesReload } from './flows/indexadorEditSave';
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

test('indexador: a crop past its image edge draws the part inside it', async ({
	page,
}) => {
	await assertCropPastImageDrawsTrimmed(page);
});

test('indexador: searching an id jumps to it in the targeted índice', async ({
	page,
}) => {
	await assertSearchJumpsToTypedId(page);
});

test('indexador: an edited entry is saved and survives a reload', async ({
	page,
}) => {
	await assertEditSavesAndSurvivesReload(page);
});

test('indexador: a missing Grh in the edit dialog empties the corresponding square', async ({
	page,
}) => {
	await assertEditPreviewShowsMissingGrh(page);
});
