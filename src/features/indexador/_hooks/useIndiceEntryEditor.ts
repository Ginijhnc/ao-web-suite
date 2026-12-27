import { useState } from 'react';
import {
	GRAFICOS_ANIMATION_FIELD_ROWS,
	INDICE_FIELD_ROWS,
	type FieldRows,
} from '@Constants/indexador';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import { INDEXADOR_MESSAGES } from '@Constants/messages';
import {
	getEntriesById,
	getEntryGrhIds,
	getUploadedGraphicNames,
	isAnimationEntry,
} from '@Helpers/grh';
import {
	checkDraft,
	dropLeadingZeros,
	entryToDraft,
	getDraftPreviewEntry,
	type EntryDraft,
	type FieldErrors,
} from '@Helpers/indiceDraft';
import type {
	IndiceEntry,
	IndiceEntryField,
	ParsedIndice,
} from '@Helpers/indices';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndice } from '@Stores/indicesStore';
import type { GraficosEntry, GraficosIndice } from '@Types/indices';
import { saveIndiceEntry } from '@Utils/indiceEdits';
import { log } from '@Utils/logger';
import { Toast } from '@Utils/toast';
import type { IndiceSelection } from './useIndiceSelection';

const EMPTY_GRAFICOS: GraficosIndice = [];

/**
 * The rows of inputs for an entry. css only shows up when the entry
 * has one: the spritesheet tool adds it to atlas Grhs only, so an
 * empty css field would mean nothing.
 * https://github.com/horacioMartinez/dakara-client/blob/master/tools/misc/spritesheet%20a%20grh%20conversor/spritesheet_a_grh_generator.py
 */
const getFieldRows = (name: IndiceName, entry: IndiceEntry): FieldRows => {
	if (isAnimationEntry(entry)) {
		return GRAFICOS_ANIMATION_FIELD_ROWS;
	}
	return INDICE_FIELD_ROWS[name]
		.map((row) => {
			return row.filter((field) => {
				return field !== 'css' || 'css' in entry;
			});
		})
		.filter((row) => {
			return row.length > 0;
		});
};

const findEntry = (
	indice: ParsedIndice | undefined,
	id: number,
): IndiceEntry | undefined => {
	if (!indice) {
		return undefined;
	}
	return getEntriesById<IndiceEntry>(indice.entries).get(id);
};

const getGraficosEntries = (
	graficos: ParsedIndice | undefined,
): GraficosIndice => {
	return graficos?.name === INDICES_NAMES.GRAFICOS
		? graficos.entries
		: EMPTY_GRAFICOS;
};

/** Whether any input differs from the saved entry. */
const isDraftDirty = (draft: EntryDraft, saved: EntryDraft): boolean => {
	const fields = new Set([...Object.keys(draft), ...Object.keys(saved)]);
	return [...fields].some((key) => {
		const field = key as IndiceEntryField;
		return draft[field] !== saved[field];
	});
};

/** Keeps only the errors of fields the user already left. */
const pickTouchedErrors = (
	errors: FieldErrors,
	touched: ReadonlySet<IndiceEntryField>,
): FieldErrors => {
	const visible: FieldErrors = {};
	for (const field of touched) {
		if (errors[field] !== undefined) {
			visible[field] = errors[field];
		}
	}
	return visible;
};

/**
 * The preview draws Grhs from the graficos list in the store. While a
 * Grh is being edited, it must draw the draft instead, so this returns
 * a copy of that list with the edited Grh replaced by the draft. For
 * other índices, or while nothing has changed yet, it returns
 * undefined and the preview keeps using the store.
 */
const getGraficosOverride = (
	selection: IndiceSelection,
	graficos: GraficosIndice,
	previewEntry: IndiceEntry,
	isDirty: boolean,
): GraficosIndice | undefined => {
	if (selection.indice !== INDICES_NAMES.GRAFICOS || !isDirty) {
		return undefined;
	}
	return graficos.map((existing) => {
		return existing.id === previewEntry.id
			? (previewEntry as GraficosEntry)
			: existing;
	});
};

/**
 * Saves the edited entry and tells the user how it went. Returns
 * whether it was saved, so the dialog only closes on success.
 */
const saveEdit = async (
	selection: IndiceSelection,
	edited: IndiceEntry,
): Promise<boolean> => {
	try {
		await saveIndiceEntry(selection.indice, edited);
		Toast.success(INDEXADOR_MESSAGES.EDIT_SAVE_SUCCESS(selection.id));
		return true;
	} catch (error) {
		log.error(
			`Indexador: failed to save ${selection.indice} ${selection.id}`,
			error,
		);
		Toast.error(INDEXADOR_MESSAGES.EDIT_SAVE_ERROR);
		return false;
	}
};

/**
 * Holds the draft of the edit dialog. A field shows its errors once
 * it was left (or on save), then updates them on every change. The
 * preview follows the draft, keeping the saved value of any field
 * that cannot be read yet.
 */
export const useIndiceEntryEditor = (
	selection: IndiceSelection,
	onSaved: () => void,
) => {
	const indice = useIndice(selection.indice);
	const graficos = getGraficosEntries(useIndice(INDICES_NAMES.GRAFICOS));
	const files = useGraphicsFiles();
	const entry = findEntry(indice, selection.id);

	const [draft, setDraft] = useState<EntryDraft>(() => {
		return entry ? entryToDraft(entry) : {};
	});
	const [touched, setTouched] = useState<ReadonlySet<IndiceEntryField>>(
		() => {
			return new Set();
		},
	);
	const [saving, setSaving] = useState(false);

	if (!entry) {
		return { entry: null } as const;
	}

	const rows = getFieldRows(selection.indice, entry);
	const check = checkDraft({
		name: selection.indice,
		draft,
	});
	const isDirty = isDraftDirty(draft, entryToDraft(entry));
	const previewEntry = getDraftPreviewEntry(entry, check.values);

	const setField = (field: IndiceEntryField, value: string): void => {
		setDraft((previous) => {
			return {
				...previous,
				[field]: dropLeadingZeros(field, value),
			};
		});
	};

	const touchField = (field: IndiceEntryField): void => {
		setTouched((previous) => {
			const next = new Set(previous);
			next.add(field);
			return next;
		});
	};

	const handleSubmit = async (
		event: React.SubmitEvent<HTMLFormElement>,
	): Promise<void> => {
		event.preventDefault();
		if (!isDirty) {
			onSaved();
			return;
		}
		setTouched(new Set(rows.flat()));
		const { entry: edited } = check;
		if (!edited) {
			return;
		}
		setSaving(true);
		const saved = await saveEdit(selection, edited);
		setSaving(false);
		if (saved) {
			onSaved();
		}
	};

	return {
		entry,
		rows,
		draft,
		errors: pickTouchedErrors(check.errors, touched),
		graficoOptions: getUploadedGraphicNames(files),
		isDirty,
		saving,
		previewGrhIds: getEntryGrhIds(previewEntry),
		graficosOverride: getGraficosOverride(
			selection,
			graficos,
			previewEntry,
			isDirty,
		),
		setField,
		touchField,
		handleSubmit,
	} as const;
};
