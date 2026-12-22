import {
	GRAFICOS_LIST_ROWS_LG,
	INDICE_LIST_OVERSCAN,
	INDICE_ROW_HEIGHT_PX,
} from '@Constants/indexador';
import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useVirtualList } from './useVirtualList';

const VIEWPORT_HEIGHT = GRAFICOS_LIST_ROWS_LG * INDICE_ROW_HEIGHT_PX;

const renderWithViewport = (scrollTop: number) => {
	const { result } = renderHook(() => {
		return useVirtualList({
			count: 5000,
			rowHeight: INDICE_ROW_HEIGHT_PX,
			overscan: INDICE_LIST_OVERSCAN,
			maxVisibleRows: GRAFICOS_LIST_ROWS_LG + 1,
		});
	});
	const viewport = document.createElement('div');
	Object.defineProperty(viewport, 'clientHeight', {
		value: VIEWPORT_HEIGHT,
	});
	viewport.scrollTop = scrollTop;
	result.current.viewportRef.current = viewport;
	return { result, viewport };
};

describe('useVirtualList scrollIndexIntoView', () => {
	it('scrolls down just enough to show a row below the viewport', () => {
		const { result, viewport } = renderWithViewport(0);
		result.current.scrollIndexIntoView(30);
		expect(viewport.scrollTop).toBe(
			31 * INDICE_ROW_HEIGHT_PX - VIEWPORT_HEIGHT,
		);
	});

	it('scrolls up to the row when it is above the viewport', () => {
		const { result, viewport } = renderWithViewport(
			100 * INDICE_ROW_HEIGHT_PX,
		);
		result.current.scrollIndexIntoView(99);
		expect(viewport.scrollTop).toBe(99 * INDICE_ROW_HEIGHT_PX);
	});

	it('does not move the viewport when the row is already visible', () => {
		const initialScrollTop = 100 * INDICE_ROW_HEIGHT_PX;
		const { result, viewport } = renderWithViewport(initialScrollTop);
		result.current.scrollIndexIntoView(110);
		expect(viewport.scrollTop).toBe(initialScrollTop);
	});
});
