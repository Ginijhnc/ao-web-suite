import {
	ANIMATION_TAG,
	GRAFICOS_LIST_TITLE,
	SEARCH_NOT_FOUND_MESSAGE,
} from '@Constants/indexador';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { GeneralTestHelpers } from '../../shared/helpers/GeneralTestHelpers';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

const ARMAS_TITLE = INDICE_LABELS[INDICES_NAMES.ARMAS];

export const assertSearchJumpsToTypedId = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	const indexadorLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.INDEXADOR,
	);
	await indexadorLink.click();
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const search = page.getByRole('search');
	const searchInput = search.getByRole('textbox', {
		name: 'Buscar por ID',
	});
	const scopeSelect = search.getByRole('combobox', {
		name: 'Índice a buscar',
	});
	await expect(scopeSelect).toHaveText(GRAFICOS_LIST_TITLE);

	// anything that is not a digit is dropped as the user types
	await searchInput.fill('a12x3');
	await expect(searchInput).toHaveValue('123');

	const graficosList = IndexadorTestHelpers.getList(
		page,
		GRAFICOS_LIST_TITLE,
	);
	const grh123Row = graficosList.getByRole('button', {
		name: `123 - ${ANIMATION_TAG}`,
	});
	await expect(grh123Row).toHaveAttribute('aria-pressed', 'true');
	await expect(grh123Row).toBeInViewport();
	// the list is not filtered, its neighbours should still be there
	const grh124Row = graficosList.getByRole('button', {
		name: '124',
		exact: true,
	});
	await expect(grh124Row).toBeVisible();
	const preview = IndexadorTestHelpers.getPreview(page);
	const grh123Canvas = preview.getByRole('img', { name: 'Grh 123' });
	await expect(grh123Canvas).toBeVisible();
	await expect(searchInput).toHaveAttribute('aria-invalid', 'false');

	await scopeSelect.click();
	const armasOption = page.getByRole('option', { name: ARMAS_TITLE });
	await armasOption.click();
	await expect(scopeSelect).toHaveText(ARMAS_TITLE);
	// the query is kept, and Armas has no id 123
	await expect(searchInput).toHaveValue('123');
	await expect(searchInput).toHaveAttribute('aria-invalid', 'true');
	await expect(searchInput).toHaveAccessibleDescription(
		SEARCH_NOT_FOUND_MESSAGE,
	);
	await expect(grh123Canvas).toBeVisible();

	const clearButton = search.getByRole('button', {
		name: 'Limpiar búsqueda',
	});
	await clearButton.click();
	await expect(searchInput).toHaveValue('');
	await expect(searchInput).toHaveAttribute('aria-invalid', 'false');
	await expect(searchInput).toHaveAccessibleDescription('');

	await searchInput.fill('12');
	await searchInput.press('Enter');
	const armasList = IndexadorTestHelpers.getList(page, ARMAS_TITLE);
	const arma12Row = armasList.getByRole('button', {
		name: '12',
		exact: true,
	});
	await expect(arma12Row).toHaveAttribute('aria-pressed', 'true');
	await expect(arma12Row).toBeInViewport();

	await GeneralTestHelpers.assertNoLogs(page, 'warn');
	await GeneralTestHelpers.assertNoLogs(page, 'error');
};
