import { INDICES_NAMES } from '@Constants/indices';
import { armasStripped } from '@Fixtures/indices/armas/valid/armas';
import type { IndiceEntry, ParsedIndice } from '@Helpers/indices';
import { getIndicesActions, useIndicesStore } from '@Stores/indicesStore';
import type { GetResult, IndiceRecord } from '@Types/database';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveIndiceEntry } from './indiceEdits';

const { getRecordMock, writeFilesMock } = vi.hoisted(() => {
	return {
		getRecordMock: vi.fn(),
		writeFilesMock: vi.fn(),
	};
});

vi.mock('@Utils/database', () => {
	return {
		getRecord: getRecordMock,
		writeFiles: writeFilesMock,
	};
});

const armas = {
	name: INDICES_NAMES.ARMAS,
	entries: armasStripped,
} as ParsedIndice;

const storedArmas = (
	overrides: Partial<IndiceRecord> = {},
): GetResult<IndiceRecord> => {
	return {
		success: true,
		value: {
			name: 'armas.json',
			entries: armas.entries,
			uploadedAt: 1,
			...overrides,
		},
	};
};

// arma 3 with its up Grh changed
const editedArma = {
	id: 3,
	up: 4721,
	down: 4723,
	left: 4722,
	right: 4724,
} as IndiceEntry;

const getStoredArma = (id: number): IndiceEntry | undefined => {
	return useIndicesStore
		.getState()
		.indices.get(INDICES_NAMES.ARMAS)
		?.entries.find((entry) => {
			return entry.id === id;
		});
};

describe('saveIndiceEntry', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		getIndicesActions().setIndices([armas]);
	});

	it('updates the store once saved', async () => {
		getRecordMock.mockResolvedValue(storedArmas());
		writeFilesMock.mockResolvedValue(undefined);

		await expect(
			saveIndiceEntry(INDICES_NAMES.ARMAS, editedArma),
		).resolves.toBeUndefined();

		// only arma 3 changes, every other entry stays as uploaded
		const expectedEntries = armas.entries.map((entry) => {
			return entry.id === editedArma.id ? editedArma : entry;
		});
		expect(
			useIndicesStore.getState().indices.get(INDICES_NAMES.ARMAS)
				?.entries,
		).toEqual(expectedEntries);
		const [, [written]] = writeFilesMock.mock.calls[0] as [
			unknown,
			[IndiceRecord],
		];
		expect(written.entries).toEqual(expectedEntries);
	});

	it('does not update the store when the IDB write fails', async () => {
		getRecordMock.mockResolvedValue(storedArmas());
		writeFilesMock.mockRejectedValue(new Error('QuotaExceededError'));

		await expect(
			saveIndiceEntry(INDICES_NAMES.ARMAS, editedArma),
		).rejects.toThrow('QuotaExceededError');

		expect(getStoredArma(3)).toMatchObject({ up: 4725 });
	});
});
