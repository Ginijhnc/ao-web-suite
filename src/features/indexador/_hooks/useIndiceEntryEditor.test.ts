import type { ParsedIndice } from '@Helpers/indices';
import { getIndicesActions } from '@Stores/indicesStore';
import { renderHook } from '@testing-library/react';
import type * as IndiceEdits from '@Utils/indiceEdits';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useIndiceEntryEditor } from './useIndiceEntryEditor';
import type { IndiceSelection } from './useIndiceSelection';

const { saveIndiceEntryMock } = vi.hoisted(() => {
	return {
		saveIndiceEntryMock: vi.fn<typeof IndiceEdits.saveIndiceEntry>(),
	};
});

vi.mock('@Utils/indiceEdits', async (importOriginal) => {
	const actual = await importOriginal<typeof IndiceEdits>();
	return { ...actual, saveIndiceEntry: saveIndiceEntryMock };
});

const armas = {
	name: 'armas',
	entries: [{ id: 3, up: 4725, down: 4723, left: 4722, right: 4724 }],
} as ParsedIndice;

const cuerpos = {
	name: 'cuerpos',
	entries: [
		{
			id: 1,
			up: 4582,
			down: 4581,
			left: 4583,
			right: 4584,
			offHeadX: 0,
			offHeadY: -4,
		},
	],
} as ParsedIndice;

const fxs = {
	name: 'fxs',
	entries: [{ id: 1, animacion: 115, offX: 0, offY: 32 }],
} as ParsedIndice;

const renderEditor = (onSaved: () => void, selection: IndiceSelection) => {
	return renderHook(() => {
		return useIndiceEntryEditor(selection, onSaved);
	});
};

beforeEach(() => {
	saveIndiceEntryMock.mockReset();
	getIndicesActions().setIndices([armas, cuerpos, fxs]);
});

describe('useIndiceEntryEditor', () => {
	it.each([
		{
			kind: 'a directional entry',
			selection: { indice: 'armas', id: 3 },
			rows: [['id'], ['right'], ['up'], ['down'], ['left']],
		},
		{
			kind: 'a cuerpo',
			selection: { indice: 'cuerpos', id: 1 },
			rows: [
				['id'],
				['right'],
				['up'],
				['down'],
				['left'],
				['offHeadX', 'offHeadY'],
			],
		},
		{
			kind: 'an fx',
			selection: { indice: 'fxs', id: 1 },
			rows: [['id'], ['animacion'], ['offX', 'offY']],
		},
	] as const)('shows the fields of $kind', ({ selection, rows }) => {
		const { result } = renderEditor(vi.fn(), selection);
		expect(result.current.rows).toEqual(rows);
	});
});
