import { GRAFICOS_LIST_TITLE } from '@Constants/indexador';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Locator, type Page } from '@playwright/test';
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

// Grh 14 is a 50 x 42 crop of a1.png, at 2939, 1786
const GRH_14_EDITED_WIDTH = '25';

// Grh 27 is a 51 x 81 crop of a0.png (4096 x 4096), at 1336, 2510
const GRH_27_EDITED_OFF_X = '1356';
const GRH_27_EDITED_OFF_Y = '2540';

const assertSnapshot = (
	canvasPng: Buffer,
	snapshotPath: Array<string>,
): void => {
	expect(canvasPng).toMatchSnapshot(snapshotPath, {
		maxDiffPixels: 0,
		threshold: 0,
	});
};

/**
 * Waits until the canvas shows something other than `previous`, since
 * moving the crop redraws it without changing its size.
 */
const captureRedrawn = async (
	canvas: Locator,
	previous: Buffer,
): Promise<Buffer> => {
	await expect
		.poll(async () => {
			const png =
				await IndexadorTestHelpers.captureCanvasPng(canvas);
			return png.equals(previous);
		})
		.toBe(false);
	return IndexadorTestHelpers.captureCanvasPng(canvas);
};

export const assertEditPreviewDrawsTheDraft = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		GRAFICOS_LIST_TITLE,
		14,
	);
	const preview = dialog.getByRole('region', { name: 'Vista previa' });
	const canvas = preview.getByRole('img', { name: 'Grh 14' });
	await expect(canvas).toHaveAttribute('width', '50');
	const savedPng = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(savedPng, ['indexador', 'grh-14', 'saved.png']);

	// halving Ancho must redraw the left half of the same crop
	const widthInput = dialog.getByRole('textbox', { name: 'Ancho' });
	await widthInput.fill(GRH_14_EDITED_WIDTH);
	await expect(canvas).toHaveAttribute('width', GRH_14_EDITED_WIDTH);
	const editedPng = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(editedPng, ['indexador', 'grh-14', 'ancho-25.png']);
};

export const assertEditPreviewFollowsTheOffsets = async (
	page: Page,
): Promise<void> => {
	await uploadAllAssetsAndNavigate(page);
	await SidebarTestHelpers.navigateTo(page, ROUTES_TITLES.INDEXADOR);
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	const dialog = await IndexadorTestHelpers.clickEditPencil(
		page,
		GRAFICOS_LIST_TITLE,
		27,
	);
	const preview = dialog.getByRole('region', { name: 'Vista previa' });
	const canvas = preview.getByRole('img', { name: 'Grh 27' });
	await expect(canvas).toHaveAttribute('width', '51');
	const savedPng = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(savedPng, ['indexador', 'grh-27', 'saved.png']);

	// each offset moves the crop on its own axis of the same image
	const offXInput = dialog.getByRole('textbox', { name: 'OffX' });
	await offXInput.fill(GRH_27_EDITED_OFF_X);
	const movedXPng = await captureRedrawn(canvas, savedPng);
	assertSnapshot(movedXPng, ['indexador', 'grh-27', 'offx-1356.png']);

	const offYInput = dialog.getByRole('textbox', { name: 'OffY' });
	await offYInput.fill(GRH_27_EDITED_OFF_Y);
	const movedXYPng = await captureRedrawn(canvas, movedXPng);
	assertSnapshot(movedXYPng, [
		'indexador',
		'grh-27',
		'offx-1356-offy-2540.png',
	]);
};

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
