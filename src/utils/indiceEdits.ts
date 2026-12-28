import { DB_STORE_NAMES } from '@Constants/database';
import type { IndiceName } from '@Constants/indices';
import type { IndiceEntry } from '@Helpers/indices';
import { getIndicesActions } from '@Stores/indicesStore';
import type { IndiceRecord } from '@Types/database';
import { getRecord, writeFiles } from '@Utils/database';

const readIndiceRecord = async (
	name: IndiceName,
): Promise<IndiceRecord> => {
	const result = await getRecord<IndiceRecord>(
		DB_STORE_NAMES.INDICES,
		`${name}.json`,
	);
	if (!result.success) {
		throw result.error;
	}
	return result.value;
};

/**
 * Saves one edited entry: IDB first, then the store, so a failed
 * write never shows data that was not saved. Throws on IDB errors.
 */
export const saveIndiceEntry = async (
	name: IndiceName,
	entry: IndiceEntry,
): Promise<void> => {
	const record = await readIndiceRecord(name);
	const entries = record.entries.map((existing) => {
		return existing.id === entry.id ? entry : existing;
	});
	await writeFiles(DB_STORE_NAMES.INDICES, [
		{
			...record,
			// entries keep the shape of the índice they came from
			entries: entries as IndiceRecord['entries'],
			editedAt: Date.now(),
		},
	]);
	getIndicesActions().updateEntry(name, entry);
};
