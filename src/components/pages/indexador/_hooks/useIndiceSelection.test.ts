import { SIDE_INDICES_ORDER } from '@Constants/indexador';
import type { ParsedIndice } from '@Helpers/indices';
import { getGraphicsActions } from '@Stores/graphicsStore';
import { getIndicesActions } from '@Stores/indicesStore';
import { getLogActions, useLogStore } from '@Stores/logStore';
import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { useIndiceSelection } from './useIndiceSelection';

const staticGrh = (id: number, grafico: string | number) => {
	return { id, grafico, offX: 0, offY: 0, width: 32, height: 32 };
};

const graficos = {
	name: 'graficos',
	entries: [
		staticGrh(1, 'a0'),
		staticGrh(3000, 'a0'),
		staticGrh(3001, 'a0'),
		staticGrh(3002, 'a0'),
		staticGrh(3003, 4006),
	],
} as ParsedIndice;

const cabezas = {
	name: 'cabezas',
	entries: [{ id: 1, up: 3003, right: 3001, down: 3000, left: 3002 }],
} as ParsedIndice;

beforeEach(() => {
	getIndicesActions().setIndices([graficos, cabezas]);
	getGraphicsActions().setFiles([
		{ name: 'a0.png', size: 1, type: 'image/png' },
	]);
	getLogActions().clearEntries();
});

describe('useIndiceSelection', () => {
	it('starts on the first Gráficos entry so the preview is never empty', () => {
		const { result } = renderHook(() => {
			return useIndiceSelection();
		});
		expect(result.current.selection).toEqual({
			indice: 'graficos',
			id: 1,
		});
	});

	it('highlights the selected entry only in its own índice', () => {
		const { result } = renderHook(() => {
			return useIndiceSelection();
		});
		act(() => {
			result.current.selectEntry({ indice: 'cabezas', id: 1 });
		});
		expect(result.current.getSelectedEntryId('cabezas')).toBe(1);
		expect(result.current.getSelectedEntryId('graficos')).toBeNull();
	});

	it('clears the highlight from every side list when a Gráficos entry is selected', () => {
		const { result } = renderHook(() => {
			return useIndiceSelection();
		});
		act(() => {
			result.current.selectEntry({ indice: 'cabezas', id: 1 });
		});
		act(() => {
			result.current.selectEntry({ indice: 'graficos', id: 3000 });
		});
		expect(result.current.getSelectedEntryId('graficos')).toBe(3000);
		SIDE_INDICES_ORDER.forEach((name) => {
			expect(result.current.getSelectedEntryId(name)).toBeNull();
		});
	});

	it('logs a warning naming the graphic a selected entry is missing', () => {
		const { result } = renderHook(() => {
			return useIndiceSelection();
		});
		act(() => {
			result.current.selectEntry({ indice: 'cabezas', id: 1 });
		});
		const { entries } = useLogStore.getState();
		expect(entries).toHaveLength(1);
		expect(entries[0]?.level).toBe('warn');
		expect(entries[0]?.message).toContain(
			'graphic 4006 used by Grh 3003 is not uploaded',
		);
	});
});
