import type { GrhCanvasProps } from '@Features/indexador/GrhSprite/GrhSprite.types';
import { getDrawableFrame, getFrameIndex } from '@Helpers/grh';
import { log } from '@Utils/logger';

export const useGrhAnimation = ({
	grh,
	frameFileNames,
	textures,
}: GrhCanvasProps) => {
	const frames = grh.frames.map((frame, index) => {
		const fileName = frameFileNames[index];
		return getDrawableFrame(
			frame,
			fileName === undefined ? undefined : textures.get(fileName),
		);
	});
	const width = Math.max(
		...frames.map((frame) => {
			return frame.width;
		}),
	);
	const height = Math.max(
		...frames.map((frame) => {
			return frame.height;
		}),
	);

	const attachCanvas = (canvas: HTMLCanvasElement | null) => {
		if (!canvas) {
			return;
		}
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			log.error(`GrhCanvas(${grh.id}): could not get a 2D context`);
			return;
		}
		ctx.imageSmoothingEnabled = false;
		let warnedMissingBitmap = false;

		const drawFrame = (index: number) => {
			const frame = frames[index];
			const fileName = frameFileNames[index];
			const bitmap =
				fileName === undefined
					? undefined
					: textures.get(fileName);
			if (!frame || !bitmap) {
				if (!warnedMissingBitmap) {
					warnedMissingBitmap = true;
					log.warn(
						`GrhCanvas(${grh.id}): missing texture ${fileName ?? 'unknown'} for frame ${index}`,
					);
				}
				return;
			}
			ctx.clearRect(0, 0, width, height);
			ctx.drawImage(
				bitmap,
				frame.offX,
				frame.offY,
				frame.width,
				frame.height,
				0,
				0,
				frame.width,
				frame.height,
			);
		};

		drawFrame(0);
		if (grh.frameDurationMs === null) {
			return;
		}

		const startedAt = performance.now();
		let lastIndex = 0;
		let rafId = 0;
		const tick = (now: number) => {
			const index = getFrameIndex(now - startedAt, grh);
			if (index !== lastIndex) {
				drawFrame(index);
				lastIndex = index;
			}
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(rafId);
		};
	};

	return { attachCanvas, width, height };
};
