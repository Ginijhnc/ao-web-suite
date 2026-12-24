import { INDEXADOR_MESSAGES } from '@Constants/messages';
import type { ParsedIndice } from '@Helpers/indices';
import { getIndicesActions } from '@Stores/indicesStore';
import { act, renderHook } from '@testing-library/react';
import type * as IndiceEdits from '@Utils/indiceEdits';
import { Toast } from '@Utils/toast';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIndiceEntryEditor } from './useIndiceEntryEditor';
import type { IndiceSelection } from './useIndiceSelection';

const { saveIndiceEntryMock } = vi.hoisted(() => {
	return {
		saveIndiceEntryMock: vi.fn<typeof IndiceEdits.saveIndiceEntry>(),
	};
});

vi.mock('@Utils/indiceEdits', () => {
	return { saveIndiceEntry: saveIndiceEntryMock };
});

/* Grhs 1 and 9 of the demo graficos.json: Grh 1 is cut from a1.png
   and has a css, Grh 9 is a whole image without one */
const graficos = {
	name: 'graficos',
	entries: [
		{
			id: 1,
			grafico: 'a1',
			offX: 1273,
			offY: 1664,
			width: 32,
			height: 32,
			css: 1,
		},
		{
			id: 9,
			grafico: 14034,
			offX: 0,
			offY: 0,
			width: 256,
			height: 188,
		},
		{
			id: 25,
			frames: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
			velocidad: 555.5555,
		},
	],
} as ParsedIndice;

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

const GRH_1_SELECTION = { indice: 'graficos', id: 1 } as const;

const GRH_9_SELECTION = { indice: 'graficos', id: 9 } as const;

const submitEvent = {
	preventDefault: () => {},
} as React.SubmitEvent<HTMLFormElement>;

const renderEditor = (
	onSaved: () => void,
	selection: IndiceSelection = GRH_1_SELECTION,
) => {
	return renderHook(() => {
		return useIndiceEntryEditor(selection, onSaved);
	});
};

beforeEach(() => {
	saveIndiceEntryMock.mockReset();
	getIndicesActions().setIndices([graficos, armas, cuerpos, fxs]);
});

// tests share workers (isolate: false), so the Toast spy must not leak
afterEach(() => {
	vi.restoreAllMocks();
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
		{
			kind: 'a static Grh',
			selection: GRH_1_SELECTION,
			rows: [
				['id'],
				['grafico'],
				['offX', 'width'],
				['offY', 'height'],
				['css'],
			],
		},
		{
			kind: 'an animation',
			selection: { indice: 'graficos', id: 25 },
			rows: [['id'], ['frames'], ['velocidad']],
		},
	] as const)('shows the fields of $kind', ({ selection, rows }) => {
		const { result } = renderEditor(vi.fn(), selection);
		expect(result.current.rows).toEqual(rows);
	});

	it('shows the CSS input only for an entry that already has a css', () => {
		const withCss = renderEditor(vi.fn(), GRH_1_SELECTION);
		const withoutCss = renderEditor(vi.fn(), GRH_9_SELECTION);

		expect(withCss.result.current.rows?.flat()).toContain('css');
		expect(withoutCss.result.current.rows?.flat()).not.toContain(
			'css',
		);
	});

	it('keeps the dialog open with the draft when the save fails', async () => {
		saveIndiceEntryMock.mockRejectedValue(
			new Error('IDB write failed'),
		);
		const toastError = vi.spyOn(Toast, 'error');
		const onSaved = vi.fn();
		const { result } = renderEditor(onSaved);

		act(() => {
			result.current.setField?.('width', '33');
		});
		await act(async () => {
			await result.current.handleSubmit?.(submitEvent);
		});

		expect(onSaved).not.toHaveBeenCalled();
		expect(result.current.draft?.width).toBe('33');
		expect(toastError).toHaveBeenCalledWith(
			INDEXADOR_MESSAGES.EDIT_SAVE_ERROR,
		);
	});
});
