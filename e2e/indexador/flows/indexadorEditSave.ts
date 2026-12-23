import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { INDEXADOR_MESSAGES } from '@Constants/messages';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { GENERAL_SELECTORS } from '@Constants/selectors';
import { expect, type Page } from '@playwright/test';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

const ARMAS_TITLE = INDICE_LABELS[INDICES_NAMES.ARMAS];

/* Grh ids for arma 3's Arriba field: the one it has in the demo data,
   and the one the tests change it to */
const ARMA_3_UP_GRH_ID = '4725';
const EDITED_UP_GRH_ID = '4721';

export const assertEditSavesAndSurvivesReload = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	// only the selected row has a pencil
	const armasList = IndexadorTestHelpers.getList(page, ARMAS_TITLE);
	const arma1Row = armasList.getByRole('button', {
		name: '1',
		exact: true,
	});
	await arma1Row.click();
	const editButtons = armasList.getByRole('button', {
		name: /^Editar índice \d+$/,
	});
	await expect(editButtons).toHaveCount(1);
	await expect(editButtons).toHaveAccessibleName('Editar índice 1');
	await expect(editButtons).toHaveAttribute('title', 'Editar índice');

	let dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	await expect(dialog).toHaveAccessibleName(
		`Editar índice 3 (${ARMAS_TITLE})`,
	);
	const idInput = dialog.getByRole('textbox', { name: 'ID del índice' });
	await expect(idInput).toBeDisabled();
	await expect(idInput).toHaveValue('3');

	// closing without changes does not ask
	const closeButton = dialog.getByRole('button', { name: 'Cerrar' });
	await closeButton.click();
	await expect(dialog).toBeHidden();

	// closing with changes asks, and cancelling keeps the draft
	dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	let upInput = dialog.getByRole('textbox', { name: 'Arriba' });
	// there is nothing to save until a value changes
	let saveButton = dialog.getByRole('button', { name: 'Guardar' });
	await expect(saveButton).toBeDisabled();
	await upInput.fill(EDITED_UP_GRH_ID);
	await expect(saveButton).toBeEnabled();
	const cancelButton = dialog.getByRole('button', { name: 'Cancelar' });
	await cancelButton.click();
	const discardDialog = page.getByRole('dialog', {
		name: 'Descartar cambios',
	});
	await expect(discardDialog).toContainText(
		INDEXADOR_MESSAGES.DISCARD_CONFIRM,
	);
	const keepEditingButton = discardDialog.getByRole('button', {
		name: 'Cancelar',
	});
	await keepEditingButton.click();
	await expect(discardDialog).toBeHidden();
	await expect(upInput).toHaveValue(EDITED_UP_GRH_ID);

	// discarding throws the draft away
	await page.keyboard.press('Escape');
	const discardButton = discardDialog.getByRole('button', {
		name: 'Descartar',
	});
	await discardButton.click();
	await expect(dialog).toBeHidden();
	dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	upInput = dialog.getByRole('textbox', { name: 'Arriba' });
	await expect(upInput).toHaveValue(ARMA_3_UP_GRH_ID);

	// saving closes the dialog and the value survives a reload
	await upInput.fill(EDITED_UP_GRH_ID);
	saveButton = dialog.getByRole('button', { name: 'Guardar' });
	await saveButton.click();
	await expect(dialog).toBeHidden();
	await expect(page.getByTestId(GENERAL_SELECTORS.TOAST)).toContainText(
		INDEXADOR_MESSAGES.EDIT_SAVE_SUCCESS(3),
	);

	await page.reload();
	dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		ARMAS_TITLE,
		3,
	);
	upInput = dialog.getByRole('textbox', { name: 'Arriba' });
	await expect(upInput).toHaveValue(EDITED_UP_GRH_ID);
};
