import { useState } from 'react';
import type { IndiceName } from '@Constants/indices';

export type IndiceSelection = {
	indice: IndiceName;
	id: number;
};

export const useIndiceSelection = () => {
	const [selection, setSelection] = useState<IndiceSelection | null>(
		null,
	);

	const getSelectedEntryId = (name: IndiceName): number | null => {
		return selection?.indice === name ? selection.id : null;
	};

	return { selection, getSelectedEntryId, selectEntry: setSelection };
};
