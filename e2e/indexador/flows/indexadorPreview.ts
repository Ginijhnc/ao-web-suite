import { ANIMATION_TAG, GRAFICOS_LIST_TITLE } from '@Constants/indexador';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import { expect, type Locator, type Page } from '@playwright/test';
import { uploadAllAssetsAndNavigate } from '../../overview/flows/overviewSetup';
import { GeneralTestHelpers } from '../../shared/helpers/GeneralTestHelpers';
import { SidebarTestHelpers } from '../../shared/helpers/SidebarTestHelpers';
import { IndexadorTestHelpers } from '../helpers/IndexadorTestHelpers';

// every Grh in these tests shows each frame for 55.56 ms, rounded up
const FRAME_DURATION_MS = 56;

// capture each canvas mid-frame so timing errors still get the right frame
const HALF_FRAME_MS = 28;

const GRH_123_FRAMES = 3;

// enough steps for the weapon's longest direction, which has 6 frames
const ARMA_10_STEPS = 6;

// arma 10 is the Báculo Engarzado
const ARMA_10_DIRECTIONS = [
	{ grhId: 1012, frames: 5 }, // right
	{ grhId: 1010, frames: 6 }, // up
	{ grhId: 1009, frames: 6 }, // down
	{ grhId: 1011, frames: 5 }, // left
] as const;

// small enough to keep every capture well inside its frame
const MOUNT_STEP_MS = 10;

// if a canvas never mounts, the test fails instead of looping forever
const MAX_MOUNT_STEPS = 200;

/**
 * The animation snapshots need every canvas to start at a known time,
 * so the clock is paused before the click. But React waits on a timer
 * before it swaps the spinner for the canvas, and a paused clock never
 * fires that timer, so the canvas would never appear. Moving the clock
 * 10 ms at a time lets the timer fire while keeping the start time
 * known to within 10 ms.
 */
const runClockUntilMounted = async (
	page: Page,
	canvases: ReadonlyArray<Locator>,
	stepsLeft = MAX_MOUNT_STEPS,
): Promise<void> => {
	const canvasVisibility = await Promise.all(
		canvases.map((canvas) => {
			return canvas.isVisible();
		}),
	);
	if (canvasVisibility.every(Boolean) || stepsLeft === 0) {
		return;
	}
	await page.clock.runFor(MOUNT_STEP_MS);
	await runClockUntilMounted(page, canvases, stepsLeft - 1);
};

const assertSnapshot = (
	canvasPng: Buffer,
	snapshotPath: Array<string>,
): void => {
	expect(canvasPng).toMatchSnapshot(snapshotPath, {
		maxDiffPixels: 0,
		threshold: 0,
	});
};

const assertGrh1Rendered = async (page: Page): Promise<void> => {
	const preview = IndexadorTestHelpers.getPreview(page);
	const canvas = preview.getByRole('img', { name: 'Grh 1' });
	await expect(canvas).toBeVisible();

	const png = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(png, ['indexador', 'grh-1', 'frame-0.png']);
};

const assertGrh123Frames = async (
	page: Page,
	canvas: Locator,
	frame: number,
): Promise<void> => {
	if (frame === GRH_123_FRAMES) {
		return;
	}
	const png = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(png, ['indexador', 'grh-123', `frame-${frame}.png`]);
	await page.clock.runFor(FRAME_DURATION_MS);
	await assertGrh123Frames(page, canvas, frame + 1);
};

const assertGrh123Animation = async (page: Page): Promise<void> => {
	const now = await page.evaluate(() => {
		return Date.now();
	});
	await page.clock.pauseAt(now + 1000);

	const list = IndexadorTestHelpers.getList(page, GRAFICOS_LIST_TITLE);
	const row = list.getByRole('button', {
		name: `123 - ${ANIMATION_TAG}`,
	});
	await IndexadorTestHelpers.scrollToRow(page, list, row);
	await expect(row).toBeVisible();
	await row.click();

	const preview = IndexadorTestHelpers.getPreview(page);
	const canvas = preview.getByRole('img', { name: 'Grh 123' });
	await runClockUntilMounted(page, [canvas]);
	await expect(canvas).toBeVisible();

	await page.clock.runFor(HALF_FRAME_MS);
	await assertGrh123Frames(page, canvas, 0);

	// catches an animation that stops instead of looping back to frame 0
	const loopedPng = await IndexadorTestHelpers.captureCanvasPng(canvas);
	assertSnapshot(loopedPng, ['indexador', 'grh-123', 'frame-0.png']);
};

