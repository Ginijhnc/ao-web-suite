import { createRef } from 'react';
import {
	ANIMATION_TAG,
	EMPTY_ENTRY_TAG,
	GRAFICOS_LIST_TITLE,
	INDICE_LIST_OVERSCAN,
	INDICE_ROW_HEIGHT_PX,
	GRAFICOS_LIST_ROWS_LG,
} from '@Constants/indexador';
import { INDICE_LABELS } from '@Constants/indices';
import { armasStripped } from '@Fixtures/indices/armas/valid/armas';
import type { ParsedIndice } from '@Helpers/indices';
import { getIndicesActions } from '@Stores/indicesStore';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IndiceList } from './IndiceList';
import type { IndiceListHandle } from './IndiceList.types';

const GRAFICOS_COUNT = 5000;

// every tenth Grh is an animation, the rest are static
const makeGraficos = (count: number) => {
	return Array.from({ length: count }, (_, index) => {
		const id = index + 1;
		if (id % 10 === 0) {
			return { id, frames: [1], velocidad: 100 };
		}
		return {
			id,
			grafico: 'a0',
			offX: 0,
			offY: 0,
			width: 32,
			height: 32,
		};
	});
};

const graficos = {
	name: 'graficos',
	entries: makeGraficos(GRAFICOS_COUNT),
} as ParsedIndice;

const cabezas = {
	name: 'cabezas',
	entries: [
		{ id: 1, up: 3003, right: 3001, down: 3000, left: 3002 },
		{ id: 2, up: 3007, right: 3005, down: 3004, left: 3006 },
	],
} as ParsedIndice;

const cascosWithEmptyEntry = {
	name: 'cascos',
	entries: [
		{ id: 1, up: 4003, right: 4001, down: 4000, left: 4002 },
		{ id: 2, up: 0, right: 0, down: 0, left: 0 },
	],
} as ParsedIndice;

const armasWithGap = {
	name: 'armas',
	entries: armasStripped,
} as ParsedIndice;

const getViewport = (title: string): HTMLElement => {
	const viewport = screen
		.getByRole('list', { name: title })
		.closest<HTMLElement>('[tabindex]');
	if (!viewport) {
		throw new Error(`No viewport found for list ${title}`);
	}
	return viewport;
};

const scrollTo = (viewport: HTMLElement, scrollTop: number): void => {
	Object.defineProperty(viewport, 'scrollTop', {
		value: scrollTop,
		configurable: true,
		writable: true,
	});
	fireEvent.scroll(viewport);
};

beforeEach(() => {
	getIndicesActions().setIndices([
		graficos,
		cabezas,
		cascosWithEmptyEntry,
		armasWithGap,
	]);
});

