import type { IndiceName } from '@Constants/indices';
import type { IndiceEntry, ParsedIndice } from '@Helpers/indices';
import { create } from 'zustand';

type IndicesActions = {
	setIndices: (
		indices: ReadonlyArray<ParsedIndice>,
		editedNames?: ReadonlySet<IndiceName>,
	) => void;
	upsertIndices: (indices: ReadonlyArray<ParsedIndice>) => void;
	updateEntry: (name: IndiceName, entry: IndiceEntry) => void;
	clear: () => void;
};

type IndicesState = {
	// consumers read only, mutations go through actions
	indices: ReadonlyMap<IndiceName, ParsedIndice>;
	/**
	 * Índices with edits made in the Indexador that aren't exported yet.
	 */
	editedNames: ReadonlySet<IndiceName>;
	actions: IndicesActions;
};

const INDICES_INITIAL_STATE: Pick<
	IndicesState,
	'indices' | 'editedNames'
> = {
	indices: new Map(),
	editedNames: new Set(),
};

export const useIndicesStore = create<IndicesState>()((set, get) => {
	return {
		indices: INDICES_INITIAL_STATE.indices,
		editedNames: INDICES_INITIAL_STATE.editedNames,
		actions: {
			setIndices: (indices, editedNames = new Set()) => {
				const map = new Map<IndiceName, ParsedIndice>();
				for (const indice of indices) {
					map.set(indice.name, indice);
				}
				set({ indices: map, editedNames });
			},
			upsertIndices: (indices) => {
				const map = new Map(get().indices);
				const editedNames = new Set(get().editedNames);
				for (const indice of indices) {
					map.set(indice.name, indice);
					// a new upload replaces the edited one
					editedNames.delete(indice.name);
				}
				set({ indices: map, editedNames });
			},
			updateEntry: (name, entry) => {
				const current = get().indices.get(name);
				if (!current) {
					return;
				}
				const entries = current.entries.map((existing) => {
					return existing.id === entry.id ? entry : existing;
				});
				const map = new Map(get().indices);
				map.set(name, { name, entries } as ParsedIndice);
				const editedNames = new Set(get().editedNames);
				editedNames.add(name);
				set({ indices: map, editedNames });
			},
			clear: () => {
				set(INDICES_INITIAL_STATE);
			},
		},
	};
});

export const useIndices = () => {
	return useIndicesStore((state) => {
		return state.indices;
	});
};

export const useEditedIndiceNames = () => {
	return useIndicesStore((state) => {
		return state.editedNames;
	});
};

export const useIndicesActions = () => {
	return useIndicesStore((state) => {
		return state.actions;
	});
};

export const getIndicesActions = () => {
	return useIndicesStore.getState().actions;
};

export const getEditedIndiceNames = () => {
	return useIndicesStore.getState().editedNames;
};

export const useIndice = (name: IndiceName): ParsedIndice | undefined => {
	return useIndicesStore((state) => {
		return state.indices.get(name);
	});
};
