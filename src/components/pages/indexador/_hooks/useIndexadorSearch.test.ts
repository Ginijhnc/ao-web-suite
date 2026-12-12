import type { IndiceListHandle } from '@Components/pages/indexador/IndiceList';
import { SEARCH_DEBOUNCE_MS } from '@Constants/indexador';
import type { ParsedIndice } from '@Helpers/indices';
import { getIndicesActions } from '@Stores/indicesStore';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIndexadorSearch } from './useIndexadorSearch';

const staticGrh = (id: number) => {
	return { id, grafico: 'a0', offX: 0, offY: 0, width: 32, height: 32 };
};

const graficos = {
	name: 'graficos',
	entries: [staticGrh(1), staticGrh(12), staticGrh(123)],
} as ParsedIndice;

const cascos = {
	name: 'cascos',
	entries: [{ id: 5, up: 12, right: 12, down: 12, left: 12 }],
} as ParsedIndice;

const renderSearch = () => {
	const onMatch = vi.fn();
	const graficosList: IndiceListHandle = { scrollToId: vi.fn() };
	const cascosList: IndiceListHandle = { scrollToId: vi.fn() };
	const hook = renderHook(() => {
		return useIndexadorSearch(onMatch);
	});
	act(() => {
		hook.result.current.registerList('graficos')(graficosList);
		hook.result.current.registerList('cascos')(cascosList);
	});
	return { ...hook, onMatch, graficosList, cascosList };
};

beforeEach(() => {
	vi.useFakeTimers();
	getIndicesActions().setIndices([graficos, cascos]);
});

afterEach(() => {
	vi.useRealTimers();
});

describe('useIndexadorSearch', () => {
	it('targets Gráficos by default', () => {
		const { result } = renderSearch();
		expect(result.current.scope).toBe('graficos');
	});

	it('jumps to the typed id only once the user stops typing', () => {
		const { result, onMatch, graficosList } = renderSearch();
		act(() => {
			result.current.handleQueryChange('12');
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
		});
		expect(onMatch).not.toHaveBeenCalled();
		act(() => {
			vi.advanceTimersByTime(1);
		});
		expect(onMatch).toHaveBeenCalledWith({
			indice: 'graficos',
			id: 12,
		});
		expect(graficosList.scrollToId).toHaveBeenCalledWith(12);
	});

	it('only jumps to the last id typed, not to every id along the way', () => {
		const { result, onMatch } = renderSearch();
		act(() => {
			result.current.handleQueryChange('1');
		});
		act(() => {
			result.current.handleQueryChange('12');
		});
		act(() => {
			result.current.handleQueryChange('123');
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		});
		expect(onMatch).toHaveBeenCalledOnce();
		expect(onMatch).toHaveBeenCalledWith({
			indice: 'graficos',
			id: 123,
		});
	});

	it('jumps right away on submit without waiting for the debounce', () => {
		const { result, onMatch } = renderSearch();
		act(() => {
			result.current.handleQueryChange('12');
		});
		act(() => {
			result.current.handleSubmit();
		});
		expect(onMatch).toHaveBeenCalledWith({
			indice: 'graficos',
			id: 12,
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		});
		expect(onMatch).toHaveBeenCalledOnce();
	});

	it('flags an id missing from the targeted índice and clears the flag on the next keystroke', () => {
		const { result, onMatch } = renderSearch();
		act(() => {
			result.current.handleQueryChange('99');
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		});
		expect(result.current.notFound).toBe(true);
		expect(onMatch).not.toHaveBeenCalled();
		act(() => {
			result.current.handleQueryChange('9');
		});
		expect(result.current.notFound).toBe(false);
	});

	it('keeps the query when the scope changes and jumps in the new índice', () => {
		const { result, onMatch, cascosList } = renderSearch();
		act(() => {
			result.current.handleQueryChange('5');
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		});
		expect(result.current.notFound).toBe(true);
		act(() => {
			result.current.handleScopeChange('cascos');
		});
		expect(result.current.query).toBe('5');
		expect(result.current.notFound).toBe(false);
		expect(onMatch).toHaveBeenCalledWith({ indice: 'cascos', id: 5 });
		expect(cascosList.scrollToId).toHaveBeenCalledWith(5);
	});

	it('drops a pending jump when the search is cleared', () => {
		const { result, onMatch } = renderSearch();
		act(() => {
			result.current.handleQueryChange('12');
		});
		act(() => {
			result.current.handleQueryChange('');
		});
		act(() => {
			vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		});
		expect(onMatch).not.toHaveBeenCalled();
		expect(result.current.notFound).toBe(false);
	});

	it('drops a pending jump when the page unmounts', () => {
		const { result, onMatch, unmount } = renderSearch();
		act(() => {
			result.current.handleQueryChange('12');
		});
		unmount();
		vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		expect(onMatch).not.toHaveBeenCalled();
	});
});
