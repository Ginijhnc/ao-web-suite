import type { Locator, Page } from '@playwright/test';

// stops the test from scrolling forever if the row is missing
const MAX_SCROLL_ATTEMPTS = 50;

const SCROLL_STEP_PX = 300;

const getPreview = (page: Page): Locator => {
	return page.getByRole('region', { name: 'Vista previa' });
};

const getList = (page: Page, title: string): Locator => {
	return page.getByRole('list', { name: title });
};

const scrollUntilRendered = async (
	page: Page,
	row: Locator,
	attemptsLeft: number,
): Promise<void> => {
	if (attemptsLeft === 0 || (await row.isVisible())) {
		return;
	}
	await page.mouse.wheel(0, SCROLL_STEP_PX);
	await scrollUntilRendered(page, row, attemptsLeft - 1);
};

/**
 * Scrolls the list with the mouse wheel, like a user would, until the
 * row is rendered by the virtualizer.
 */
const scrollToRow = async (
	page: Page,
	list: Locator,
	row: Locator,
): Promise<void> => {
	await list.hover({ position: { x: 10, y: 10 } });
	await scrollUntilRendered(page, row, MAX_SCROLL_ATTEMPTS);
};

const getEditDialog = (page: Page): Locator => {
	return page.getByRole('dialog', { name: /^Editar índice/i });
};

const clickEditPencil = async (
	page: Page,
	listTitle: string,
	id: number,
): Promise<Locator> => {
	const list = getList(page, listTitle);
	// an empty entry reads "2 - (VACÍO)", and 2 must not match 20
	const row = list.getByRole('button', {
		name: new RegExp(`^${id}( - |$)`),
	});
	await row.click();
	const editButton = list.getByRole('button', {
		name: `Editar índice ${id}`,
	});
	await editButton.click();
	const dialog = getEditDialog(page);
	await dialog.waitFor({ state: 'visible' });
	return dialog;
};

const captureCanvasPng = async (canvas: Locator): Promise<Buffer> => {
	const dataUrl = await canvas.evaluate((element: HTMLCanvasElement) => {
		return element.toDataURL('image/png');
	});
	return Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
};

export const IndexadorTestHelpers = {
	getPreview,
	getList,
	getEditDialog,
	clickEditPencil,
	scrollToRow,
	captureCanvasPng,
};
