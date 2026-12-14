import { Suspense, use } from 'react';
import { ErrorBoundary } from '@Components/shared/ErrorBoundary';
import { Spinner } from '@Components/shared/Spinner';
import { Text } from '@Components/shared/Text';
import { INDICES_NAMES } from '@Constants/indices';
import {
	getFrameIndex,
	getGraphicFileName,
	resolveGrh,
} from '@Helpers/grh';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndice } from '@Stores/indicesStore';
import theme from '@Theme/theme';
import type { GraphicFileName } from '@Types/database';
import { log } from '@Utils/logger';
import {
	getDecodedSpriteTextures,
	loadSpriteTextures,
} from '@Utils/textureCache';
import {
	canvasStyle,
	cellStyle,
	centeredMessageStyle,
	spinnerStyle,
} from './GrhSprite.styles';
import type {
	GrhCanvasProps,
	GrhSpriteProps,
	SpriteMessageProps,
	SuspendedGrhCanvasProps,
} from './GrhSprite.types';

const SpriteMessage = ({
	text,
}: SpriteMessageProps): React.ReactElement => {
	return (
		<div className={centeredMessageStyle}>
			<Text renderAs="span" size="xs">
				{text}
			</Text>
		</div>
	);
};

const GrhCanvas = ({
	grh,
	frameFileNames,
	textures,
}: GrhCanvasProps): React.ReactElement => {
	const width = Math.max(
		...grh.frames.map((frame) => {
			return frame.width;
		}),
	);
	const height = Math.max(
		...grh.frames.map((frame) => {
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
			const frame = grh.frames[index];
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

	return (
		<canvas
			ref={attachCanvas}
			width={width}
			height={height}
			className={canvasStyle}
			role="img"
			aria-label={`Grh ${grh.id}`}
		/>
	);
};

const SuspendedGrhCanvas = ({
	request,
	...rest
}: SuspendedGrhCanvasProps): React.ReactElement => {
	const textures = use(request);
	return <GrhCanvas {...rest} textures={textures} />;
};

/**
 * Draws one Grh and owns its loading and failure states, so in the 2x2
 * grid each direction can still be loading, or be broken, without
 * holding back the other three.
 */
export const GrhSprite = ({
	grhId,
}: GrhSpriteProps): React.ReactElement => {
	const graficos = useIndice(INDICES_NAMES.GRAFICOS);
	const files = useGraphicsFiles();

	if (graficos?.name !== INDICES_NAMES.GRAFICOS) {
		return <div className={cellStyle} />;
	}
	const grh = resolveGrh(graficos.entries, grhId);
	if (!grh) {
		return (
			<div className={cellStyle}>
				<SpriteMessage text="Sin gráfico" />
			</div>
		);
	}

	const frameFileNames = grh.frames.map((frame) => {
		return getGraphicFileName(files, frame.grafico);
	});
	const missingFrame = grh.frames[frameFileNames.indexOf(undefined)];
	if (missingFrame) {
		return (
			<div className={cellStyle}>
				<SpriteMessage
					text={`Falta el gráfico ${missingFrame.grafico}`}
				/>
			</div>
		);
	}

	const resolvedNames = frameFileNames.filter(
		(fileName): fileName is GraphicFileName => {
			return fileName !== undefined;
		},
	);
	const spriteKey = `grh-${grhId}`;
	const uniqueNames = Array.from(new Set(resolvedNames));
	const decoded = getDecodedSpriteTextures(spriteKey, uniqueNames);
	if (decoded) {
		return (
			<div className={cellStyle}>
				<GrhCanvas
					grh={grh}
					frameFileNames={resolvedNames}
					textures={decoded}
				/>
			</div>
		);
	}
	const request = loadSpriteTextures(spriteKey, uniqueNames);

	return (
		<div className={cellStyle}>
			<ErrorBoundary
				fallback={() => {
					/* texture failed to load: IDB read error, missing record or a
					corrupt image that createImageBitmap could not decode */
					return (
						<SpriteMessage text="No se pudo cargar el gráfico." />
					);
				}}
			>
				<Suspense
					fallback={
						<Spinner
							size={3}
							color={theme.palette.text.secondary}
							className={spinnerStyle}
						/>
					}
				>
					<SuspendedGrhCanvas
						grh={grh}
						frameFileNames={resolvedNames}
						request={request}
					/>
				</Suspense>
			</ErrorBoundary>
		</div>
	);
};
