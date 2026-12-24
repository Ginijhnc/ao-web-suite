import { DIRECTION_ORDER } from '@Constants/indexador';
import { GrhSprite } from '../GrhSprite';
import {
	directionalGridStyle,
	singleLayoutStyle,
} from './GrhPreview.styles';
import type { GrhPreviewProps } from './GrhPreview.types';

/**
 * Arranges the Grhs of one índice entry: a single cell, or a 2x2 grid
 * in DIRECTION_ORDER for directional índices.
 */
export const GrhPreview = ({
	grhIds,
	directional,
	graficosOverride,
}: GrhPreviewProps): React.ReactElement => {
	return (
		<div
			className={
				directional ? directionalGridStyle : singleLayoutStyle
			}
		>
			{grhIds.map((grhId, index) => {
				return (
					<GrhSprite
						key={directional ? DIRECTION_ORDER[index] : grhId}
						grhId={grhId}
						graficosOverride={graficosOverride}
					/>
				);
			})}
		</div>
	);
};
