import fs from 'fs';
import path from 'path';
import { FILE_TYPES } from '@Constants/database';
import { INDICES_MESSAGES } from '@Constants/messages';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { HomeTestHelpers } from '../../home/helpers/HomeTestHelpers';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

const CROP_PAST_IMAGE_GRAFICOS = path.join(
	process.cwd(),
	'fixtures',
	'indices',
	'graficos',
	'crop-past-image',
	'graficos.json',
);

// a1.png is 3916 x 2633 and Grh 1 starts at 1273, 1664
const DRAWABLE_WIDTH = 2643;
const DRAWABLE_HEIGHT = 969;

export const assertCropPastImageDrawsTrimmed = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);

	const recursosLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.RECURSOS,
	);
	await recursosLink.click();
	await expect(page).toHaveURL(ROUTES.RECURSOS);
	await HomeTestHelpers.selectFileType(page, FILE_TYPES.INDICES);

	await HomeTestHelpers.triggerUpload(page, {
		name: 'graficos.json',
		mimeType: 'application/json',
		buffer: fs.readFileSync(CROP_PAST_IMAGE_GRAFICOS),
	});
	await HomeTestHelpers.confirmUploadReplaceDialog(
		page,
		FILE_TYPES.INDICES,
	);
	const replacedToast = page.getByText(
		INDICES_MESSAGES.UPLOAD_REPLACED('graficos.json'),
	);
	await expect(replacedToast).toBeVisible();

	const indexadorLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.INDEXADOR,
	);
	await indexadorLink.click();
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const preview = IndexadorTestHelpers.getPreview(page);
	const canvas = preview.getByRole('img', { name: 'Grh 1' });
	await expect(canvas).toBeVisible();
	await expect(canvas).toHaveAttribute('width', String(DRAWABLE_WIDTH));
	await expect(canvas).toHaveAttribute(
		'height',
		String(DRAWABLE_HEIGHT),
	);
};
