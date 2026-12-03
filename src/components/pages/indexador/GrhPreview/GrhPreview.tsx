import { DIRECTION_ORDER } from '@Constants/indexador';
import { getPreviewGrhIds, isDirectionalIndice } from '@Helpers/grh';
import { useIndice } from '@Stores/indicesStore';
import { GrhSprite } from '../GrhSprite';
import {
	directionalGridStyle,
	singleLayoutStyle,
} from './GrhPreview.styles';
import type { GrhPreviewProps } from './GrhPreview.types';

/**
 * Turns a selection into something drawable. A selection names an
 * índice entry, but GrhSprite only takes a Grh id, so this resolves
 * the entry to its Grhs and arranges them.
 */
export const GrhPreview = ({
	selection,
}: GrhPreviewProps): React.ReactElement | null => {
	const indice = useIndice(selection.indice);
	if (!indice) {
		return null;
	}
	const grhIds = getPreviewGrhIds(indice, selection.id);
	const directional = isDirectionalIndice(selection.indice);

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
					/>
				);
			})}
		</div>
	);
};
