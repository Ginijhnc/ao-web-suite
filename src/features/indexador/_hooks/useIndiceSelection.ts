import { useState } from 'react';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import {
	formatPreviewIssue,
	getPreviewGrhIds,
	getPreviewIssues,
} from '@Helpers/grh';
import type { ParsedIndice } from '@Helpers/indices';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndices } from '@Stores/indicesStore';
import type { FileMeta } from '@Types/database';
import { log } from '@Utils/logger';

export type IndiceSelection = {
	indice: IndiceName;
	id: number;
};

/**
 * Picks the first Gráficos entry so the preview is not empty on
 * arrival. Its issues are not logged: logs come from user actions,
 * and the preview already shows any problem with this entry.
 */
const getInitialSelection = (
	graficos: ParsedIndice | undefined,
): IndiceSelection | null => {
	const first = graficos?.entries[0];
	if (!first) {
		return null;
	}
	return { indice: INDICES_NAMES.GRAFICOS, id: first.id };
};

/**
 * Logs the data problems behind a selected entry (missing Grhs, frames
 * or textures), once per click instead of on every render.
 */
const logPreviewIssues = (
	selection: IndiceSelection,
	indices: ReadonlyMap<IndiceName, ParsedIndice>,
	files: ReadonlyArray<FileMeta>,
): void => {
	const indice = indices.get(selection.indice);
	const graficos = indices.get(INDICES_NAMES.GRAFICOS);
	if (!indice || graficos?.name !== INDICES_NAMES.GRAFICOS) {
		log.error(`Indexador: ${selection.indice} is not loaded`);
		return;
	}
	const grhIds = getPreviewGrhIds(indice, selection.id);
	if (grhIds.length === 0) {
		log.warn(
			`Indexador: entry ${selection.id} not found in ${selection.indice}`,
		);
		return;
	}
	getPreviewIssues(graficos.entries, files, grhIds).forEach((issue) => {
		log.warn(
			`Indexador (${selection.indice} ${selection.id}): ${formatPreviewIssue(issue)}`,
		);
	});
};

/**
 * Tracks which índice entry the Indexador shows. Starts on the first
 * Gráficos entry and logs the data problems of every entry the user
 * selects.
 */
export const useIndiceSelection = () => {
	const indices = useIndices();
	const files = useGraphicsFiles();
	const [selection, setSelection] = useState<IndiceSelection | null>(
		() => {
			return getInitialSelection(
				indices.get(INDICES_NAMES.GRAFICOS),
			);
		},
	);

	const getSelectedEntryId = (name: IndiceName): number | null => {
		return selection?.indice === name ? selection.id : null;
	};

	const selectEntry = (next: IndiceSelection): void => {
		setSelection(next);
		logPreviewIssues(next, indices, files);
	};

	return { selection, getSelectedEntryId, selectEntry };
};
