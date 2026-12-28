import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FILE_TYPES } from '@Constants/database';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { INDICES_MESSAGES } from '@Constants/messages';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { HomeTestHelpers } from '../../home/helpers/HomeTestHelpers';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

const dirName = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_ARMAS = path.resolve(
	dirName,
	'../../../public/game_assets/indices/armas.json',
);

const ARMAS_TITLE = INDICE_LABELS[INDICES_NAMES.ARMAS];

/* Grh ids for arma 3's Arriba field: the one it has in the demo data,
   and the one the tests change it to (arma 1's, so it exists) */
const ARMA_3_UP_GRH_ID = '4725';
const EDITED_UP_GRH_ID = '4721';

const expectArma3Up = async (page: Page, value: string): Promise<void> => {
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	await expect(page).toHaveURL(ROUTES.INDEXADOR);
	const dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	const upInput = dialog.getByRole('textbox', { name: 'Arriba' });
	await expect(upInput).toHaveValue(value);
	const closeButton = dialog.getByRole('button', { name: 'Cerrar' });
	await closeButton.click();
	await expect(dialog).toBeHidden();
};

/** Uploads the original armas.json again, over the edited one. */
const uploadOriginalArmas = async (page: Page): Promise<void> => {
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.RECURSOS);
	await expect(page).toHaveURL(ROUTES.RECURSOS);
	await HomeTestHelpers.selectFileType(page, FILE_TYPES.INDICES);
	await HomeTestHelpers.triggerUpload(page, {
		name: 'armas.json',
		mimeType: 'application/json',
		buffer: fs.readFileSync(PUBLIC_ARMAS),
	});
};

export const assertReuploadAndClearWarnAboutEdits = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	const dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	const upInput = dialog.getByRole('textbox', { name: 'Arriba' });
	await upInput.fill(EDITED_UP_GRH_ID);
	const saveButton = dialog.getByRole('button', { name: 'Guardar' });
	await saveButton.click();
	await expect(dialog).toBeHidden();

	// cancelling the replacement keeps the edit
	await uploadOriginalArmas(page);
	const replaceDialog =
		HomeTestHelpers.getUploadReplaceConfirmationDialog(
			page,
			FILE_TYPES.INDICES,
		);
	await expect(replaceDialog).toContainText(
		INDICES_MESSAGES.UPLOAD_REPLACE_EDITED_CONFIRM('armas.json'),
	);
	const cancelButton = replaceDialog.getByRole('button', {
		name: 'Cancelar',
	});
	await cancelButton.click();
	await expect(replaceDialog).toBeHidden();

	// "Borrar" also warns about the edit, and cancelling keeps it
	const clearButton = HomeTestHelpers.getClearButton(page);
	await clearButton.click();
	const clearDialog = HomeTestHelpers.getClearAssetConfirmationDialog(
		page,
		FILE_TYPES.INDICES,
	);
	await expect(clearDialog).toContainText(
		INDICES_MESSAGES.CLEAR_UNEXPORTED_CHANGES_CONFIRM('armas.json'),
	);
	await HomeTestHelpers.cancelAssetClearDialog(page, FILE_TYPES.INDICES);
	await expectArma3Up(page, EDITED_UP_GRH_ID);

	// confirming it brings back the uploaded value
	await uploadOriginalArmas(page);
	await HomeTestHelpers.confirmUploadReplaceDialog(
		page,
		FILE_TYPES.INDICES,
	);
	await expectArma3Up(page, ARMA_3_UP_GRH_ID);

	// and nothing is left to export
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.OVERVIEW);
	await expect(
		page.getByText('No hay cambios para exportar.'),
	).toBeVisible();
};
