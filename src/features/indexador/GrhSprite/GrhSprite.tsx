import { Suspense, use } from 'react';
import { ErrorBoundary } from '@Components/ErrorBoundary';
import { Spinner } from '@Components/Spinner';
import { Text } from '@Components/Text';
import { INDICES_NAMES } from '@Constants/indices';
import { useGrhAnimation } from '@Features/indexador/_hooks/useGrhAnimation';
import { getSpriteImages } from '@Helpers/grh';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndice } from '@Stores/indicesStore';
import theme from '@Theme/theme';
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

const GrhCanvas = (props: GrhCanvasProps): React.ReactElement => {
	const { attachCanvas, width, height } = useGrhAnimation(props);

	return (
		<canvas
			ref={attachCanvas}
			width={width}
			height={height}
			className={canvasStyle}
			role="img"
			aria-label={`Grh ${props.grh.id}`}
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
	graficosOverride,
}: GrhSpriteProps): React.ReactElement => {
	const graficos = useIndice(INDICES_NAMES.GRAFICOS);
	const files = useGraphicsFiles();

	if (graficos?.name !== INDICES_NAMES.GRAFICOS) {
		return <div className={cellStyle} />;
	}

	const sprite = getSpriteImages(
		graficosOverride ?? graficos.entries,
		files,
		grhId,
	);

	if (sprite.status === 'no-grh') {
		return (
			<div className={cellStyle}>
				<SpriteMessage text="Sin gráfico" />
			</div>
		);
	}

	if (sprite.status === 'missing-graphic') {
		return (
			<div className={cellStyle}>
				<SpriteMessage
					text={`Falta el gráfico ${sprite.grafico}`}
				/>
			</div>
		);
	}

	const { grh, frameFileNames, uniqueFileNames } = sprite;
	// file names in the key, so an edited grafico never reuses old textures
	const spriteKey = `grh-${grhId}-${uniqueFileNames.join('|')}`;
	const decoded = getDecodedSpriteTextures(spriteKey, uniqueFileNames);

	return (
		<div className={cellStyle}>
			<ErrorBoundary
				key={spriteKey}
				fallback={() => {
					/* the texture could not be loaded (IDB read error, missing
					record or an image createImageBitmap could not decode) or
					the canvas could not draw it */
					return (
						<SpriteMessage text="No se pudo mostrar el gráfico." />
					);
				}}
			>
				{decoded ? (
					<GrhCanvas
						grh={grh}
						frameFileNames={frameFileNames}
						textures={decoded}
					/>
				) : (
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
							frameFileNames={frameFileNames}
							request={loadSpriteTextures(
								spriteKey,
								uniqueFileNames,
							)}
						/>
					</Suspense>
				)}
			</ErrorBoundary>
		</div>
	);
};