const assertArma10Steps = async (
	page: Page,
	canvases: ReadonlyArray<Locator>,
	step: number,
): Promise<void> => {
	if (step === ARMA_10_STEPS) {
		return;
	}
	const pngs = await Promise.all(
		canvases.map((canvas) => {
			return IndexadorTestHelpers.captureCanvasPng(canvas);
		}),
	);
	ARMA_10_DIRECTIONS.forEach(({ grhId, frames }, index) => {
		const png = pngs[index];
		if (step >= frames || !png) {
			return;
		}
		assertSnapshot(png, [
			'indexador',
			'arma-10',
			`grh-${grhId}`,
			`frame-${step}.png`,
		]);
	});
	await page.clock.runFor(FRAME_DURATION_MS);
	await assertArma10Steps(page, canvases, step + 1);
};

const assertArma10Grid = async (page: Page): Promise<void> => {
	const list = IndexadorTestHelpers.getList(
		page,
		INDICE_LABELS[INDICES_NAMES.ARMAS],
	);
	const row = list.getByRole('button', { name: '10', exact: true });
	await IndexadorTestHelpers.scrollToRow(page, list, row);
	await expect(row).toBeVisible();
	await row.click();

	const preview = IndexadorTestHelpers.getPreview(page);
	const canvases = ARMA_10_DIRECTIONS.map(({ grhId }) => {
		return preview.getByRole('img', { name: `Grh ${grhId}` });
	});
	await runClockUntilMounted(page, canvases);
	const gridImages = preview.getByRole('img');
	await expect(gridImages).toHaveCount(ARMA_10_DIRECTIONS.length);
	// catches a grid that shows the four directions in the wrong order
	await Promise.all(
		ARMA_10_DIRECTIONS.map(({ grhId }, index) => {
			return expect(gridImages.nth(index)).toHaveAccessibleName(
				`Grh ${grhId}`,
			);
		}),
	);
	await Promise.all(
		canvases.map((canvas) => {
			return expect(canvas).toBeVisible();
		}),
	);

	const [right, up, down, left] = await Promise.all(
		canvases.map((canvas) => {
			return canvas.boundingBox();
		}),
	);
	if (!right || !up || !down || !left) {
		throw new Error('A weapon canvas has no bounding box');
	}
	// catches a directional preview that is not laid out as a 2x2 grid
	expect(up.y).toBe(right.y);
	expect(left.y).toBe(down.y);
	expect(down.y).toBeGreaterThan(right.y);
	expect(up.x).toBeGreaterThan(right.x);
	expect(left.x).toBeGreaterThan(down.x);

	await page.clock.runFor(HALF_FRAME_MS);
	await assertArma10Steps(page, canvases, 0);
};

// checks that an animation split across two atlases plays every frame
const assertGrh221Animates = async (page: Page): Promise<void> => {
	const list = IndexadorTestHelpers.getList(page, GRAFICOS_LIST_TITLE);
	const row = list.getByRole('button', {
		name: `221 - ${ANIMATION_TAG}`,
	});
	await IndexadorTestHelpers.scrollToRow(page, list, row);
	await expect(row).toBeVisible();
	await row.click();

	const preview = IndexadorTestHelpers.getPreview(page);
	const canvas = preview.getByRole('img', { name: 'Grh 221' });
	await runClockUntilMounted(page, [canvas]);
	await expect(canvas).toBeVisible();
	// frame 6 is the first one on a1, so it needs the second atlas
	await page.clock.runFor(HALF_FRAME_MS + 6 * FRAME_DURATION_MS);
};

export const assertPreviewRendersGrhsAndAnimations = async (
	page: Page,
): Promise<void> => {
	await page.clock.install();
	await uploadAllAssetsAndNavigate(page);

	const indexadorLink = SidebarTestHelpers.getNavLink(
		page,
		ROUTES_TITLES.INDEXADOR,
	);
	await indexadorLink.click();
	await expect(page).toHaveURL(ROUTES.INDEXADOR);

	await assertGrh1Rendered(page);

	const indexarButton = page.getByRole('button', { name: 'Indexar' });
	const exportButton = page.getByRole('button', {
		name: 'Exportar Grhs',
	});
	await expect(indexarButton).toBeEnabled();
	await expect(exportButton).toBeDisabled();

	await assertGrh123Animation(page);
	await assertArma10Grid(page);
	await assertGrh221Animates(page);

	await page.clock.resume();

	await GeneralTestHelpers.assertNoLogs(page, 'warn');
	await GeneralTestHelpers.assertNoLogs(page, 'error');
};
