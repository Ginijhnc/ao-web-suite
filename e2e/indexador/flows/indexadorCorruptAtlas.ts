import { join } from 'path';
import { FILE_TYPES } from '@Constants/database';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { GRAPHICS_MESSAGES } from '@Constants/messages';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { HomeTestHelpers } from '../../home/helpers/HomeTestHelpers';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { GeneralTestHelpers } from '../../shared/helpers/GeneralTestHelpers';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

const TRUNCATED_A1 = join(
	process.cwd(),
	'fixtures',
	'indexador',
	'truncated-atlas',
	'a1.png',
);

const ARMA_10_GRH_IDS = [1012, 1010, 1009, 1011] as const;

export const assertCorruptAtlasShowsError = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);

	const recursosLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.RECURSOS,
	);
	await recursosLink.click();
	await expect(page).toHaveURL(ROUTES.RECURSOS);
	await HomeTestHelpers.selectFileType(page, FILE_TYPES.GRAPHICS);

	await HomeTestHelpers.triggerUpload(page, [TRUNCATED_A1]);
	await HomeTestHelpers.confirmUploadReplaceDialog(
		page,
		FILE_TYPES.GRAPHICS,
	);
	const replacedToast = page.getByText(
		GRAPHICS_MESSAGES.UPLOAD_REPLACED('a1.png'),
	);
	await expect(replacedToast).toBeVisible();

	const indexadorLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.INDEXADOR,
	);
	await indexadorLink.click();
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const preview = IndexadorTestHelpers.getPreview(page);
	await expect(
		preview.getByText('No se pudo mostrar el gráfico.'),
	).toBeVisible();
	await GeneralTestHelpers.assertLastLogContains(page, 'error', 'a1');

	const list = IndexadorTestHelpers.getList(
		page,
		INDICE_LABELS[INDICES_NAMES.ARMAS],
	);
	const row = list.getByRole('button', { name: '10', exact: true });
	await IndexadorTestHelpers.scrollToRow(page, list, row);
	await expect(row).toBeVisible();
	await row.click();

	await Promise.all(
		ARMA_10_GRH_IDS.map((grhId) => {
			const canvas = preview.getByRole('img', {
				name: `Grh ${grhId}`,
			});
			return expect(canvas).toBeVisible();
		}),
	);
};
