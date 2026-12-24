import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Page } from '@playwright/test';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

// cuerpo 1's walk animations in the demo data
const CUERPO_1_GRH_IDS = {
	right: 4584,
	up: 4582,
	down: 4581,
	left: 4583,
} as const;

const MISSING_GRH_ID = '304145';

export const assertEditPreviewShowsMissingGrh = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		INDICE_LABELS[INDICES_NAMES.CUERPOS],
		1,
	);
	const rightInput = dialog.getByRole('textbox', { name: 'Derecha' });
	await rightInput.fill(MISSING_GRH_ID);

	const preview = dialog.getByRole('region', { name: 'Vista previa' });
	const missingMessage = preview.getByText('Sin gráfico');
	const rightCanvas = preview.getByRole('img', {
		name: `Grh ${CUERPO_1_GRH_IDS.right}`,
	});
	const upCanvas = preview.getByRole('img', {
		name: `Grh ${CUERPO_1_GRH_IDS.up}`,
	});
	const downCanvas = preview.getByRole('img', {
		name: `Grh ${CUERPO_1_GRH_IDS.down}`,
	});
	const leftCanvas = preview.getByRole('img', {
		name: `Grh ${CUERPO_1_GRH_IDS.left}`,
	});

	// only Derecha lost its graphic, the other directions still draw
	await expect(missingMessage).toHaveCount(1);
	await expect(rightCanvas).toHaveCount(0);
	await Promise.all(
		[upCanvas, downCanvas, leftCanvas].map((canvas) => {
			return expect(canvas).toBeVisible();
		}),
	);

	/* Derecha is the first square of the grid (top left), so the message
	   sits left of Arriba and above Abajo */
	const [message, up, down] = await Promise.all(
		[missingMessage, upCanvas, downCanvas].map((locator) => {
			return locator.boundingBox();
		}),
	);
	if (!message || !up || !down) {
		throw new Error('Preview squares are not laid out');
	}
	expect(message.x).toBeLessThan(up.x);
	expect(message.y).toBeLessThan(down.y);
};