describe('IndiceList', () => {
	it('mounts only the visible window of a large índice', () => {
		render(
			<IndiceList
				name="graficos"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		const rows = screen.getAllByRole('button');
		expect(rows.length).toBeGreaterThan(0);
		expect(rows.length).toBeLessThanOrEqual(
			GRAFICOS_LIST_ROWS_LG + 1 + INDICE_LIST_OVERSCAN * 2,
		);
	});

	it('tags animated Grhs in the graficos list', () => {
		render(
			<IndiceList
				name="graficos"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		expect(
			screen.getByRole('button', { name: `10 - ${ANIMATION_TAG}` }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: '9' }),
		).toBeInTheDocument();
	});

	it('renders the last entry and nothing past it when scrolled to the bottom', () => {
		render(
			<IndiceList
				name="graficos"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		const viewport = getViewport(GRAFICOS_LIST_TITLE);
		scrollTo(viewport, (GRAFICOS_COUNT - 21) * INDICE_ROW_HEIGHT_PX);
		expect(
			screen.getByRole('button', {
				name: `${GRAFICOS_COUNT} - ${ANIMATION_TAG}`,
			}),
		).toBeInTheDocument();
		expect(
			screen.queryByRole('button', {
				name: String(GRAFICOS_COUNT + 1),
			}),
		).toBeNull();
	});

	it('selects the clicked entry with its índice name', async () => {
		const onSelect = vi.fn();
		const user = userEvent.setup();
		render(
			<IndiceList
				name="cabezas"
				selectedId={null}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		await user.click(screen.getByRole('button', { name: '2' }));
		expect(onSelect).toHaveBeenCalledWith({
			indice: 'cabezas',
			id: 2,
		});
	});

	it('marks the selected row as pressed', () => {
		render(
			<IndiceList
				name="cabezas"
				selectedId={2}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		expect(screen.getByRole('button', { name: '2' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
		expect(screen.getByRole('button', { name: '1' })).toHaveAttribute(
			'aria-pressed',
			'false',
		);
	});

	it('selects the first entry on ArrowDown when nothing is selected', () => {
		const onSelect = vi.fn();
		render(
			<IndiceList
				name="cabezas"
				selectedId={null}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		fireEvent.keyDown(getViewport(INDICE_LABELS.cabezas), {
			key: 'ArrowDown',
		});
		expect(onSelect).toHaveBeenCalledWith({
			indice: 'cabezas',
			id: 1,
		});
	});

	it('moves the selection up on ArrowUp', () => {
		const onSelect = vi.fn();
		render(
			<IndiceList
				name="cabezas"
				selectedId={2}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		fireEvent.keyDown(getViewport(INDICE_LABELS.cabezas), {
			key: 'ArrowUp',
		});
		expect(onSelect).toHaveBeenCalledWith({
			indice: 'cabezas',
			id: 1,
		});
	});

	it('does not select past the last entry', () => {
		const onSelect = vi.fn();
		render(
			<IndiceList
				name="cabezas"
				selectedId={2}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		fireEvent.keyDown(getViewport(INDICE_LABELS.cabezas), {
			key: 'ArrowDown',
		});
		expect(onSelect).not.toHaveBeenCalled();
	});

	it('does not reselect the first entry on ArrowUp', () => {
		const onSelect = vi.fn();
		render(
			<IndiceList
				name="cabezas"
				selectedId={1}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		fireEvent.keyDown(getViewport(INDICE_LABELS.cabezas), {
			key: 'ArrowUp',
		});
		expect(onSelect).not.toHaveBeenCalled();
	});

	it('keeps arrow navigation working after the clicked row scrolls out of the rendered window', async () => {
		const onSelect = vi.fn();
		const user = userEvent.setup();
		render(
			<IndiceList
				name="graficos"
				selectedId={1}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		await user.click(screen.getByRole('button', { name: '1' }));
		scrollTo(
			getViewport(GRAFICOS_LIST_TITLE),
			(INDICE_LIST_OVERSCAN + 1) * INDICE_ROW_HEIGHT_PX,
		);
		expect(screen.queryByRole('button', { name: '1' })).toBeNull();

		await user.keyboard('{ArrowDown}');
		expect(onSelect).toHaveBeenLastCalledWith({
			indice: 'graficos',
			id: 2,
		});
	});

	it('keeps arrow navigation working after a tabbed-to row scrolls out of the rendered window', async () => {
		const onSelect = vi.fn();
		const user = userEvent.setup();
		const { rerender } = render(
			<IndiceList
				name="graficos"
				selectedId={1}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		await user.tab();
		await user.tab();
		expect(screen.getByRole('button', { name: '1' })).toHaveFocus();

		await user.keyboard('{ArrowDown}');
		rerender(
			<IndiceList
				name="graficos"
				selectedId={2}
				onSelect={onSelect}
				onEdit={vi.fn()}
			/>,
		);
		scrollTo(
			getViewport(GRAFICOS_LIST_TITLE),
			(INDICE_LIST_OVERSCAN + 1) * INDICE_ROW_HEIGHT_PX,
		);
		expect(screen.queryByRole('button', { name: '1' })).toBeNull();

		await user.keyboard('{ArrowDown}');
		expect(onSelect).toHaveBeenLastCalledWith({
			indice: 'graficos',
			id: 3,
		});
	});

	it('tags entries whose every direction has no graphic', () => {
		render(
			<IndiceList
				name="cascos"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		expect(
			screen.getByRole('button', { name: `2 - ${EMPTY_ENTRY_TAG}` }),
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: '1' }),
		).toBeInTheDocument();
	});

	it('has no row for an id missing from the índice', () => {
		render(
			<IndiceList
				name="armas"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		const labels = screen.getAllByRole('button').map((row) => {
			return row.textContent;
		});
		expect(labels).toEqual(['1', '3', '4', '75']);
	});

	it('renders a far away entry after jumping to it', () => {
		const ref = createRef<IndiceListHandle>();
		render(
			<IndiceList
				ref={ref}
				name="graficos"
				selectedId={null}
				onSelect={vi.fn()}
				onEdit={vi.fn()}
			/>,
		);
		expect(screen.queryByRole('button', { name: '3001' })).toBeNull();
		act(() => {
			ref.current?.scrollToId(3001);
		});
		expect(
			screen.getByRole('button', { name: '3001' }),
		).toBeInTheDocument();
	});
});
